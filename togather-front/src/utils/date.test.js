import { describe, it, expect } from "vite-plus/test";
import { getCurrentWeekRange } from "./date";

describe("getCurrentWeekRange", () => {
  it("화요일이 오늘이면 그 주 일요일~토요일을 반환한다", () => {
    // 2026-12-29는 화요일.
    expect(getCurrentWeekRange(new Date(2026, 11, 29))).toEqual({
      start: "2026-12-27",
      end: "2027-01-02",
    });
  });

  it("오늘이 일요일이면 그날이 그대로 주의 시작이다", () => {
    // 2026-12-27은 일요일.
    expect(getCurrentWeekRange(new Date(2026, 11, 27))).toEqual({
      start: "2026-12-27",
      end: "2027-01-02",
    });
  });

  it("오늘이 토요일이면 그날이 그대로 주의 끝이다", () => {
    // 2027-01-02는 토요일.
    expect(getCurrentWeekRange(new Date(2027, 0, 2))).toEqual({
      start: "2026-12-27",
      end: "2027-01-02",
    });
  });
});
