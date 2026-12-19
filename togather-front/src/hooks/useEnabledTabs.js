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
 * 돌려준다. key는 항상 서버가 내려주는 code(관리자가 메뉴관리에서 바꿀 수 없는 고정
 * 식별자, church_menu.code)를 쓴다 — label과 순서는 교회마다 자유롭게 바뀌고(메뉴관리의
 * "노출" 체크로 특정 탭을 숨기면 그 뒤 탭들의 순서/인덱스가 전부 하나씩 당겨진다), 그래서
 * "몇 번째 탭인지"(인덱스)로 콘텐츠를 고르면 숨긴 탭 바로 뒤의 탭들이 전부 엉뚱한 콘텐츠를
 * 보여주게 된다. 호출부는 반드시 key(=code)로 콘텐츠를 찾아야 한다 — 인덱스 매칭 금지.
 * allTabs는 { code, label } 배열(이 메뉴의 기본/전체 탭 목록)이다. nav에 해당 메뉴가
 * 없으면(아직 못 받아왔거나 구조가 다르면) allTabs를 그대로 쓴다.
 */
export function useNavTabs(menuLabel, allTabs) {
  const { church } = useChurch();
  const navChildren = church.nav?.find((item) => item.label === menuLabel)?.children;
  return useMemo(() => {
    if (!navChildren?.length) return allTabs.map((t) => ({ key: t.code, label: t.label }));
    return navChildren.map((c) => ({
      key: c.code ?? tabParamFromTo(c.to) ?? c.label,
      label: c.label,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navChildren, allTabs]);
}
