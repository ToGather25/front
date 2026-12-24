import { getDaysInMonth, getFirstDayOfMonth, toDateKey } from "@/utils/date";

/** 이전/당월/다음달을 합쳐 그 달에 실제로 필요한 만큼만(5주=35칸 또는 6주=42칸)
 * 그리드 셀 배열을 만든다 — 달마다 주 수가 다르니 캘린더 높이도 그에 맞게 달라진다. */
export function buildCalendarCells(year, month) {
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const daysInPrevMonth = getDaysInMonth(year, month - 1);
  const totalCells = firstDay + daysInMonth > 35 ? 42 : 35;

  const cells = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push({
      key: `prev-${i}`,
      day: daysInPrevMonth - firstDay + 1 + i,
      inMonth: false,
      dateStr: null,
    });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ key: `cur-${day}`, day, inMonth: true, dateStr: toDateKey(year, month, day) });
  }
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({ key: `next-${nextDay}`, day: nextDay, inMonth: false, dateStr: null });
    nextDay++;
  }
  return cells;
}

// MainManage.jsx의 ScheduleRow(요일 체크박스 + 시간 선택)가 만드는 time 문자열 형식과
// 맞춘다 — DAY_FULL[0]="주일"만 "요일" 접미사가 없다("주일 오전 9시" vs "화요일 오후 2시").
const DAY_SHORT = ["주일", "월", "화", "수", "목", "금", "토"];
const DAY_FULL = ["주일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

/** time 문자열에서 요일(0=주일~6=토)을 읽어낸다. 과거엔 "주일"/"수요일"/"금요일"
 * 접두사와 이름("새벽")만 보고 딱 4개 정기 예배만 캘린더에 반영했는데, 그래서 관리자가
 * 새로 추가한 예배나 요일을 바꾼 예배는 캘린더에서 빠지거나 그대로 남는 문제가 있었다.
 * 요일 표기가 전혀 없는 자유 입력(예: 새벽기도회 기본값 "오전 5시 30분")만 예외로
 * 월~토(주일 제외)로 간주한다(기존 기본 동작 유지). */
function parseWorshipDays({ time, name }) {
  if (!time) return [];
  // "매일"/"매주 월·화"처럼 요일만 있고 시간이 비어 있는 경우(관리자가 요일만 고르고
  // 시간을 아직 안 고른 상태로 저장됐거나, 예전 데이터)도 요일만으로 인식한다 —
  // 시간이 없다고 캘린더에서 통째로 빠지면 안 된다.
  if (time === "매일" || time.startsWith("매일 ")) return [0, 1, 2, 3, 4, 5, 6];
  if (time.startsWith("매주 ")) {
    const dayToken = time.slice(3).split(" ")[0];
    return dayToken.split("·").map((d) => DAY_SHORT.indexOf(d)).filter((i) => i !== -1);
  }
  for (let i = 0; i < DAY_FULL.length; i++) {
    if (time === DAY_FULL[i] || time.startsWith(`${DAY_FULL[i]} `)) return [i];
  }
  if (name?.includes("새벽") || time.includes("새벽") || time.includes("오전 5시")) {
    return [1, 2, 3, 4, 5, 6];
  }
  return [];
}

/** time 문자열 맨 앞의 요일 표기를 떼고 시간만 남긴다. 요일 표기만 있고 시간이 없으면
 * 빈 문자열(시간 미정)을 반환한다. 인식되는 요일 표기가 전혀 없으면(자유 입력 등)
 * 원본 문자열을 그대로 둔다. */
function stripDayPrefix(time) {
  if (time === "매일") return "";
  if (time.startsWith("매일 ")) return time.slice(3);
  if (time.startsWith("매주 ")) {
    const rest = time.slice(3);
    const spaceIdx = rest.indexOf(" ");
    return spaceIdx === -1 ? "" : rest.slice(spaceIdx + 1);
  }
  for (const full of DAY_FULL) {
    if (time === full) return "";
    if (time.startsWith(`${full} `)) return time.slice(full.length + 1);
  }
  return time;
}

/** 정기 예배들은 실제 행사(DB)로 등록돼 있지 않지만 캘린더엔 항상 기본으로 잡혀야
 * 하므로, 교회 예배 시간표를 참고해 합성해서 끼워 넣는다. synthetic: true로 표시해
 * 상세보기/신청 같은 실제 행사 전용 액션은 붙이지 않는다.
 * 주일에만 열리는 예배(1부/2부/오후 등)는 보기 좋게 "주일예배" 하나로 합치고, 그 외
 * 요일의 예배(수요/금요/새벽기도회 및 관리자가 새로 추가한 모든 예배)는 각자 이름
 * 그대로 캘린더에 올린다. */
export function buildRegularWorshipEvents(year, month, worshipSchedule) {
  if (!worshipSchedule?.regular) return [];
  const daysInMonth = getDaysInMonth(year, month);
  const events = [];

  const sundayOnlyServices = [];
  const otherServices = [];
  for (const service of worshipSchedule.regular) {
    const activeDays = parseWorshipDays(service);
    if (activeDays.length === 0) continue;
    if (activeDays.length === 1 && activeDays[0] === 0) sundayOnlyServices.push(service);
    else otherServices.push({ service, activeDays });
  }

  if (sundayOnlyServices.length > 0) {
    const timeLabel = sundayOnlyServices
      .map((s) => stripDayPrefix(s.time))
      .filter(Boolean)
      .join(" · ");
    for (let day = 1; day <= daysInMonth; day++) {
      if (new Date(year, month, day).getDay() !== 0) continue;
      events.push({
        id: `sunday-worship-${toDateKey(year, month, day)}`,
        date: toDateKey(year, month, day),
        department: "예배",
        title: "주일예배",
        startTime: timeLabel,
        location: sundayOnlyServices[0]?.location,
        synthetic: true,
      });
    }
  }

  otherServices.forEach(({ service, activeDays }, idx) => {
    const timeLabel = stripDayPrefix(service.time);
    for (let day = 1; day <= daysInMonth; day++) {
      if (!activeDays.includes(new Date(year, month, day).getDay())) continue;
      events.push({
        id: `regular-${idx}-${toDateKey(year, month, day)}`,
        date: toDateKey(year, month, day),
        department: "예배",
        title: service.name,
        startTime: timeLabel,
        location: service.location,
        synthetic: true,
      });
    }
  });

  return events;
}
