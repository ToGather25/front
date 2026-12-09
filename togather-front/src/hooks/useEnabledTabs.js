import { useMemo } from "react";
import { useChurch } from "@/contexts/ChurchContext";

/** nav 항목 to의 쿼리스트링에서 tab 값만 뽑는다. */
function tabParamFromTo(to) {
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
