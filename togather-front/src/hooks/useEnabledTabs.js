import { useMemo } from "react";
import { useChurch } from "@/contexts/ChurchContext";

/** nav 항목 to의 쿼리스트링에서 tab 값만 뽑는다. */
export function tabParamFromTo(to) {
  return new URLSearchParams(to?.split("?")[1] ?? "").get("tab");
}

/**
 * menuLabel과 일치하는 nav 항목의 children(공개 메뉴 API 응답 — 관리자가 메뉴관리에서
 * 숨긴 하위 메뉴는 이미 빠져 있다)에 있는 탭만 걸러 allTabs 중에서 보여준다. 페이지 내부
 * 탭 바가 이 목록을 그대로 쓰면, 사이드바/헤더 메뉴에서 숨긴 하위 메뉴가 페이지 안
 * 탭으로도 계속 남아있는 일이 없어진다. nav에 해당 메뉴 자체가 없으면(아직 못
 * 받아왔거나 구조가 다르면) 모르는 상태에서 탭을 숨기는 것보다 전부 보여주는 쪽이 안전하다.
 *
 * church.nav가 안 바뀌었는데도 매 렌더 새 배열을 반환하면, 호출부에서 이 결과를
 * useEffect 의존성 배열에 넣었을 때 무한 재렌더를 유발할 수 있어 useMemo로 참조를 고정한다.
 */
export function useEnabledTabs(menuLabel, allTabs) {
  const { church } = useChurch();
  const navChildren = church.nav?.find((item) => item.label === menuLabel)?.children;
  return useMemo(() => {
    if (!navChildren?.length) return allTabs;
    return allTabs.filter((tab) => navChildren.some((child) => tabParamFromTo(child.to) === tab));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navChildren, allTabs]);
}

/** 공백/가운뎃점/슬래시를 지워 라벨을 비교 가능한 형태로 맞춘다("구역 모임" vs "구역모임" 같은
 * 사소한 표기 차이를 흡수한다). */
function normalizeLabel(label) {
  return (label ?? "").replace(/[\s/·]+/g, "");
}

// 실제 운영 교회에서 발견된, 기본 라벨과 다르지만 같은 탭을 가리키는 표기들.
// 새로 발견되면 여기에 추가한다(정규화된 라벨 기준).
const LABEL_ALIASES = {
  국내외선교: "국내외사역",
};

/** label이 allTabs({code,label}[]) 중 어느 항목을 가리키는지 찾아 그 code를 돌려준다.
 * 못 찾으면 null. */
export function canonicalTabCode(label, allTabs) {
  const norm = normalizeLabel(label);
  const aliased = LABEL_ALIASES[norm] ?? norm;
  return allTabs.find((t) => normalizeLabel(t.label) === aliased)?.code ?? null;
}

/**
 * menuLabel과 일치하는 nav 항목의 children을 그 순서 그대로 { key, label } 탭 목록으로
 * 돌려준다.
 *
 * key는 서버의 church_menu.code가 아니라, 라벨을 allTabs(이 메뉴의 기본 탭 카탈로그,
 * {code,label}[])와 매칭해서 얻은 "이 프론트가 아는 code"다 — 실제 운영 교회들의
 * church_menu.code는 교회마다 다른 체계로 심어져 있어(예: 의미 있는 이름 대신
 * INTRO_1, INTRO_2… 식 번호) 백엔드 code 값 자체로는 어떤 콘텐츠인지 알 수 없다.
 * 반면 라벨은 거의 항상 기본값 그대로이거나 알려진 동의어 정도만 다르므로(라벨을
 * 완전히 다른 글자로 바꾸는 경우는 드물다), 라벨 매칭이 더 안정적이다.
 *
 * 이 방식은 두 가지 기존 버그를 동시에 해결한다 — (1) 라벨만 다른 경우("국내외 사역"
 * 대신 "국내외 선교")는 LABEL_ALIASES로 흡수되고, (2) 메뉴관리에서 탭을 숨겨 순서가
 * 당겨지는 경우도 각 탭을 "몇 번째인지"가 아니라 "라벨이 무엇인지"로 독립적으로
 * 매칭하므로 영향을 받지 않는다. 라벨조차 못 알아보면(완전히 다른 문구로 바꾼 경우)
 * key는 null이 되고, 호출부가 이미 가진 "알 수 없는 탭 → 첫 탭 콘텐츠로 대체" 안전망이
 * 받는다. nav에 해당 메뉴가 없으면(아직 못 받아왔거나 구조가 다르면) allTabs를 그대로 쓴다.
 */
export function useNavTabs(menuLabel, allTabs) {
  const { church } = useChurch();
  const navChildren = church.nav?.find((item) => item.label === menuLabel)?.children;
  return useMemo(() => {
    if (!navChildren?.length) return allTabs.map((t) => ({ key: t.code, label: t.label }));
    return navChildren.map((c) => ({
      key: canonicalTabCode(c.label, allTabs) ?? c.code ?? c.label,
      label: c.label,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navChildren, allTabs]);
}
