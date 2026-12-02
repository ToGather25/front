import { useState, useEffect } from "react";

// ─────────────────────────────────────────────────────
// 스크롤 방향에 따라 헤더 노출 여부를 결정하는 훅
// 페이지 최상단 근처(threshold 이내)에서는 항상 노출, 마지막으로 방향이
// 확정된 지점(anchor) 대비 아래로 delta 이상 스크롤하면 숨김, 위로 delta
// 이상 스크롤하면 다시 노출한다.
//
// anchor는 "방향이 확정될 때만" 갱신한다(매 프레임 갱신하지 않음) — 그래야
// 트랙패드/마우스의 미세한 스크롤 노이즈에 흔들리지 않고 진짜 방향 전환만
// 반영된다. (참고: 헤더를 숨길 때 max-height 같은 레이아웃 속성을 썼던
// 이전 구현은 헤더 높이만큼 문서 전체 높이가 줄면서, 콘텐츠가 짧은
// 페이지에서 스크롤 가능 범위 자체가 줄어 브라우저가 scrollY를 강제로
// 당겨버렸다(clamp) — 이걸 "위로 스크롤함"으로 오인해 헤더를 다시 켜고,
// 문서가 다시 늘어나 또 꺼지는 진동이 반짝임의 진짜 원인이었다. 지금은
// 레이아웃에 영향을 주지 않는 transform으로 숨기므로 이 되먹임 자체가
// 발생할 수 없다.)
//
// atTop은 "최상단 근처" 여부만 별도로 노출한다 — 아래로 스크롤했다가 다시 위로
// 올려 visible이 true가 된 경우와 구분하기 위함(예: 히어로 위 투명 헤더는
// visible이 아니라 atTop 기준으로 켜져야 한다).
//
// RootLayout의 헤더/바텀 네비뿐 아니라, 같은 스크롤 신호가 필요한 다른
// 화면(마이페이지 FAB 등)에서도 재사용한다 — 각자 독립적으로 이 훅을
// 호출해도 window.scrollY를 읽기만 하므로 가볍다.
// ─────────────────────────────────────────────────────
export function useHideHeaderOnScroll({ threshold = 80, delta = 16 } = {}) {
  const [visible, setVisible] = useState(true);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    let anchorY = window.scrollY;
    let ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentY = Math.max(0, window.scrollY);
        setAtTop(currentY <= threshold);
        if (currentY <= threshold) {
          setVisible(true);
          anchorY = currentY;
        } else if (currentY - anchorY > delta) {
          setVisible(false);
          anchorY = currentY;
        } else if (anchorY - currentY > delta) {
          setVisible(true);
          anchorY = currentY;
        }
        ticking = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold, delta]);

  return { visible, atTop };
}
