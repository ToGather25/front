/**
 * 통합 검색 — 공지사항(전체 게시판)/설교·방송/교회행사를 병렬로 조회해 하나의 목록으로 합친다.
 * 각 도메인은 이미 자체 keyword 검색 API를 갖고 있어(공지/설교: 백엔드, 행사: 2026-12-10 추가),
 * 여기서는 호출만 모아서 통합 검색 결과 모양으로 맞춘다.
 */

import { getNotices } from "./noticeService";
import { searchSermons } from "./sermonService";
import { searchEvents } from "./eventsService";

const NOTICE_BOARD_TYPES = ["ANNOUNCEMENT", "NURTURE", "MISSION_NEWS"];

/** @typedef {{type:"notice"|"sermon"|"event", title:string, snippet:string|null, date:string|null, to:string}} SearchResult */

/**
 * @param {string} churchId
 * @param {string} query
 * @param {number} [limitPerType]
 * @returns {Promise<SearchResult[]>}
 */
export async function searchAll(churchId, query, limitPerType = 5) {
  const keyword = query.trim();
  if (!keyword) return [];

  const [noticeLists, sermonResult, events] = await Promise.all([
    Promise.all(
      NOTICE_BOARD_TYPES.map((boardType) =>
        getNotices(churchId, { boardType, keyword, limit: limitPerType }).catch(() => ({ data: [] })),
      ),
    ),
    searchSermons(churchId, { keyword, size: limitPerType }).catch(() => ({ sermons: [] })),
    searchEvents(churchId, { q: keyword }).catch(() => []),
  ]);

  const notices = noticeLists.flatMap(({ data }) =>
    data.map((n) => ({
      type: "notice",
      title: n.title,
      snippet: n.body,
      date: n.date,
      to: "/공지사항",
    })),
  );

  const sermons = sermonResult.sermons.slice(0, limitPerType).map((s) => ({
    type: "sermon",
    title: s.title,
    snippet: [s.scripture, s.preacher].filter(Boolean).join(" · ") || null,
    date: s.sermonDate,
    to: `/말씀/설교/${s.videoId}`,
  }));

  const eventResults = events.slice(0, limitPerType).map((e) => ({
    type: "event",
    title: e.title,
    snippet: e.location ?? e.description ?? null,
    date: e.date,
    to: `/교회행사/${e.id}`,
  }));

  return [...sermons, ...eventResults, ...notices];
}
