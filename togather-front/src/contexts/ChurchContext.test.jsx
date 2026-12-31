import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render, screen, waitFor, act } from "@testing-library/react";
import { ChurchProvider, useChurch, patchChurchCache } from "./ChurchContext";
import defaultConfig from "@/config/church.config";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn() },
  setCurrentChurchId: vi.fn(),
}));

import api, { setCurrentChurchId } from "@/services/api";

function Probe() {
  const { church, loading } = useChurch();
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="name">{church.name}</span>
      <span data-testid="tel">{church.tel}</span>
      <span data-testid="navCount">{church.nav.length}</span>
      <span data-testid="instagram">{church.social?.instagram ?? "none"}</span>
      <span data-testid="mainBannerTitle">{church.mainBanner?.title}</span>
      <span data-testid="greetingTitle">{church.greeting?.title}</span>
      <span data-testid="sundaySchoolCount">{church.sundaySchool?.length ?? 0}</span>
      <span data-testid="firstWorship">{church.worshipSchedule?.regular?.[0]?.name}</span>
    </div>
  );
}

/**
 * ChurchProvider는 tenant 조회 후 intro/worship-schedule/profile을 병렬로 부른다.
 * url별로 응답을 지정하고, 지정하지 않은 url은 거부(=미설정)시킨다.
 */
function mockEndpoints({ tenant, intro, schedule, profile, menus }) {
  api.get.mockImplementation((url) => {
    if (url === "/tenant") {
      return tenant ? Promise.resolve({ data: { data: tenant } }) : Promise.reject(new Error("no tenant"));
    }
    if (url.endsWith("/intro")) {
      return intro ? Promise.resolve({ data: { data: intro } }) : Promise.reject(new Error("no intro"));
    }
    if (url === "/church/worship-schedule") {
      return schedule
        ? Promise.resolve({ data: { data: schedule } })
        : Promise.reject(new Error("no schedule"));
    }
    if (url === "/church/profile") {
      return profile
        ? Promise.resolve({ data: { data: profile } })
        : Promise.reject(new Error("no profile"));
    }
    if (url.endsWith("/menus")) {
      return menus ? Promise.resolve({ data: { data: menus } }) : Promise.reject(new Error("no menus"));
    }
    return Promise.reject(new Error(`unexpected url: ${url}`));
  });
}

describe("ChurchContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 캐시(localStorage)는 테스트 간 공유되는 jsdom 인스턴스에 남으므로, 매번 비워
    // "캐시 없음" 상태에서 시작하는 테스트들이 이전 테스트가 써둔 캐시에 오염되지 않게 한다.
    localStorage.clear();
  });

  it("초기 렌더 시 defaultConfig로 즉시 보여준다(로딩 중에도 화면이 비지 않음)", () => {
    api.get.mockReturnValue(new Promise(() => {})); // 영구 대기 — 아직 응답 없음
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    expect(screen.getByTestId("loading").textContent).toBe("true");
    expect(screen.getByTestId("name").textContent).toBe(defaultConfig.name);
  });

  it("tenant 조회 성공 시 응답 데이터로 교체되고 setCurrentChurchId가 호출된다", async () => {
    api.get.mockResolvedValue({
      data: { data: { id: 42, name: "테스트교회", tel: "02-0000-0000" } },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("name").textContent).toBe("테스트교회"));
    expect(screen.getByTestId("loading").textContent).toBe("false");
    expect(setCurrentChurchId).toHaveBeenCalledWith(42);
  });

  it("교회 데이터 로드가 끝나면 meta description을 교회명+핵심기능 소개 문구로 채운다(검색엔진이 내비게이션 텍스트를 긁어가지 않도록, '| ToGather' 같은 브랜드 나열 대신 기능을 드러냄)", async () => {
    api.get.mockResolvedValue({ data: { data: { id: 1, name: "부분응답교회" } } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("name").textContent).toBe("부분응답교회"));
    const expectedDescription =
      "부분응답교회 웹앱 - 스마트 주보, 성경 읽기·쓰기, 예배·공지 안내를 한 곳에서 만나보세요.";
    await waitFor(() =>
      expect(document.querySelector('meta[name="description"]').content).toBe(expectedDescription),
    );
    expect(document.querySelector('meta[property="og:title"]').content).toBe("부분응답교회");
    expect(document.querySelector('meta[property="og:description"]').content).toBe(
      expectedDescription,
    );
  });

  it("커스텀 앱 아이콘이 없어도 PWA manifest의 name/short_name은 교회명으로 교체한다(홈 화면 추가 시 'ToGather' 대신 교회명이 뜨도록)", async () => {
    const manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "/manifest.webmanifest";
    document.head.appendChild(manifestLink);

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve({ name: "ToGather", short_name: "ToGather", icons: [{ src: "/icons/192x192.png" }] }),
    });
    globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-manifest");
    globalThis.URL.revokeObjectURL = vi.fn();

    try {
      api.get.mockResolvedValue({ data: { data: { id: 1, name: "교회앱이름" } } });
      render(
        <ChurchProvider>
          <Probe />
        </ChurchProvider>,
      );

      await waitFor(() => expect(screen.getByTestId("name").textContent).toBe("교회앱이름"));

      // 초기 렌더의 placeholder 기본값("교회")으로 한 번, 실제 응답("교회앱이름")으로 한 번 —
      // 총 두 번 이상 호출될 수 있으므로, 가장 마지막 호출이 최종 반영된 값일 때까지
      // 전체 assertion을 한 블록에서 함께 재시도한다(따로 떼어 재조회하면 그 사이 또
      // 다른 호출이 끼어들어 깨질 수 있다).
      await waitFor(async () => {
        const lastCall = globalThis.URL.createObjectURL.mock.calls.at(-1);
        expect(lastCall).toBeTruthy();
        const manifestJson = JSON.parse(await lastCall[0].text());
        expect(manifestJson.name).toBe("교회앱이름");
        expect(manifestJson.short_name).toBe("교회앱이름");
        // 커스텀 아이콘(profile.appIconUrl)을 안 줬으므로 기본 아이콘은 그대로 유지돼야 한다.
        expect(manifestJson.icons).toEqual([{ src: "/icons/192x192.png" }]);
      });
    } finally {
      document.head.removeChild(manifestLink);
      globalThis.fetch = originalFetch;
    }
  });

  it("앱 아이콘만 올리고 파비콘은 안 올리면, 탭 아이콘도 앱 아이콘으로 대체된다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "아이콘교회" },
      profile: { appIconUrl: "https://img/app-icon.png" },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() =>
      expect(document.querySelector('link[rel="apple-touch-icon"]').href).toBe(
        "https://img/app-icon.png",
      ),
    );
    expect(document.querySelector('link[rel="icon"]').href).toBe("https://img/app-icon.png");
  });

  it("파비콘을 앱 아이콘과 따로 올리면, 탭 아이콘(파비콘)과 홈 화면 아이콘(앱 아이콘)이 서로 다른 이미지로 각각 적용된다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "분리교회" },
      profile: {
        appIconUrl: "https://img/app-icon.png",
        faviconUrl: "https://img/favicon.png",
      },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() =>
      expect(document.querySelector('link[rel="icon"]').href).toBe("https://img/favicon.png"),
    );
    expect(document.querySelector('link[rel="apple-touch-icon"]').href).toBe(
      "https://img/app-icon.png",
    );
  });

  it("tenant 응답에 없는 필드는 defaultConfig 값으로 fallback된다", async () => {
    // API가 nav 필드를 안 내려줘도(예: address 등 일부 필드 누락) church.nav는 defaultConfig 값을 유지해야 한다
    api.get.mockResolvedValue({ data: { data: { id: 1, name: "부분응답교회" } } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("name").textContent).toBe("부분응답교회"));
    // tel은 응답에 없었으므로 defaultConfig.tel 그대로여야 한다
    expect(screen.getByTestId("tel").textContent).toBe(defaultConfig.tel);
  });

  it("tenant 응답이 nav를 빈 배열로 내려줘도 defaultConfig.nav를 유지한다(백엔드-프론트 필드명 충돌 방지)", async () => {
    // 백엔드 /api/tenant가 관련 없는 용도로 nav: []를 내려주는 경우가 있음 —
    // 얕은 병합이 이를 그대로 받아들이면 GNB 메뉴 전체가 사라진다(실제 버그 재현).
    api.get.mockResolvedValue({ data: { data: { id: 1, name: "충돌교회", nav: [] } } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("name").textContent).toBe("충돌교회"));
    expect(screen.getByTestId("navCount").textContent).toBe(String(defaultConfig.nav.length));
  });

  it("tenant 조회 실패 시 에러 화면 대신 defaultConfig로 폴백한다(백엔드 미배포 환경 대응)", async () => {
    api.get.mockRejectedValue(new Error("network error"));
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("name").textContent).toBe(defaultConfig.name);
    expect(screen.queryByText("교회 정보를 찾을 수 없습니다.")).not.toBeInTheDocument();
  });

  it("교회 프로필의 instagramUrl이 social.instagram으로 병합된다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "인스타교회" },
      profile: { instagramUrl: "https://www.instagram.com/okgil" },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("instagram").textContent).toBe("https://www.instagram.com/okgil"),
    );
  });

  it("교회 프로필의 슬로건이 홈 배너 큰 타이틀(mainBanner.title)로 병합된다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "슬로건교회" },
      profile: { slogan: "함께 걸어가는 믿음의 공동체" },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("mainBannerTitle").textContent).toBe("함께 걸어가는 믿음의 공동체"),
    );
  });

  it("프로필에 슬로건이 없으면 홈 배너 타이틀은 기본 설정값을 유지한다", async () => {
    mockEndpoints({ tenant: { id: 1, name: "무슬로건교회" }, profile: { slogan: null } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("mainBannerTitle").textContent).toBe(defaultConfig.mainBanner.title);
  });

  it("프로필에 인스타그램이 없으면 기본 설정값을 유지한다", async () => {
    mockEndpoints({ tenant: { id: 1, name: "무인스타교회" }, profile: { instagramUrl: null } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("instagram").textContent).toBe(
      defaultConfig.social.instagram ?? "none",
    );
  });

  it("교회소개 섹션(GREETING 등)이 내려오면 church의 해당 블록을 덮어쓴다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "소개교회" },
      intro: { GREETING: { title: "서버 인사말", paragraphs: [] } },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("greetingTitle").textContent).toBe("서버 인사말"));
  });

  it("신규 소개 섹션(SUNDAY_SCHOOL 등)도 church의 해당 블록으로 매핑된다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "주일학교교회" },
      intro: { SUNDAY_SCHOOL: [{ name: "유치부" }, { name: "초등부" }] },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("sundaySchoolCount").textContent).toBe("2"));
  });

  it("설정되지 않은 교회소개 섹션은 기본 설정을 유지한다", async () => {
    // 백엔드는 설정된 섹션만 내려준다 — VISION만 와도 GREETING이 지워지면 안 된다
    mockEndpoints({ tenant: { id: 1, name: "부분소개교회" }, intro: { VISION: { year: 2030 } } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("greetingTitle").textContent).toBe(defaultConfig.greeting.title);
  });

  it("예배 시간표가 내려오면 교체하고, 비어 있으면 기본 설정을 유지한다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "예배교회" },
      schedule: { regular: [{ name: "서버 1부", time: "9시", location: "본당" }], departments: [] },
    });
    const { unmount } = render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("firstWorship").textContent).toBe("서버 1부"));
    unmount();

    mockEndpoints({
      tenant: { id: 1, name: "예배교회" },
      schedule: { regular: [], departments: [] },
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("firstWorship").textContent).toBe(
      defaultConfig.worshipSchedule.regular[0].name,
    );
  });

  it("공개 메뉴 API가 비어있지 않은 트리를 내려주면 그걸 nav로 쓴다", async () => {
    mockEndpoints({
      tenant: { id: 1, name: "메뉴교회" },
      menus: [{ code: "HOME", label: "홈", to: "/", children: [] }],
    });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("navCount").textContent).toBe("1"));
  });

  it("공개 메뉴 API가 빈 배열이거나 실패하면 defaultConfig.nav로 폴백한다", async () => {
    mockEndpoints({ tenant: { id: 1, name: "메뉴없는교회" }, menus: [] });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("navCount").textContent).toBe(String(defaultConfig.nav.length));
  });

  it("콘텐츠 조회가 모두 실패해도 기본 설정으로 ready 상태가 된다", async () => {
    mockEndpoints({ tenant: { id: 1, name: "실패교회" } }); // intro/schedule/profile 전부 거부
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("name").textContent).toBe("실패교회");
    expect(screen.getByTestId("greetingTitle").textContent).toBe(defaultConfig.greeting.title);
  });

  it("직전 방문에서 캐시해둔 church가 있으면 로딩 없이 즉시 그 값을 보여주고, 응답이 오면 교체한다", async () => {
    localStorage.setItem(
      "togather:church-cache",
      JSON.stringify({ ...defaultConfig, name: "캐시된교회" }),
    );
    api.get.mockReturnValue(new Promise(() => {})); // 아직 응답 없음 — 캐시만으로 판단
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    // 캐시가 있으면 loading 단계 없이 처음부터 ready + 캐시된 값이어야 한다.
    expect(screen.getByTestId("loading").textContent).toBe("false");
    expect(screen.getByTestId("name").textContent).toBe("캐시된교회");
  });

  it("캐시된 church를 먼저 보여준 뒤에도 백그라운드 조회가 끝나면 최신 값으로 갱신하고 캐시도 다시 쓴다", async () => {
    localStorage.setItem(
      "togather:church-cache",
      JSON.stringify({ ...defaultConfig, name: "오래된교회" }),
    );
    mockEndpoints({ tenant: { id: 1, name: "최신교회" } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );

    expect(screen.getByTestId("name").textContent).toBe("오래된교회");
    await waitFor(() => expect(screen.getByTestId("name").textContent).toBe("최신교회"));
    expect(JSON.parse(localStorage.getItem("togather:church-cache")).name).toBe("최신교회");
  });

  it("patchChurchCache로 저장 직후 반영하면, 이후 재마운트에서도 최신 값을 보여준다(재로그인 stale 버그 재현)", async () => {
    // ChurchProvider는 부팅 시 한 번만 서버에서 받아오고 이후 재조회하지 않는다. 저장 API가
    // ChurchContext에 알리지 않으면, 에디터를 나갔다 다시 들어와도(재로그인 포함) church는
    // 저장 전 값 그대로라 "저장했는데 안 바뀐 것처럼" 보인다 — patchChurchCache가 이를 고친다.
    mockEndpoints({
      tenant: { id: 1, name: "교회" },
      intro: { GREETING: { title: "저장 전 인사말", paragraphs: [] } },
    });
    const { unmount } = render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("greetingTitle").textContent).toBe("저장 전 인사말"));

    act(() => patchChurchCache("greeting", { title: "저장된 인사말", paragraphs: [] }));
    expect(screen.getByTestId("greetingTitle").textContent).toBe("저장된 인사말");
    expect(JSON.parse(localStorage.getItem("togather:church-cache")).greeting.title).toBe(
      "저장된 인사말",
    );

    // 화면을 나갔다(언마운트) 재진입(재마운트)해도 — 새 ChurchProvider 인스턴스가 캐시를 읽으므로 —
    // patchChurchCache가 갱신해둔 값을 그대로 보여줘야 한다.
    unmount();
    api.get.mockReturnValue(new Promise(() => {}));
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    expect(screen.getByTestId("greetingTitle").textContent).toBe("저장된 인사말");
  });

  it("다른 곳에서 두 번째 ChurchProvider 인스턴스가 마운트/언마운트돼도, 원래 인스턴스의 patchChurchCache는 계속 동작한다(RootLayout이 자체 ChurchProvider를 또 감싸던 구조에서 관리자 화면(AdminLayout, main.jsx의 ChurchProvider만 씀)으로 이동할 때마다 RootLayout 쪽 인스턴스의 언마운트가 전역 콜백을 null로 끊어, 저장 직후 반영이 끊기던 버그 회귀 방지)", async () => {
    mockEndpoints({ tenant: { id: 1, name: "교회A" } });
    render(
      <ChurchProvider>
        <Probe />
      </ChurchProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("name").textContent).toBe("교회A"));

    // 예: "/"(RootLayout)에서 "/admin"(AdminLayout)으로 이동하며 다른 ChurchProvider
    // 인스턴스가 잠깐 마운트됐다 언마운트된다.
    const second = render(
      <ChurchProvider>
        <div />
      </ChurchProvider>,
    );
    second.unmount();

    act(() => patchChurchCache("name", "수정된교회A"));
    expect(screen.getByTestId("name").textContent).toBe("수정된교회A");
  });

  it("initialChurch가 주어지면 fetch를 생략하고 즉시 ready 상태다(테스트 주입용)", () => {
    render(
      <ChurchProvider initialChurch={{ ...defaultConfig, name: "주입교회" }}>
        <Probe />
      </ChurchProvider>,
    );
    expect(screen.getByTestId("loading").textContent).toBe("false");
    expect(screen.getByTestId("name").textContent).toBe("주입교회");
    expect(api.get).not.toHaveBeenCalled();
  });
});
