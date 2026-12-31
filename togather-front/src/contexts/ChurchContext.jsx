import { createContext, useContext, useState, useEffect, useRef } from "react";
import defaultConfig from "@/config/church.config";
import { getTenant } from "@/services/tenantService";
import { getChurchIntro, INTRO_SECTION_TO_CONFIG_KEY } from "@/services/churchIntroService";
import { getWorshipSchedule } from "@/services/worshipScheduleService";
import { getChurchProfile } from "@/services/churchProfileService";
import { getPublicMenus } from "@/services/menuService";
import { setCurrentChurchId } from "@/services/api";

const ChurchContext = createContext(null);

function isPlainObject(v) {
  return v != null && typeof v === "object" && !Array.isArray(v);
}

/** base 위에 overrides를 얹는다. null/undefined 값은 건너뛴다(백엔드 미설정 필드가 기본값을
 * 덮어쓰면 안 된다). 양쪽 다 plain object인 필드(slogan, mainBanner 등)는 한 단계 깊이로
 * 합쳐서, 백엔드가 그 필드의 일부만 보내도 나머지 기본값(subfield)이 사라지지 않게 한다. */
function mergeChurchFields(base, overrides) {
  const out = { ...base };
  for (const [key, value] of Object.entries(overrides ?? {})) {
    if (value == null) continue;
    out[key] = isPlainObject(base[key]) && isPlainObject(value) ? { ...base[key], ...value } : value;
  }
  return out;
}

/**
 * 교회소개 섹션 응답(TYPE → JSON)을 church 객체 키로 변환한다.
 * 백엔드는 프론트 shape 그대로 저장하므로 값은 변환 없이 그대로 쓴다.
 */
function introToChurchFields(intro) {
  const out = {};
  for (const [type, key] of Object.entries(INTRO_SECTION_TO_CONFIG_KEY)) {
    if (intro?.[type] != null) out[key] = intro[type];
  }
  return out;
}

/** 테넌트 조회는 church.id를 정하는 단일 지점이라 실패하면 이후 요청이 전부 기본
 * 교회(church.config.js)로 떨어진다 — 커스텀 도메인 접속 직후의 일시적 네트워크
 * 끊김(DNS, SW 활성화 등) 한 번으로 "엉뚱한 교회가 보이는" 일이 없게 한 번 재시도한다. */
async function getTenantWithRetry(domain) {
  try {
    return await getTenant(domain);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return getTenant(domain);
  }
}

/** 실패한 조회는 조용히 건너뛴다 — 기본 설정으로 계속 보여준다. */
function valueOf(settled, label) {
  if (settled.status === "fulfilled") return settled.value;
  console.warn(`[ChurchProvider] ${label} 조회 실패 — 기본 설정을 사용합니다.`, settled.reason);
  return null;
}

const CHURCH_CACHE_KEY = "togather:church-cache";

/** 직전 방문에서 받아온 church를 읽는다 — 다음 진입 때 네트워크 왕복 전에 스플래시/헤더가
 * 바로 올바른 로고·이름을 보여주게 하기 위함(진짜 최신 데이터는 백그라운드에서 다시 받아
 * state/캐시를 갱신한다). 프라이빗 브라우징 등으로 localStorage를 못 쓰면 조용히 건너뛴다. */
function readCachedChurch() {
  try {
    const raw = localStorage.getItem(CHURCH_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedChurch(church) {
  try {
    localStorage.setItem(CHURCH_CACHE_KEY, JSON.stringify(church));
  } catch {
    // 저장 공간 부족/프라이빗 모드 등 — 캐시는 선택사항이므로 조용히 무시한다.
  }
}

// 콜백 하나(변수)가 아니라 Set으로 관리한다 — 화면 어딘가에 ChurchProvider 인스턴스가
// 둘 이상 동시에 떠 있는 상황(실수로 레이아웃이 중복 래핑하는 경우 등)에서, 한쪽
// 인스턴스가 언마운트될 때 그 cleanup이 다른(아직 살아있는) 인스턴스의 콜백까지
// null로 지워버려 patchChurchCache가 조용히 먹통이 되는 걸 막는다. 각 인스턴스가
// 자기 콜백만 등록/해제하므로 서로 간섭하지 않는다.
const churchPatchListeners = new Set();

/**
 * churchIntroService 등 저장 API를 감싸는 서비스 모듈이 저장 성공 직후 호출한다.
 * ChurchProvider는 부팅 시 단 한 번만 서버에서 church를 받아오고 이후로는 다시 조회하지
 * 않으므로(아래 load() effect의 빈 deps), 이게 없으면 그 값을 그대로 초기값으로 쓰는
 * 교회소개 에디터들이 저장 직후엔 로컬 폼 상태 덕에 괜찮아 보이다가, 화면을 나갔다
 * 재진입(재로그인 포함)하면 저장 전 값으로 되돌아간 것처럼 보인다 — 새로고침만 고친다.
 * @param {string} key - church 객체의 최상위 키
 * @param {unknown} value - 새 값, 또는 이전 값을 받아 새 값을 반환하는 함수
 */
export function patchChurchCache(key, value) {
  churchPatchListeners.forEach((apply) => apply(key, value));
}

/**
 * ChurchProvider
 *
 * 부팅 시 교회 데이터를 서버에서 받아 church.config.js(defaultConfig) 위에 얹는다.
 *   1) /api/tenant            — 테넌트 식별(id) + 교회 기본 정보
 *   2) /intro, /worship-schedule, /church/profile — 교회별 콘텐츠(병렬)
 *
 * 병합 결과는 useChurch()를 쓰는 모든 화면에 그대로 반영되므로, 각 컴포넌트는
 * 여전히 church.greeting / church.worshipSchedule / church.social.instagram 만 읽으면 된다.
 *
 * 어느 단계가 실패해도 에러 화면을 띄우지 않고 defaultConfig를 유지한 채 "ready"로 전환한다 —
 * 이 저장소는 배포 시 그 자체로 defaultConfig의 프론트 역할을 하므로, API가 없다는
 * 이유로 화면이 안 보이면 안 된다. 개발자 확인용으로 console.warn만 남긴다.
 * nav(사이트 메뉴 구조)는 서버의 공개 메뉴 API를 우선 쓰고, 조회 실패나 빈 배열(초기 메뉴를
 * 아직 등록하지 않은 교회)이면 defaultConfig.nav로 폴백한다 — 메뉴 데이터 때문에 사이트
 * 내비게이션 전체가 깨지면 안 된다.
 *
 * initialChurch: 테스트에서 커스텀 config를 주입할 때만 사용(주어지면 fetch 자체를 생략한다).
 */
export function ChurchProvider({ children, initialChurch }) {
  const [state, setState] = useState(() => {
    if (initialChurch) return { church: initialChurch, status: "ready" };
    const cached = readCachedChurch();
    // 캐시가 있으면 로딩 화면 없이 바로 보여준다 — load() effect가 그동안 뒤에서
    // 최신 데이터를 다시 받아 state/캐시를 갱신한다.
    return cached ? { church: cached, status: "ready" } : { church: defaultConfig, status: "loading" };
  });

  // initialChurch가 리렌더마다 새 객체로 바뀌는 경우(관리자 화면의 실시간 미리보기 — 편집 중인
  // draft 값을 그대로 흘려보낸다)도 반영한다. useState 초기값은 마운트 시 한 번만 쓰이므로,
  // 이 effect 없이는 두 번째 렌더부터 draft 변경이 미리보기에 반영되지 않는다.
  useEffect(() => {
    if (initialChurch) setState({ church: initialChurch, status: "ready" });
  }, [initialChurch]);

  // 탭 제목도 교회별로 갈라치는 멀티테넌트 값이라 빌드타임 상수로 못 박을 수 없다 — church 로드 완료마다 갱신.
  useEffect(() => {
    if (state.church?.name) document.title = `${state.church.name}`;
  }, [state.church?.name]);

  // meta description·Open Graph도 같은 이유로 런타임에 채운다 — 비어 있으면(또는
  // index.html의 일반 폴백 문구 그대로면) 검색엔진이 임의로 페이지 내비게이션 텍스트를
  // 긁어와 "교회소개. 일정・소식. 스마트 주보 ..." 같은 이상한 검색결과 설명을 만들어내고,
  // 카카오톡 등 공유 미리보기도 "ToGather" 기본 문구만 뜬다.
  useEffect(() => {
    if (!state.church?.name) return;

    function setMeta(selector, createAttrs, content) {
      let meta = document.querySelector(selector);
      if (!meta) {
        meta = document.createElement("meta");
        Object.entries(createAttrs).forEach(([k, v]) => meta.setAttribute(k, v));
        document.head.appendChild(meta);
      }
      meta.content = content;
    }

    // "{교회명} | ToGather" 같은 브랜드 나열 문구 대신, 이 서비스(SaaS — 교회마다 이름만
    // 바뀜)의 핵심 기능을 드러내는 설명으로 통일한다.
    const description = `${state.church.name} 웹앱 - 스마트 주보, 성경 읽기·쓰기, 예배·공지 안내를 한 곳에서 만나보세요.`;

    setMeta('meta[name="description"]', { name: "description" }, description);
    setMeta('meta[property="og:title"]', { property: "og:title" }, state.church.name);
    setMeta('meta[property="og:description"]', { property: "og:description" }, description);
  }, [state.church?.name]);

  // PWA 설치 이름(manifest name/short_name)·아이콘·탭 파비콘·iOS 홈 화면 아이콘도
  // 멀티테넌트 값이다 — 빌드에 박힌 기본값("ToGather", 투게더 로고 — index.html/
  // manifest.webmanifest)은 한 배포가 여러 교회 도메인을 동시에 서빙하는 이 구조에서
  // 특정 교회 전용으로 쓰일 수 없다. 이름은 교회 데이터가 있으면 항상 교체하고(홈 화면에
  // "ToGather" 대신 교회명으로 추가되도록), 아이콘은 교회가 커스텀 이미지를 업로드했을
  // 때만 교체한다(없으면 기본 ToGather 로고를 그대로 둔다).
  //
  // appIconUrl(홈 화면 설치 아이콘)과 faviconUrl(브라우저 탭/구글 검색결과 아이콘)은
  // 서로 다른 값이다 — 홈 화면 아이콘은 192~512px 큰 사이즈+세이프존 여백을 두고
  // 만드는 게 보통이라, 그 이미지를 그대로 16~48px 파비콘으로 축소하면 잘 안 보인다.
  // apple-touch-icon(iOS 홈 화면 추가)과 manifest.icons(Android/Chrome 설치)는
  // appIconUrl에, <link rel="icon">(탭/검색결과)은 faviconUrl에 각각 따로 연결한다.
  const originalManifestHrefRef = useRef(null);
  useEffect(() => {
    const name = state.church?.name;
    if (!name) return;
    const iconUrl = state.church?.profile?.appIconUrl;
    const faviconUrl = state.church?.profile?.faviconUrl;

    const setLink = (rel, href) => {
      let el = document.querySelector(`link[rel="${rel}"]`);
      if (!el) {
        el = document.createElement("link");
        el.rel = rel;
        document.head.appendChild(el);
      }
      el.href = href;
    };
    if (iconUrl) setLink("apple-touch-icon", iconUrl);
    setLink("icon", faviconUrl || iconUrl || "/icons/192x192.png");

    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (!manifestLink) return;
    if (!originalManifestHrefRef.current) originalManifestHrefRef.current = manifestLink.href;

    let objectUrl;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(originalManifestHrefRef.current);
        const manifest = await res.json();
        // church.shortName은 쓰지 않는다 — church.config.js의 기본값("교회")이 그대로
        // 남아있을 수 있는 필드라, 테넌트 응답이 그 필드를 안 내려주면 실제 교회명이 와도
        // short_name만 계속 기본값으로 고정될 수 있다. name은 항상 테넌트 조회로 갱신되는
        // 필드라 안전하다.
        manifest.name = name;
        manifest.short_name = name;
        if (iconUrl) manifest.icons = [{ src: iconUrl, sizes: "any", type: "image/png" }];
        if (cancelled) return;
        objectUrl = URL.createObjectURL(
          new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" }),
        );
        manifestLink.href = objectUrl;
      } catch (err) {
        console.warn("[ChurchProvider] PWA manifest 교체 실패 — 기본값을 유지합니다.", err);
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [state.church?.name, state.church?.profile?.appIconUrl]);

  useEffect(() => {
    const applyPatch = (key, value) => {
      setState((prev) => {
        const nextValue = typeof value === "function" ? value(prev.church[key]) : value;
        const church = { ...prev.church, [key]: nextValue };
        writeCachedChurch(church);
        return { ...prev, church };
      });
    };
    churchPatchListeners.add(applyPatch);
    return () => {
      churchPatchListeners.delete(applyPatch);
    };
  }, []);

  useEffect(() => {
    if (initialChurch) return;
    let cancelled = false;

    async function load() {
      let church = defaultConfig;

      // 1) 테넌트 — 이후 요청의 X-Church-Id를 정하므로 먼저 단독으로 조회한다.
      try {
        const tenant = await getTenantWithRetry(
          import.meta.env.VITE_DEV_CHURCH_DOMAIN || window.location.hostname,
        );
        setCurrentChurchId(tenant.id);
        church = mergeChurchFields(church, tenant);
      } catch (err) {
        console.warn("[ChurchProvider] 테넌트 조회 실패 — 로컬 기본 설정으로 표시합니다.", err);
      }

      // 2) 교회별 콘텐츠 — 하나가 실패해도 나머지는 반영한다.
      const [intro, schedule, profile, menus] = await Promise.allSettled([
        getChurchIntro(church.id),
        getWorshipSchedule(),
        getChurchProfile(church.id),
        getPublicMenus(church.id),
      ]);

      church = mergeChurchFields(church, introToChurchFields(valueOf(intro, "교회소개 콘텐츠")));

      const worshipSchedule = valueOf(schedule, "예배 시간표");
      if (worshipSchedule?.regular?.length) church = { ...church, worshipSchedule };

      // church.profile에 통째로 담아둔다 — MainBanner(대표이미지)/Giving(후원계좌) 등
      // 여러 화면이 각자 getChurchProfile을 다시 부르지 않고 useChurch()로만 읽게 하기 위함.
      const profileData = valueOf(profile, "교회 프로필");
      if (profileData) church = { ...church, profile: profileData };

      // 인스타그램은 교회 프로필(관리자 설정)에서 온다 — 프로필 조회가 성공했으면 그 값을
      // (비운 경우 null까지) 그대로 반영한다. profileData 자체가 없으면(조회 실패) 기존
      // 기본값을 유지한다 — instagram 값의 참/거짓으로 분기하면 관리자가 URL을 지운 것도
      // "미설정"과 구분하지 못해 기존 값이 계속 남는다.
      if (profileData) {
        church = { ...church, social: { ...church.social, instagram: profileData.instagramUrl ?? null } };
      }

      // 홈 배너 큰 타이틀도 같은 프로필(관리자 메인페이지 관리의 "슬로건")에서 온다 —
      // 비워두면(미설정) church.config.js의 기본 문구를 그대로 유지한다("비워두면 기본
      // 배너 이미지가 표시됩니다"와 같은 대표이미지 필드의 폴백 규칙과 동일하게 맞춤).
      if (profileData?.slogan) {
        church = { ...church, mainBanner: { ...church.mainBanner, title: profileData.slogan } };
      }

      const menuData = valueOf(menus, "메뉴");
      const nav = menuData?.length ? menuData : defaultConfig.nav;

      const finalChurch = { ...church, nav };
      if (!cancelled) {
        setState({ church: finalChurch, status: "ready" });
        writeCachedChurch(finalChurch);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <ChurchContext.Provider value={state}>{children}</ChurchContext.Provider>;
}

export function useChurch() {
  const ctx = useContext(ChurchContext);
  if (!ctx) throw new Error("useChurch must be used inside ChurchProvider");
  return { church: ctx.church, loading: ctx.status === "loading" };
}
