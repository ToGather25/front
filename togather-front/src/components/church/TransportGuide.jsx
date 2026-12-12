import { useEffect, useRef } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import EmptyState from "@/components/common/EmptyState";
import { kakaoMapLink } from "@/utils/kakaoMapLink";

/** 노선별 경유지에 좌표가 있으면 지도를 그린다 — 노선마다 색이 다른 폴리라인 + 경유지
 * 마커. 사전 조건은 KakaoMap.jsx와 같다(index.html SDK, libraries=services). */
function useRoutesMap(containerRef, routes) {
  const mapRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || !window.kakao?.maps) return;
    let cancelled = false;

    window.kakao.maps.load(() => {
      if (cancelled || !containerRef.current) return;

      const bounds = new window.kakao.maps.LatLngBounds();
      let hasPoint = false;
      routes.forEach((route) => {
        (route.waypoints ?? []).forEach((wp) => {
          if (wp.lat != null && wp.lng != null) {
            bounds.extend(new window.kakao.maps.LatLng(wp.lat, wp.lng));
            hasPoint = true;
          }
        });
      });
      if (!hasPoint) return;

      const map = new window.kakao.maps.Map(containerRef.current, {
        center: bounds.getSouthWest(),
        level: 7,
      });
      mapRef.current = map;

      routes.forEach((route) => {
        const points = (route.waypoints ?? [])
          .filter((wp) => wp.lat != null && wp.lng != null)
          .map((wp) => new window.kakao.maps.LatLng(wp.lat, wp.lng));
        if (points.length === 0) return;

        if (points.length > 1) {
          new window.kakao.maps.Polyline({
            map,
            path: points,
            strokeWeight: 4,
            strokeColor: route.color || "#3B5280",
            strokeOpacity: 0.8,
          });
        }

        points.forEach((pos, idx) => {
          const wp = route.waypoints[idx];
          const marker = new window.kakao.maps.Marker({ map, position: pos });
          const infowindow = new window.kakao.maps.InfoWindow({
            content: `<div style="padding:6px 10px;font-size:13px;font-family:Pretendard,sans-serif;white-space:nowrap;">${wp.label ?? ""}</div>`,
          });
          window.kakao.maps.event.addListener(marker, "click", () => infowindow.open(map, marker));
        });
      });

      map.setBounds(bounds);
    });

    return () => {
      cancelled = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [routes]);

  return mapRef;
}

export default function TransportGuide() {
  const { church } = useChurch();
  const { routes } = church.transportGuide;
  const mapContainerRef = useRef(null);

  const validRoutes = routes.filter((r) => r.waypoints && r.waypoints.length > 0);
  const hasCoords = validRoutes.some((r) => r.waypoints.some((wp) => wp.lat != null && wp.lng != null));
  useRoutesMap(mapContainerRef, validRoutes);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-1 h-6 bg-primary rounded-sm" />
        <h3 className="text-sub-tit-2 font-bold text-grey-11">
          코스별 차량운행 안내
        </h3>
      </div>

      {/* 지도 — 경유지에 좌표가 하나라도 있을 때만 그린다(좌표 없이 위치명만 있는
          기존 데이터와도 호환) */}
      {hasCoords && (
        <div ref={mapContainerRef} className="w-full rounded-2xl overflow-hidden mb-6" style={{ height: 360 }} />
      )}

      {/* 테이블 — 운행 코스가 없으면 표 자체를 안 그린다 */}
      {validRoutes.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-body-3 border-t border-bluegrey-3">
            <thead>
              <tr className="bg-bluegrey-1 border-b border-bluegrey-3">
                <th className="py-4 px-5 text-center font-semibold text-grey-9">코스</th>
                <th className="py-4 px-5 text-center font-semibold text-grey-9">위치</th>
                <th className="py-4 px-5 text-center font-semibold text-grey-9">시간</th>
              </tr>
            </thead>
            <tbody>
              {validRoutes.map((route) => (
                route.waypoints?.map((wp, idx) => (
                  <tr key={`${route.name}-${idx}`} className="border-b border-bluegrey-3">
                    {/* 코스명 (첫 행만) */}
                    {idx === 0 && (
                      <td className="py-4 px-5 text-center align-middle font-semibold text-grey-11 bg-bluegrey-1" rowSpan={route.waypoints.length}>
                        {route.name}
                      </td>
                    )}

                    {/* 위치 — 누르면 카카오맵으로 바로 연결 */}
                    <td className="py-4 px-5 text-center">
                      <a
                        href={kakaoMapLink({ label: wp.label, lat: wp.lat, lng: wp.lng })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`hover:underline ${wp.label.includes('출발') || wp.label.includes('도착') ? 'text-grey-7' : 'text-primary font-semibold'}`}
                      >
                        {wp.label}
                      </a>
                    </td>

                    {/* 시간 */}
                    <td className="py-4 px-5 text-center text-grey-7">{wp.time}</td>
                  </tr>
                ))
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState message="등록된 차량운행 안내가 없습니다." />
      )}

      {/* 주의사항 */}
      {church.transportGuide?.notes && church.transportGuide.notes.length > 0 && (
        <div className="mt-8">
          <ul className="space-y-2 text-body-4 text-grey-6">
            {church.transportGuide.notes.map((note, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="shrink-0">•</span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
