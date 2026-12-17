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

/**
 * menuLabel과 일치하는 nav 항목의 children을 그 순서 그대로 { key, label } 탭 목록으로
 * 돌려준다. label(화면에 보여줄 글자)과 key(URL의 tab= 값이자 콘텐츠를 찾는 기준)를
 * 분리한 이유 — 두 가지가 교회마다 서로 다르게 어긋날 수 있다:
 * 1) 같은 탭인데 label만 더 예쁘게 다듬어져 있는 경우(예: key="구역모임"인데
 *    label="구역 모임") — 이땐 key가 그대로 하드코딩 값과 같아서 멀쩡히 동작해야 한다.
 * 2) 교회마다 메뉴를 다르게 구성해 label과 key 자체가 하드코딩 값과 전혀 다른 경우
 *    (예: "국내외 사역" 대신 "국내외 선교") — 이땐 문자열이 같은지 비교하지 않고
 *    "몇 번째 탭인지"(인덱스)로 어떤 콘텐츠를 보여줄지 정해야 한다(호출부 책임).
 * nav에 해당 메뉴가 없으면(아직 못 받아왔거나 구조가 다르면) allTabs를 { key: t, label: t }
 * 형태로 그대로 쓴다.
 */
export function useNavTabs(menuLabel, allTabs) {
  const { church } = useChurch();
  const navChildren = church.nav?.find((item) => item.label === menuLabel)?.children;
  return useMemo(() => {
    if (!navChildren?.length) return allTabs.map((t) => ({ key: t, label: t }));
    return navChildren.map((c) => ({ key: tabParamFromTo(c.to) ?? c.label, label: c.label }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navChildren, allTabs]);
}
