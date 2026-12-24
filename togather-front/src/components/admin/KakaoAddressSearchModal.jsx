import { useEffect } from "react";

/**
 * 주소 검색 — 커스텀 팝업 대신 카카오(다음) 우편번호 서비스의 기본 팝업을 그대로
 * 띄운다. 이 컴포넌트는 화면에 아무것도 그리지 않고(return null), 마운트되면 바로
 * daum.Postcode 팝업을 연다 — 호출부는 기존처럼 `{picker && <KakaoAddressSearchModal .../>}`
 * 형태로 조건부 렌더링만 하면 된다.
 *
 * 좌표(lat/lng)가 필요한 호출부(지도 마커용)를 위해, 고른 주소를 카카오맵 SDK의
 * Geocoder로 좌표 변환해서 함께 넘긴다(Postcode 서비스 자체는 좌표를 주지 않는다).
 * 사전 조건은 KakaoMap.jsx와 같다(index.html의 Maps SDK 스크립트, libraries=services,
 * autoload=false 후 kakao.maps.load()로 초기화) + index.html의 postcode.v2.js 스크립트.
 */
export default function KakaoAddressSearchModal({ onConfirm, onCancel }) {
  useEffect(() => {
    if (!window.daum?.Postcode) {
      onCancel?.();
      return;
    }
    const postcode = new window.daum.Postcode({
      oncomplete: (data) => {
        const label = data.roadAddress || data.jibunAddress || data.address;
        if (!window.kakao?.maps) {
          onConfirm({ label, lat: null, lng: null });
          return;
        }
        window.kakao.maps.load(() => {
          const geocoder = new window.kakao.maps.services.Geocoder();
          geocoder.addressSearch(label, (result, status) => {
            const found = status === window.kakao.maps.services.Status.OK && result[0];
            onConfirm({
              label,
              lat: found ? Number(result[0].y) : null,
              lng: found ? Number(result[0].x) : null,
            });
          });
        });
      },
      // 사용자가 팝업 자체의 닫기(X) 버튼으로 선택 없이 닫은 경우에만 취소 처리한다
      // (주소를 고르면 oncomplete 다음에 자동으로도 닫히지만 그땐 "complete"로 넘어온다).
      onclose: (state) => {
        if (state === "FORCE_CLOSE") onCancel?.();
      },
    });
    postcode.open();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
