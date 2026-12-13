import { formatTimeKorean } from "@/utils/date";

// ── 요일·시간 선택 → 백엔드로 보내는 기존 time 문자열로 조립 ─────────────
// 백엔드 스키마(name/time/location)는 그대로 둔다 — time 안에 들어갈 문자열을
// 자유 입력 대신 요일 체크박스 + 시간 선택 패널(TimePicker)로 조립해서 만들 뿐이다.
export const DAY_SHORT = ["주일", "월", "화", "수", "목", "금", "토"];
export const DAY_FULL = ["주일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

export function formatDaysKorean(days) {
  if (days.length === 0) return "";
  if (days.length === 7) return "매일";
  if (days.length === 1) return DAY_FULL[days[0]];
  return (
    "매주 " +
    [...days]
      .sort((a, b) => a - b)
      .map((d) => DAY_SHORT[d])
      .join("·")
  );
}

export function composeSchedule(days, hhmm) {
  return [formatDaysKorean(days), formatTimeKorean(hhmm)].filter(Boolean).join(" ");
}

/** formatTimeKorean의 역변환 — "오전 9시"/"오후 2시 30분" → "09:00"/"14:30". 형식이
 * 안 맞으면 null(자유 입력 등 파싱 불가). */
export function parseTimeToHHMM(str) {
  const m = str.trim().match(/^(오전|오후)\s*(\d{1,2})시(?:\s*(\d{1,2})분)?$/);
  if (!m) return null;
  const [, period, hStr, mStr] = m;
  let h = Number(hStr) % 12;
  if (period === "오후") h += 12;
  const mm = mStr ? Number(mStr) : 0;
  if (h > 23 || mm > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** composeSchedule의 역변환 — 기존 저장값을 요일 체크박스+시간 선택 UI의 초기 상태로
 * 되돌린다. 요일 표기만 있고 시간이 없는 값(예: "주일", "매주 월·화")도 "시간
 * 미정"으로 인식한다 — 그래야 그 상태로 다시 열어도 선택된 요일이 그대로 보이고,
 * 다른 요일을 추가로 고를 때 기존 요일/시간이 사라지지 않는다. 전혀 인식 안 되는
 * 자유 입력 형식이면 matched:false를 돌려줘 "직접 입력" 모드로 보여준다.
 *
 * @returns {{matched:boolean, days?:number[], hhmm?:string}}
 */
export function parseSchedule(time) {
  if (!time) return { matched: true, days: [], hhmm: "" };
  if (time === "매일") return { matched: true, days: [0, 1, 2, 3, 4, 5, 6], hhmm: "" };
  if (time.startsWith("매일 ")) {
    const hhmm = parseTimeToHHMM(time.slice(3));
    return hhmm === null
      ? { matched: false }
      : { matched: true, days: [0, 1, 2, 3, 4, 5, 6], hhmm };
  }
  if (time.startsWith("매주 ")) {
    const rest = time.slice(3);
    const spaceIdx = rest.indexOf(" ");
    const dayPart = spaceIdx === -1 ? rest : rest.slice(0, spaceIdx);
    const timePart = spaceIdx === -1 ? "" : rest.slice(spaceIdx + 1);
    const days = dayPart.split("·").map((d) => DAY_SHORT.indexOf(d));
    if (days.length === 0 || days.some((d) => d === -1)) return { matched: false };
    if (timePart === "") return { matched: true, days, hhmm: "" };
    const hhmm = parseTimeToHHMM(timePart);
    return hhmm === null ? { matched: false } : { matched: true, days, hhmm };
  }
  for (let i = 0; i < DAY_FULL.length; i++) {
    const full = DAY_FULL[i];
    if (time === full) return { matched: true, days: [i], hhmm: "" };
    if (time.startsWith(`${full} `)) {
      const hhmm = parseTimeToHHMM(time.slice(full.length + 1));
      return hhmm === null ? { matched: false } : { matched: true, days: [i], hhmm };
    }
  }
  return { matched: false };
}
