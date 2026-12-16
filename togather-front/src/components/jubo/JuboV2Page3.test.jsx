import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import JuboV2Page3 from "./JuboV2Page3";

const DATA = {
  dateLabel: "2026년 1월 4일",
  sections: {
    worshipServices: [
      { label: "주일 오전예배", time: "" },
      { label: "수요기도회", time: "" },
    ],
    worshipOrder: {
      수요기도회: [
        { role: "사회", name: "김장로" },
        { role: "대표기도", name: "박권사" },
        { role: "말씀", name: "이치원 목사" },
      ],
    },
  },
};

describe("JuboV2Page3 — 주일 오전예배 외 다른 예배 요약", () => {
  it("사회/대표기도/설교를 섹션 제목 옆에 요약으로 보여준다", () => {
    renderWithChurch(<JuboV2Page3 data={DATA} />);
    expect(
      screen.getByText("사회: 김장로 · 대표기도: 박권사 · 설교: 이치원 목사"),
    ).toBeInTheDocument();
  });
});
