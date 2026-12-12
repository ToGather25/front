import { describe, it, expect } from "vite-plus/test";
import { splitWorshipByDay } from "./worshipSchedule";

describe("splitWorshipByDay", () => {
  it("요일 변경으로 순서가 뒤섞여도 '주일'이 들어간 항목만 주일예배로 분류한다", () => {
    const regular = [
      { name: "금요기도회", time: "주일 오후 8시", location: "본당" },
      { name: "1부 예배", time: "주일 오전 9시", location: "본당" },
      { name: "수요 예배", time: "수요일 오전 10시", location: "본당" },
      { name: "새벽기도회", time: "오전 5시 30분", location: "본당" },
    ];

    const { sundayWorship, weekdayWorship } = splitWorshipByDay(regular);

    expect(sundayWorship.map((i) => i.name)).toEqual(["금요기도회", "1부 예배"]);
    expect(weekdayWorship.map((i) => i.name)).toEqual(["수요 예배", "새벽기도회"]);
  });

  it("이름에만 '주일'이 들어간 경우도 주일예배로 분류한다(예: 주일 학교 예배)", () => {
    const regular = [{ name: "주일 학교 예배", time: "* 부서 별 상이", location: "" }];
    const { sundayWorship, weekdayWorship } = splitWorshipByDay(regular);
    expect(sundayWorship).toHaveLength(1);
    expect(weekdayWorship).toHaveLength(0);
  });
});
