import { describe, it, expect } from "vite-plus/test";
import { buildRegularWorshipEvents } from "./eventCalendarUtils";

// 2026년 4월: 1일(수)~30일(목), 주일은 5,12,19,26일.
const YEAR = 2026;
const MONTH = 3; // 0-based → 4월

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
});
