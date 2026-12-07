import api from "./api";

/**
 * 설교 등록 (관리자)
 * @param {string} churchId
 * @param {{ title:string, scripture?:string, preacher?:string, worshipType?:string, youtubeVideoId?:string, sermonDate:string }} payload
 */
export async function createSermon(churchId, payload) {
  const res = await api.post(`/church/admin/sermons`, payload);
  return res.data.data;
}

/**
 * 설교 수정 (관리자)
 * @param {string} churchId
 * @param {string} publicId
 * @param {object} payload
 */
export async function updateSermon(churchId, publicId, payload) {
  const { title, scripture, preacher, worshipType, youtubeVideoId, sermonDate } = payload;
  const fields = { title, scripture, preacher, worshipType, youtubeVideoId, sermonDate };
  const res = await api.patch(`/church/admin/sermons/${publicId}`, fields);
  return res.data.data;
}

/**
 * 설교 삭제 (관리자)
 * @param {string} churchId
 * @param {string} publicId
 */
export async function deleteSermon(churchId, publicId) {
  await api.delete(`/church/admin/sermons/${publicId}`);
}

/**
 * 방송 예약 (관리자) — 백엔드에 조회 API가 없어 이 응답의 id를 호출부가 로컬로 계속 들고 있어야 한다.
 * @param {string} churchId
 * @param {{ sermonId:string, youtubeLiveUrl:string, scheduledStartAt:string }} payload
 * @returns {Promise<{id:number|string, status:"BEFORE"}>}
 */
export async function scheduleBroadcast(churchId, { sermonId, youtubeLiveUrl, scheduledStartAt }) {
  const res = await api.post(`/church/admin/broadcasts`, {
    sermonId,
    youtubeLiveUrl,
    scheduledStartAt,
  });
  return res.data.data;
}

/**
 * 방송 시작
 * @param {string} churchId
 * @param {number|string} broadcastId
 * @returns {Promise<{id:number|string, status:"LIVE"}>}
 */
export async function startBroadcast(churchId, broadcastId) {
  const res = await api.post(`/church/admin/broadcasts/${broadcastId}/start`);
  return res.data.data;
}

/**
 * 방송 종료
 * @param {string} churchId
 * @param {number|string} broadcastId
 * @returns {Promise<{id:number|string, status:"ENDED"}>}
 */
export async function endBroadcast(churchId, broadcastId) {
  const res = await api.post(`/church/admin/broadcasts/${broadcastId}/end`);
  return res.data.data;
}

/**
 * 전체 YouTube URL(watch/live/youtu.be/embed 형식)에서 embed용 videoId만 추출한다.
 * @param {string|null|undefined} url
 * @returns {string|null}
 */
export function extractYoutubeVideoId(url) {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/(?:live|embed)\/)([\w-]{11})/,
    /(?:youtube\.com\/watch\?v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  return null;
}

// YouTube search.list는 유닛당 비용이 100(playlistItems의 100배)이라 호출 몇 번으로 일일
// 쿼터(기본 10,000)가 바닥나 이후 모든 YouTube API 호출이 429로 실패한다. 이 앱은 데스크톱/
// 모바일 버전이 같은 페이지에 동시에 마운트되는 구조라(CSS로만 숨김) 홈 화면 진입 한 번에
// MessageSection·MobileHome이 각자 이 함수를 불러 중복 호출되고, WordBroadcast는 1분마다
// 폴링까지 한다 — 채널별로 짧게 캐시해 같은 창에서 겹치는 호출은 네트워크 요청 하나를 같이 쓰게 한다.
const liveDetectionCache = new Map(); // channelId -> { promise, expiresAt }
const LIVE_DETECTION_TTL_MS = 60_000;

/** 테스트 전용 — 모듈 스코프 캐시가 테스트 케이스 사이에 남아있지 않도록 비운다. */
export function __resetLiveDetectionCacheForTests() {
  liveDetectionCache.clear();
}

function detectLiveVideo(channelId, apiKey) {
  const cached = liveDetectionCache.get(channelId);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;

  const promise = (async () => {
    try {
      const url = new URL("https://www.googleapis.com/youtube/v3/search");
      url.searchParams.set("part", "snippet");
      url.searchParams.set("channelId", channelId);
      url.searchParams.set("eventType", "live");
      url.searchParams.set("type", "video");
      url.searchParams.set("key", apiKey);
      const res = await fetch(url);
      if (!res.ok) return null;
      const { items = [] } = await res.json();
      const videoId = items[0]?.id?.videoId;
      if (!videoId) return null;
      return { videoId, title: items[0]?.snippet?.title };
    } catch {
      return null;
    }
  })();

  liveDetectionCache.set(channelId, { promise, expiresAt: Date.now() + LIVE_DETECTION_TTL_MS });
  return promise;
}

/**
 * 실시간 예배 화면 조회
 * @param {string} churchId
 * @param {string} [channelId] - UC로 시작하는 유튜브 채널 ID(church.social.youtubeChannelId).
 *   자동 라이브 감지에 쓰이며, 없으면 수동(관리자 설정) 상태만 반환한다.
 * @returns {Promise<{state:string, youtubeLiveUrl:string|null, sermon:object|null,
 *   bulletinAvailable:boolean, recentSermons:object[]}>}
 */
// oxlint-disable-next-line no-unused-vars
export async function getLiveScreen(churchId, channelId) {
  const screen = (await api.get(`/church/sermons/live`)).data.data;

  // 자동 라이브 감지 — getRecentSermons와 같은 이유로 백엔드(YOUTUBE_API_KEY 미설정 시 항상
  // false) 대신 프론트에서 YouTube Data API v3를 직접 호출한다. 감지 실패 시 수동(관리자 설정)
  // 화면을 그대로 사용(그레이스풀).
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (!apiKey || !channelId) return screen;

  const live = await detectLiveVideo(channelId, apiKey);
  if (!live) return screen;
  return {
    ...screen,
    state: "LIVE",
    youtubeLiveUrl: `https://www.youtube.com/watch?v=${live.videoId}`,
    sermon: { ...screen.sermon, title: live.title },
  };
}

/**
 * 설교 검색/목록 조회(관리자 DB 기준 — `WorshipManage.jsx` 설교 관리 전용).
 * @param {string} churchId
 * @param {{ keyword?:string, worshipType?:string, page?:number, size?:number }} params - page는 1-based(프론트 관례)
 * @returns {Promise<{ sermons:object[], pageInfo:object }>}
 */
export async function searchSermons(churchId, { keyword, worshipType, page = 1, size = 12 } = {}) {
  const res = await api.get(`/church/sermons`, {
    params: {
      keyword: keyword || undefined,
      worshipType: worshipType || undefined,
      page: page - 1,
      size,
    },
  });
  return { sermons: res.data.data.content, pageInfo: res.data.data.pageInfo };
}

/**
 * 설교 상세 조회(관리자 DB 기준).
 * @param {string} churchId
 * @param {string} publicId
 * @returns {Promise<object|null>}
 */
export async function getSermonDetail(churchId, publicId) {
  const res = await api.get(`/church/sermons/${publicId}`);
  return res.data.data;
}

/**
 * 최근 설교(유튜브 채널 업로드) 목록 조회 — 백엔드 경유 대신 프론트에서 YouTube Data API v3를
 * 직접 호출한다(VITE_YOUTUBE_API_KEY). 로컬/운영 백엔드에 YOUTUBE_API_KEY가 없어도 동작하도록
 * 하기 위한 선택이며, 키가 클라이언트 번들에 노출되는 트레이드오프를 감수한 것 — 신규 기능에는
 * 이 패턴을 그대로 따르지 말고 가능하면 백엔드 경유를 우선할 것.
 * 채널 전체를 페이지로 훑는 기능은 없고 "최근 N개"만 지원(YouTube playlistItems 한 번 호출 상한).
 * @param {string} channelId - UC로 시작하는 유튜브 채널 ID(church.social.youtubeChannelId)
 * @param {{ limit?:number }} params
 * @returns {Promise<{videoId:string, title:string, date:string, thumbnailUrl:string, description:string}[]>}
 */
export async function getRecentSermons(channelId, { limit = 50 } = {}) {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (!apiKey || !channelId?.startsWith("UC")) return [];

  const uploadsPlaylistId = `UU${channelId.slice(2)}`; // 업로드 재생목록(채널ID의 UC→UU 치환)
  const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("maxResults", String(limit));
  url.searchParams.set("playlistId", uploadsPlaylistId);
  url.searchParams.set("key", apiKey);

  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube API ${res.status}`);
  const { items = [] } = await res.json();

  return items
    .map(({ snippet }) => {
      const videoId = snippet?.resourceId?.videoId;
      if (!videoId) return null;
      return {
        videoId,
        title: snippet.title,
        date: snippet.publishedAt?.slice(0, 10).replaceAll("-", "."),
        thumbnailUrl: snippet.thumbnails?.medium?.url,
        description: snippet.description,
      };
    })
    .filter(Boolean);
}
