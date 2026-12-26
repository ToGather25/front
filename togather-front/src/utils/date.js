/**
 * 날짜 관련 순수 함수 모음.
 * 항상 "YYYY-MM-DD" 로컬 문자열만 다루고, `new Date(dateStr)`(UTC 파싱) 대신
 * `parseLocalDate`로만 Date 객체를 만든다.
 */

/** "YYYY-MM-DD" → 로컬 00:00 Date. 형식이 틀리면 null */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return null;
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [, y, mo, d] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d));
}

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** (2026, 3, 6) → "2026-04-06" (monthIdx는 0-based) */
export function toDateKey(year, monthIdx, day) {
  return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getDaysInMonth(year, monthIdx) {
  return new Date(year, monthIdx + 1, 0).getDate();
}

export function getFirstDayOfMonth(year, monthIdx) {
  return new Date(year, monthIdx, 1).getDay();
}

const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

/** "2026-04-06" → "2026년 4월 6일" */
export function formatKoreanDate(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return "";
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** "2026-04-06" → "2026.04.06" */
export function formatDotDate(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

/** "2026-04-06" → "04/06" */
export function formatMonthDay(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return "";
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
}

/** ("14:00","16:00") → "14:00 ~ 16:00" / start만 있으면 "14:00" / 둘다 없으면 "" */
export function formatTimeRange(startTime, endTime) {
  if (startTime && endTime) return `${startTime} ~ ${endTime}`;
  if (startTime) return startTime;
  return "";
}

/** "HH:MM"(24시간) → "오전 6시 20분" 같은 한국어 표기. */
export function formatTimeKorean(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const period = h < 12 ? "오전" : "오후";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m > 0 ? `${period} ${hour12}시 ${m}분` : `${period} ${hour12}시`;
}

export function getWeekdayLabel(idx) {
  return WEEKDAY_KO[idx] ?? "";
}

/** "2026-04-06" → "4월 6일 (월)" (연도 생략, 요일 포함) */
export function formatShortDateWithWeekday(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return "";
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${getWeekdayLabel(d.getDay())})`;
}

/** 오늘이 속한 주(일요일~토요일) 범위를 "YYYY-MM-DD" 문자열로 반환한다 — 주보는
 * 보통 주일에 발행돼 그 주 토요일까지 "이번 주 주보"로 본다. */
export function getCurrentWeekRange(now = new Date()) {
  const today = startOfDay(now);
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay());
  const saturday = new Date(sunday);
  saturday.setDate(sunday.getDate() + 6);
  return {
    start: toDateKey(sunday.getFullYear(), sunday.getMonth(), sunday.getDate()),
    end: toDateKey(saturday.getFullYear(), saturday.getMonth(), saturday.getDate()),
  };
}

/** 오늘 기준 D-day 라벨. 지난 날짜면 null */
export function formatDday(dateStr, now = new Date()) {
  const target = parseLocalDate(dateStr);
  if (!target) return null;
  const today = startOfDay(now);
  const diff = Math.round((target - today) / 86400000);
  if (diff < 0) return null;
  return diff === 0 ? "D-day" : `D-${diff}`;
}
