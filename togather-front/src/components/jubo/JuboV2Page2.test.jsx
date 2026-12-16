import { describe, it, expect } from "vite-plus/test";
import { screen, within } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import JuboV2Page2 from "./JuboV2Page2";

const CHURCH = {
  worshipSchedule: {
    regular: [
      { name: "1부 예배", time: "주일 오전 9시" },
      { name: "2부 예배", time: "주일 오전 11시" },
    ],
  },
};

const DATA = {
  dateLabel: "2026년 1월 4일",
  sections: {
    worshipServices: [{ label: "주일 오전예배", time: "" }],
    worshipOrder: {
      "주일 오전예배": [
        { role: "사회", name: "김장로" },
        { role: "대표기도", name: "박권사" },
        { role: "설교", name: "이치원 목사", sermonTitle: "감사하는 자가 되라" },
      ],
    },
  },
};

// "대표기도" 역할 이름 불일치(코드가 "기도"로 찾다가 실제 역할명 "대표기도"와 어긋나
// 늘 "-"만 나오던 버그)의 회귀 테스트.
describe("JuboV2Page2 — 1부/2부 요약 표", () => {
  it("사회/대표기도/설교 요약 표에 실제 값이 채워진다(부별 구분 없으면 모든 부에 동일하게)", () => {
    renderWithChurch(<JuboV2Page2 data={DATA} />, { church: CHURCH });
    const table = screen.getByRole("columnheader", { name: "설교" }).closest("table");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3); // header + 1부 + 2부
    expect(within(rows[1]).getByText("김장로")).toBeInTheDocument();
    expect(within(rows[1]).getByText("박권사")).toBeInTheDocument();
    expect(within(rows[1]).getByText("이치원 목사")).toBeInTheDocument();
    expect(within(rows[2]).getByText("김장로")).toBeInTheDocument();
  });

  it("상세 순서 목록(JuboOrderList)에는 사회가 안 보이고, 설교는 제목이 보인다", () => {
    const { container } = renderWithChurch(<JuboV2Page2 data={DATA} />, { church: CHURCH });
    // 요약 표에는 "사회 김장로"가 있어야 하지만, 그 아래 상세 순서 목록에는 "사회" 행
    // 자체가 없어야 한다 — 역할 칸(w-20)만 좁혀서 확인한다.
    const roleLabels = [...container.querySelectorAll(".w-20.shrink-0")].map(
      (el) => el.textContent,
    );
    expect(roleLabels).not.toContain("사회");
    expect(roleLabels).toContain("설교");
    expect(screen.getByText("감사하는 자가 되라")).toBeInTheDocument();
  });
});
