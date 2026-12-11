import api from "./api";

/**
 * @typedef {{book:string, chapter:number, verse:number}} BiblePosition
 * @typedef {{completed:BiblePosition[], lastPosition:BiblePosition|null}} BibleProgress
 * @typedef {{id:string, mode:"READ"|"WRITE", book:string, chapter:number, verseFrom:number,
 *   verseTo:number|null, text:string}} SavedVerse
 * @typedef {{books:string[], totalVerses:number, achievedVerses:number}} BibleGoal
 * @typedef {{completedVerses:number, monthCompletedVerses:number, activeDays:number,
 *   completionCount:number, bookProgress:Object<string,number>}} BibleStatistics
 * @typedef {{totalPct:number, monthGoalPct:number, goal:BibleGoal|null,
 *   activeDates:number[], statistics:BibleStatistics}} BibleStatus
 * @typedef {{rank:number, name:string, count:number, trend:number}} BibleRank
 * @typedef {{neighbors:BibleRank[], monthly:BibleRank[], total:BibleRank[]}} BibleRanking
 */

/**
 * 개인 성경 진도 조회 — mode READ는 장 단위(완료 기록의 verse는 항상 0), WRITE는 절 단위.
 * @param {"READ"|"WRITE"} mode
 * @returns {Promise<BibleProgress>}
 */
export async function getBibleProgress(mode) {
  const res = await api.get(`/my/bible/${mode}`);
  return res.data.data;
}

/**
 * 장(READ)/절(WRITE) 완료 또는 완료 취소를 저장한다.
 * @param {"READ"|"WRITE"} mode
 * @param {{book:string, chapter:number, verse?:number, completed:boolean}} payload
 */
export async function updateBibleProgress(mode, { book, chapter, verse = 0, completed }) {
  await api.put(`/my/bible/${mode}/progress`, { book, chapter, verse, completed });
}

/**
 * 마지막으로 읽던/쓰던 위치를 저장한다 — 다음 접속 시 이어서 보여주는 데 쓴다.
 * @param {"READ"|"WRITE"} mode
 * @param {{book:string, chapter:number, verse?:number}} payload
 */
export async function updateBiblePosition(mode, { book, chapter, verse = 0 }) {
  await api.put(`/my/bible/${mode}/position`, { book, chapter, verse });
}

/**
 * 내 저장 구절 목록 — 읽기/쓰기 각각 하트 버튼이 따로 있어 모드별로 분리해 관리한다.
 * @param {"READ"|"WRITE"} mode
 * @returns {Promise<SavedVerse[]>}
 */
export async function getSavedVerses(mode) {
  const res = await api.get(`/bible/saved-verses`, { params: { mode } });
  return res.data.data;
}

/**
 * 구절 저장 — book은 전체 이름("로마서")·약어("롬") 둘 다 받는다.
 * @param {{mode:"READ"|"WRITE", book:string, chapter:number, verseFrom:number, verseTo?:number|null, text:string}} payload
 * @returns {Promise<SavedVerse>}
 */
export async function saveVerse(payload) {
  const res = await api.post(`/bible/saved-verses`, payload);
  return res.data.data;
}

/**
 * 구절 저장 취소
 * @param {string} id
 */
export async function deleteSavedVerse(id) {
  await api.delete(`/bible/saved-verses/${id}`);
}

/**
 * 읽기/쓰기 현황(전체 진행률·이번달 목표 진행률·활동일)
 * @param {"READ"|"WRITE"} mode
 * @returns {Promise<BibleStatus>}
 */
export async function getBibleStatus(mode) {
  const res = await api.get(`/bible/${mode}/status`);
  return res.data.data;
}

/**
 * 이번 달 목표 설정(읽을/쓸 책 목록) — 응답은 설정 반영 후의 현황(BibleStatus).
 * @param {"READ"|"WRITE"} mode
 * @param {string[]} books
 * @returns {Promise<BibleStatus>}
 */
export async function setBibleGoal(mode, books) {
  const res = await api.post(`/bible/${mode}/goal`, { books });
  return res.data.data;
}

/**
 * 랭킹(내 주변/이번달/전체) 조회
 * @param {"READ"|"WRITE"} mode
 * @returns {Promise<BibleRanking>}
 */
export async function getBibleRanking(mode) {
  const res = await api.get(`/bible/${mode}/ranking`);
  return res.data.data;
}
