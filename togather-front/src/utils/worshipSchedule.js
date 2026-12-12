/**
 * 예배 시간표(regular) 묶음을 "주일 예배" / "평일 예배 및 기도회"로 나눈다.
 * 과거엔 배열 순서(앞 N개=주일, 나머지=평일)로 나눴는데, 관리자가 요일을 바꾸거나
 * 줄을 추가/삭제하면 순서가 바뀌어 분류가 틀어졌다 — 대신 name/time에 "주일"이
 * 들어 있는지로 판단한다(time은 ScheduleRow의 composeSchedule이 만드는 문자열로,
 * 요일 선택에 "주일"이 포함되면 항상 "주일"이라는 글자가 들어간다).
 */
export function splitWorshipByDay(regular) {
  const isSunday = (item) => `${item.name} ${item.time}`.includes("주일");
  return {
    sundayWorship: regular.filter(isSunday),
    weekdayWorship: regular.filter((item) => !isSunday(item)),
  };
}
