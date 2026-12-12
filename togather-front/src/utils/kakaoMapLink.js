/**
 * 카카오맵 외부 링크(새 탭으로 열리는 지도 웹/앱) 생성 — "주소를 누르면 카카오맵으로
 * 바로 연결" 패턴에 공통으로 쓴다. 좌표가 있으면 정확한 지점으로, 없으면(과거 데이터 등
 * 좌표 없이 텍스트만 있던 주소) 키워드 검색으로 대체한다.
 */

/** 좌표(lat,lng)로 정확한 지점을 여는 링크. */
export function kakaoMapLinkByCoords(label, lat, lng) {
  return `https://map.kakao.com/link/map/${encodeURIComponent(label || "")},${lat},${lng}`;
}

/** 좌표가 없을 때 키워드로 검색하는 링크. */
export function kakaoMapLinkByKeyword(query) {
  return `https://map.kakao.com/link/search/${encodeURIComponent(query)}`;
}

/** 좌표가 있으면 좌표로, 없으면 키워드 검색으로 — 호출부가 매번 분기하지 않도록. */
export function kakaoMapLink({ label, lat, lng }) {
  if (lat != null && lng != null) return kakaoMapLinkByCoords(label, lat, lng);
  return kakaoMapLinkByKeyword(label || "");
}
