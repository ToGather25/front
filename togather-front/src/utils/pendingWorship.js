import { parseSchedule } from "@/utils/worshipScheduleFormat";
import { toDateKey, parseLocalDate } from "@/utils/date";

export const PAST_WEEKS = 3;
export const FUTURE_WEEKS = 1;
// 백엔드 Sermon↔Jubo 자동연결과 같은 ±3일 창을 그대로 쓴다 — "주보 있음" 표시가 실제
// 자동연결 가능성과 어긋나지 않게 하기 위함(SermonAdminService.JUBO_LINK_WINDOW_DAYS).
export const JUBO_NEAR_DAYS = 3;

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function dateKeyOf(d) {
  return toDateKey(d.getFullYear(), d.getMonth(), d.getDate());
}

/** worship_schedule(정기+부서) 항목 중 요일 선택 UI 형식으로 파싱되는 것만 후보 생성에
 * 쓴다 — 자유 입력(예: "부서 별 상이")은 요일을 알 수 없어 등록 예정 계산에서 제외한다. */
function scheduleToWeeklyEntries(schedule) {
  const all = [...(schedule?.regular ?? []), ...(schedule?.departments ?? [])];
  return all
    .map((row) => ({ name: row.name, ...parseSchedule(row.time) }))
    .filter((row) => row.matched && row.name?.trim() && row.days.length > 0);
}

/**
 * 오늘 기준 [-PAST_WEEKS주, +FUTURE_WEEKS주] 구간에서 정기/부서 예배를 요일별로 펼쳐,
 * 이미 등록(Sermon 존재)되었거나 휴회된 건을 제외한 PENDING 행만 돌려준다.
 * @returns {{date:string, worshipType:string, isPast:boolean, hasJubo:boolean}[]}
 */
export function buildPendingRows({ schedule, sermons, juboIssues, skips, today = new Date() }) {
  const weeklyEntries = scheduleToWeeklyEntries(schedule);
  if (weeklyEntries.length === 0) return [];

  const todayKey = dateKeyOf(today);
  const start = addDays(today, -7 * PAST_WEEKS);
  const end = addDays(today, 7 * FUTURE_WEEKS);

  const registered = new Set(sermons.map((s) => `${s.sermonDate}|${s.worshipType}`));
  const skipped = new Set(skips.map((s) => `${s.date}|${s.worshipType}`));
  const juboDates = juboIssues.map((j) => parseLocalDate(j.date)).filter(Boolean);

  function hasNearbyJubo(dateKey) {
    const d = parseLocalDate(dateKey);
    return juboDates.some((jd) => Math.abs(d - jd) <= JUBO_NEAR_DAYS * 86400000);
  }

  const rows = [];
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const key = dateKeyOf(d);
    const weekday = d.getDay();
    for (const entry of weeklyEntries) {
      if (!entry.days.includes(weekday)) continue;
      const pairKey = `${key}|${entry.name}`;
      if (registered.has(pairKey) || skipped.has(pairKey)) continue;
      rows.push({
        date: key,
        worshipType: entry.name,
        isPast: key < todayKey,
        hasJubo: hasNearbyJubo(key),
      });
    }
  }
  return rows;
}
