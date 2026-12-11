import api from "./api";

/**
 * 통합 검색 — 백엔드가 교회 공개 콘텐츠(교회정보/소개/예배시간/공지·양육·선교 게시판/행사/
 * 갤러리/설교/주보/최근 YouTube 50개)를 한 번에 검색해 돌려준다.
 * 로그인 불필요, 교회는 접속 도메인으로 식별된다.
 *
 * 주의: `/api/churches/{id}/search?keyword=...&limit=5`(공지/설교/행사만 모아주는
 * 구 계약)와는 별개 API다 — 혼용하지 않는다.
 *
 * @typedef {"CHURCH"|"INTRO"|"WORSHIP"|"NOTICE"|"EVENT"|"GALLERY"|"SERMON"|"YOUTUBE"|"JUBO"} SearchType
 * @typedef {{id:string, type:SearchType, title:string, snippet:string|null, url:string}} SearchItem
 * @typedef {{content:SearchItem[], pageInfo:{page:number, size:number, totalElements:number,
 *   totalPages:number, hasNext:boolean, hasPrevious:boolean}}} SearchPage
 *
 * @param {string} query - 공백만 불가, 최대 100자
 * @param {{type?:SearchType, page?:number, size?:number}} [options] - page는 0부터, size 1~50(기본 20)
 * @returns {Promise<SearchPage>}
 */
export async function searchSite(query, { type, page = 0, size = 20 } = {}) {
  const res = await api.get("/church/search", {
    params: { q: query.trim(), type, page, size },
  });
  return res.data.data;
}

export const SEARCH_TYPE_LABELS = {
  CHURCH: "교회 정보",
  INTRO: "교회 소개",
  WORSHIP: "예배 시간",
  NOTICE: "공지사항",
  EVENT: "교회행사",
  GALLERY: "갤러리",
  SERMON: "설교",
  YOUTUBE: "YouTube",
  JUBO: "주보",
};
