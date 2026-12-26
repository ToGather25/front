import { useEffect, useRef, useState } from "react";
import BubbleLoader from "./BubbleLoader";
import { fetchKakaoStaticMapDataUrl } from "@/services/kakaoStaticMap";

/**
 * 카카오맵 공통 컴포넌트
 *
 * 사전 조건: index.html에 다음 스크립트 포함 (libraries=services 필수)
 *   <script src="//dapi.kakao.com/v2/maps/sdk.js?appkey={KEY}&autoload=false&libraries=services"></script>
 *
 * @param {string}  address   - 지도에 표시할 주소 (좌표 변환 + 마커 인포윈도우에 사용)
 * @param {string}  churchId  - printMode 정적 지도를 서버(/churches/{id}/jubo/map-image)에서 받아올 때 필요
 * @param {number}  level     - 확대 수준 (기본 4, 낮을수록 확대)
 * @param {boolean} draggable - false이면 드래그/스크롤/더블클릭 비활성화 (기본 true)
 * @param {string}  className - 컨테이너 클래스
 * @param {boolean} printMode - true면 인터랙티브 지도 대신 정적 이미지를 그린다
 *   (html2canvas 등으로 캡처할 때 쓴다 — 동적 지도 타일은 CORS 미허용이라 캡처가 안 됨)
 */
export default function KakaoMap({ address, churchId, level = 4, draggable = true, className = "", style, showTraffic = false, showControls = true, showInfoWindow = true, printMode = false }) {
  const containerRef = useRef(null);
  const [error, setError] = useState(null);
  const [staticUrl, setStaticUrl] = useState(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!printMode) return;
    let cancelled = false;
    fetchKakaoStaticMapDataUrl(churchId, { level }).then((url) => {
      if (cancelled) return;
      if (url) setStaticUrl(url);
      else setError("지도를 불러올 수 없습니다.");
    });
    return () => {
      cancelled = true;
    };
  }, [churchId, level, printMode]);

  useEffect(() => {
    if (!address || printMode) return;


    if (!window.kakao || !window.kakao.maps) {
      setError("카카오맵 SDK를 불러올 수 없습니다.");
      return;
    }

    // maps.load()와 addressSearch는 둘 다 비동기라, 콜백이 돌아올 때쯤 컴포넌트가 이미
    // 언마운트(라우트 이동 등)됐을 수 있다 — 그 상태로 containerRef.current(null)를 Map에
    // 넘기면 SDK 내부에서 currentStyle을 읽다 TypeError가 난다. cancelled 플래그와
    // containerRef.current 존재 여부로 그 경우를 건너뛴다.
    let cancelled = false;

    window.kakao.maps.load(() => {
      if (cancelled || !containerRef.current) return;
      try {
        const geocoder = new window.kakao.maps.services.Geocoder();

        geocoder.addressSearch(address, (result, status) => {
          if (cancelled || !containerRef.current) return;
          if (status !== window.kakao.maps.services.Status.OK) {
            setError("주소를 찾을 수 없습니다.");
            return;
          }

          const coords = new window.kakao.maps.LatLng(result[0].y, result[0].x);
          const map = new window.kakao.maps.Map(containerRef.current, {
            center: coords,
            level,
            draggable,
            scrollwheel: draggable,
            disableDoubleClick: !draggable,
            disableDoubleClickZoom: !draggable,
          });

          mapRef.current = map;

          // 교통정보 오버레이 추가
          if (showTraffic) {
            map.addOverlayMapTypeId(window.kakao.maps.MapTypeId.TRAFFIC);
          }

          // 마커
          const marker = new window.kakao.maps.Marker({ map, position: coords });

          // 인포윈도우 (주소 표시)
          if (showInfoWindow) {
            const infowindow = new window.kakao.maps.InfoWindow({
              content: `<div style="padding:var(--size-6) var(--size-12);font-size:var(--size-13);font-family:Pretendard,sans-serif;white-space:nowrap;">${address}</div>`,
            });
            infowindow.open(map, marker);
          }

          // 지도 타입 컨트롤, 확대/축소 컨트롤
          if (showControls) {
            map.addControl(
              new window.kakao.maps.MapTypeControl(),
              window.kakao.maps.ControlPosition.TOPRIGHT,
            );

            map.addControl(
              new window.kakao.maps.ZoomControl(),
              window.kakao.maps.ControlPosition.RIGHT,
            );
          }
        });
      } catch (e) {
        setError("지도를 불러오는 중 오류가 발생했습니다.");
        console.error("[KakaoMap]", e);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [address, level, draggable, showTraffic, showControls, showInfoWindow, printMode]);

  if (error) {
    return (
      <div
        className={`flex items-center justify-center bg-bluegrey-1 rounded-xl text-body-5 md:text-body-3 text-grey-6 ${className}`}
        style={style}
      >
        {error}
      </div>
    );
  }

  if (printMode) {
    if (staticUrl) {
      return (
        <img
          src={staticUrl}
          alt={address}
          className={className}
          style={{ ...style, objectFit: "cover" }}
        />
      );
    }
    return (
      <div className={`flex items-center justify-center bg-bluegrey-1 rounded-xl ${className}`} style={style}>
        <BubbleLoader size="sm" />
      </div>
    );
  }

  return <div ref={containerRef} className={className} style={style} />;
}
