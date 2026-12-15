import { createContext, useContext } from "react";

const mobileDrawerContext = createContext(null);

/**
 * RootLayout이 소유한 모바일 사이드 드로어 열기 함수를 하위 페이지에 공급한다 — 페이지
 * 자체 헤더(MobilePageHeader)에서 메인 헤더와 똑같은 메뉴 버튼을 재현할 때 쓴다.
 */
export function MobileDrawerProvider({ openDrawer, children }) {
  return <mobileDrawerContext.Provider value={openDrawer}>{children}</mobileDrawerContext.Provider>;
}

/** @returns {() => void} 모바일 사이드 드로어를 연다. Provider 밖이면 아무 동작도 하지 않는다. */
export function useMobileDrawer() {
  const openDrawer = useContext(mobileDrawerContext);
  return openDrawer ?? (() => {});
}
