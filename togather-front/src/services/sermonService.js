import api from "./api";

/**
 * 설교 등록 모달에서 유튜브 영상을 검색해 고른다 — search.list(비쌈) 대신 캐시된 채널 업로드
 * 목록을 제목/설명 키워드·날짜 범위로 로컬 필터링한 결과를 돌려준다(백엔드 처리).
 * 설교자/성경구절은 YouTube에 구조적 필드가 없어, 영상 제목·설명에 그 텍스트가 실제로
 * 있을 때만 keyword로 찾힌다.
 * @param {string} churchId
 * @param {{ keyword?:string, dateFrom?:string, dateTo?:string }} params - 날짜는 "YYYY-MM-DD"
 * @returns {Promise<{videoId:string, title:string, date:string|null, thumbnailUrl:string|null, description:string|null}[]>}
 */
export async function searchYoutubeUploads(churchId, { keyword, dateFrom, dateTo } = {}) {
  const res = await api.get(`/church/admin/sermons/youtube-search`, {
    params: {
      keyword: keyword || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    },
  });
  return res.data.data;
}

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
  if(payload.preacherMemberId) fields.preacherMemberId=payload.preacherMemberId;
  const res = await api.patch(`/church/admin/sermons/${publicId}`, fields);
  if(Object.prototype.hasOwnProperty.call(payload,"preacherMemberId") && !payload.preacherMemberId) {
    await api.put(`/church/admin/sermons/${publicId}/preacher`,{memberId:null});
  }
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

/**
 * 유튜브 채널 라이브 여부 — 백엔드가 서버에서 YouTube Data API를 직접 호출해(API 키는
 * 서버 env에만 있음, Redis 캐시) 반환한다(ChurchBroadcastController.java 주석:
 * "프론트는 유튜브를 직접 부르지 않는다"). 관리자가 수동으로 설정하는 실시간 예배
 * 화면(getLiveScreen, BEFORE/LIVE/ENDED 상태 머신)과는 별개의, 더 단순한 "채널 자체가
 * 지금 라이브인가"만 보는 기능 — 홈 화면처럼 그 정도만 필요한 곳에 쓴다.
 * @param {string} churchId
 * @returns {Promise<{live:boolean, videoId:string|null, title:string|null, fallbackUrl:string|null}>}
 */
// oxlint-disable-next-line no-unused-vars
export async function getBroadcastLive(churchId) {
  const res = await api.get(`/church/broadcast/live`);
  return res.data.data;
}

/**
 * 유튜브 채널의 최근 업로드 영상 — 역시 백엔드가 서버에서 조회해 반환한다(위 설명 참고).
 * @param {string} churchId
 * @param {number} [limit]
 * @returns {Promise<{videoId:string, title:string, date:string, thumbnailUrl:string, description:string}[]>}
 */
// oxlint-disable-next-line no-unused-vars
export async function getBroadcastRecentSermons(churchId, limit = 12) {
  const res = await api.get(`/church/broadcast/sermons`, { params: { limit } });
  return res.data.data;
}

/**
 * 실시간 예배 화면 조회. 관리자가 수동으로 넘기는 BEFORE/LIVE/ENDED 상태 위에, 백엔드가
 * 서버에서 조회한 실제 유튜브 라이브 여부(getBroadcastLive)를 덧씌운다 — 관리자가 방송
 * 시작을 깜빡해도 채널이 실제로 라이브면 화면은 LIVE로 보여준다(그레이스풀: 조회 실패 시
 * 수동 상태를 그대로 둔다).
 * @param {string} churchId
 * @returns {Promise<{state:string, youtubeLiveUrl:string|null, sermon:object|null,
 *   bulletinAvailable:boolean, recentSermons:object[]}>}
 */
export async function getLiveScreen(churchId) {
  const screen = (await api.get(`/church/sermons/live`)).data.data;
  if (screen.state === "LIVE") return screen;

  try {
    const live = await getBroadcastLive(churchId);
    if (!live?.live || !live.videoId) return screen;
    return {
      ...screen,
      state: "LIVE",
      youtubeLiveUrl: `https://www.youtube.com/watch?v=${live.videoId}`,
      sermon: { ...screen.sermon, title: live.title },
    };
  } catch {
    return screen;
  }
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
 * 관리자 "예배 목록" 탭 전용 검색 — 공개 검색(searchSermons)과 달리 기간(dateFrom/dateTo)
 * 필터와 주보 연결 정보(juboId/juboLinkManual)를 함께 내려준다.
 * @param {string} churchId
 * @param {{ keyword?:string, worshipType?:string, dateFrom?:string, dateTo?:string, page?:number, size?:number }} params - page는 1-based
 * @returns {Promise<{ sermons:object[], pageInfo:object }>}
 */
export async function searchSermonsAdmin(
  churchId,
  { keyword, worshipType, dateFrom, dateTo, page = 1, size = 12 } = {},
) {
  const res = await api.get(`/church/admin/sermons`, {
    params: {
      keyword: keyword || undefined,
      worshipType: worshipType || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page: page - 1,
      size,
    },
  });
  return { sermons: res.data.data.content, pageInfo: res.data.data.pageInfo };
}

/**
 * 설교-주보 수동 연결/해제. juboId가 null이면 해제 — 이후 자동 연결 로직이 덮어쓰지 않는다.
 * @param {string} churchId
 * @param {string} publicId
 * @param {number|null} juboId
 */
export async function linkSermonJubo(churchId, publicId, juboId) {
  const res = await api.put(`/church/admin/sermons/${publicId}/jubo-link`, { juboId });
  return res.data.data;
}

/**
 * "주보 선택" 팝업 — 발행된 주보 중 예배 종류 라벨이 일치하는 것만 날짜 근접순으로.
 * @param {string} churchId
 * @param {{ worshipType:string, nearDate:string }} params
 * @returns {Promise<{id:number, issueNo:string, juboDate:string, matchedLabel:string}[]>}
 */
export async function getJuboCandidates(churchId, { worshipType, nearDate }) {
  const res = await api.get(`/church/admin/jubo-candidates`, {
    params: { worshipType, nearDate },
  });
  return res.data.data;
}
