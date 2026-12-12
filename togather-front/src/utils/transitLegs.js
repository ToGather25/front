/**
 * 대중교통 노선의 구간 배열을 돌려준다. 새 포맷(route.legs — 교회마다 자유로운 구간
 * 수)이 있으면 그대로 쓰고, 없으면 예전 고정 3칸(subway/bus/dropoff) 데이터에서
 * 구성한다 — 관리자가 DirectionEditor에서 아직 한 번도 재저장하지 않은 기존 교회
 * 데이터도 공개 화면(Direction.jsx/MobileChurch.jsx)에서 빈 채로 보이지 않게 한다.
 */
export function toTransitLegs(route) {
  if (route.legs) return route.legs;
  return [
    { label: route.subway, lat: route.subwayLat ?? null, lng: route.subwayLng ?? null },
    { label: route.bus, lat: null, lng: null },
    { label: route.dropoff, lat: route.lat ?? null, lng: route.lng ?? null },
  ].filter((leg) => leg.label);
}
