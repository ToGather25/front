import { describe, it, expect } from "vite-plus/test";
import { buildRegularWorshipEvents, buildCalendarCells } from "./eventCalendarUtils";

// 2026년 4월: 1일(수)~30일(목), 주일은 5,12,19,26일.
const YEAR = 2026;
const MONTH = 3; // 0-based → 4월

describe("buildCalendarCells", () => {
  it("5주로 꽉 채워지는 달은 35칸(5행)만 만든다", () => {
    // 2026년 4월: 1일이 수요일(firstDay=3), 30일 — 3+30=33 ≤ 35.
    expect(buildCalendarCells(2026, 3)).toHaveLength(35);
  });

  it("6주가 필요한 달은 42칸(6행)을 만든다", () => {
    // 2026년 5월: 1일이 금요일(firstDay=5), 31일 — 5+31=36 > 35.
    expect(buildCalendarCells(2026, 4)).toHaveLength(42);
  });
});

describe("buildRegularWorshipEvents", () => {
  it("기본 예배 시간표(주일 1~3부, 수요, 금요, 새벽)를 모두 캘린더 이벤트로 만든다", () => {
    const worshipSchedule = {
      regular: [
        { name: "1부 예배", time: "주일 오전 9시", location: "본당" },
        { name: "2부 예배", time: "주일 오전 11시", location: "본당" },
        { name: "오후 예배", time: "주일 오후 2시", location: "본당" },
        { name: "수요 예배", time: "수요일 오전 10시", location: "본당" },
        { name: "금요기도회", time: "금요일 오후 8시", location: "본당" },
        { name: "새벽기도회", time: "오전 5시 30분", location: "본당" },
      ],
    };

    const events = buildRegularWorshipEvents(YEAR, MONTH, worshipSchedule);

    const sunday = events.filter((e) => e.date === "2026-04-05");
    expect(sunday).toHaveLength(1);
    expect(sunday[0].title).toBe("주일예배");
    expect(sunday[0].startTime).toBe("오전 9시 · 오전 11시 · 오후 2시");

    const wednesday = events.find((e) => e.date === "2026-04-01");
    expect(wednesday?.title).toBe("수요 예배");
    expect(wednesday?.startTime).toBe("오전 10시");

    const friday = events.find((e) => e.date === "2026-04-03");
    expect(friday?.title).toBe("금요기도회");

    // 새벽기도회는 월~토(주일 제외) 매일
    const mondayDawn = events.find((e) => e.date === "2026-04-06" && e.title === "새벽기도회");
    expect(mondayDawn).toBeTruthy();
    const sundayDawn = events.find((e) => e.date === "2026-04-05" && e.title === "새벽기도회");
    expect(sundayDawn).toBeUndefined();
  });

  it("관리자가 새로 추가한(요일 체크박스로 만든) 예배도 캘린더에 반영된다", () => {
    const worshipSchedule = {
      regular: [{ name: "청년부 예배", time: "화요일 오후 8시", location: "청년부실" }],
    };

    const events = buildRegularWorshipEvents(YEAR, MONTH, worshipSchedule);
    const tuesday = events.find((e) => e.date === "2026-04-07");
    expect(tuesday?.title).toBe("청년부 예배");
    expect(tuesday?.startTime).toBe("오후 8시");
    expect(events.every((e) => e.date !== "2026-04-05" || e.title !== "청년부 예배")).toBe(true);
  });

  it("복수 요일(매주 월·수)로 설정한 예배는 해당 요일마다 등록된다", () => {
    const worshipSchedule = {
      regular: [{ name: "성경 공부", time: "매주 월·수 오후 7시", location: "교육관" }],
    };

    const events = buildRegularWorshipEvents(YEAR, MONTH, worshipSchedule);
    expect(events.find((e) => e.date === "2026-04-06")?.title).toBe("성경 공부");
    expect(events.find((e) => e.date === "2026-04-01")?.title).toBe("성경 공부");
    expect(events.find((e) => e.date === "2026-04-07")).toBeUndefined();
  });

  // 회귀 테스트: 관리자 화면(MainManage.jsx ScheduleRow)이 요일만 고르고 시간을 아직
  // 선택하지 않은 채 저장하면 time이 "주일"/"수요일"처럼 요일명만 남는다(실제 운영
  // DB에서 발견된 패턴). 이런 "시간 미정" 데이터도 요일만으로 인식해 캘린더에서
  // 통째로 빠지지 않게 한다.
  it("시간 없이 요일명만 있는 예배(예: '주일', '수요일')도 캘린더에 반영된다", () => {
    const worshipSchedule = {
      regular: [
        { name: "1부 예배", time: "주일", location: "본당" },
        { name: "2부 예배", time: "주일", location: "본당" },
        { name: "수요 예배", time: "수요일", location: "본당" },
      ],
    };

    const events = buildRegularWorshipEvents(YEAR, MONTH, worshipSchedule);

    const sunday = events.filter((e) => e.date === "2026-04-05");
    expect(sunday).toHaveLength(1);
    expect(sunday[0].title).toBe("주일예배");
    expect(sunday[0].startTime).toBe(""); // 시간 미정 — 요일명이 그대로 노출되면 안 된다

    const wednesday = events.find((e) => e.date === "2026-04-01");
    expect(wednesday?.title).toBe("수요 예배");
    expect(wednesday?.startTime).toBe("");
  });

  it("시간 없이 복수 요일만 있는 예배(매주 월·화·수·목·금·토)도 캘린더에 반영된다", () => {
    const worshipSchedule = {
      regular: [{ name: "새벽기도회", time: "매주 월·화·수·목·금·토", location: "본당" }],
    };

    const events = buildRegularWorshipEvents(YEAR, MONTH, worshipSchedule);
    const monday = events.find((e) => e.date === "2026-04-06");
    expect(monday?.title).toBe("새벽기도회");
    expect(monday?.startTime).toBe("");
    expect(events.find((e) => e.date === "2026-04-05")).toBeUndefined(); // 주일 제외
  });
});
