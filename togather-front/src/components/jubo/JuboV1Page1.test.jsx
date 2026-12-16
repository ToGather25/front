import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import JuboV1Page1 from "./JuboV1Page1";

const DATA = {
  dateLabel: "2026년 1월 4일",
  sections: {
    worshipServices: [
      { label: "1부", time: "오전 9:00" },
      { label: "2부", time: "오전 11:00" },
    ],
    worshipOrder: {
      "1부": [
        { role: "사회", name: "김장로" },
        { role: "대표기도", name: "박권사" },
        { role: "설교", name: "이치원 목사", sermonTitle: "감사하는 자가 되라" },
      ],
      "2부": [{ role: "사회", name: "최집사" }],
    },
    sermonNote: {},
    volunteer: [],
  },
};

// 모바일 WorshipPane의 상단 요약 박스(사회/대표기도/설교자)와 같은 역할 — 데스크톱
// 4페이지 템플릿(JuboV1Page1)엔 그 자리가 없어서 OrderColumn에 새로 추가했다.
describe("JuboV1Page1 — 예배 순서 요약(사회/대표기도/설교자)", () => {
  it("순서 목록 위에 사회/대표기도/설교자 요약을 보여준다", () => {
    renderWithChurch(<JuboV1Page1 data={DATA} />);
    // 사회는 요약에만(상세 목록에서는 빠지므로) 한 번만 나온다.
    expect(screen.getByText("김장로")).toBeInTheDocument();
    // 대표기도는 요약 + 상세 목록 둘 다에 나온다(대표기도는 실제 순서 절차라 그대로 둔다).
    expect(screen.getAllByText("박권사").length).toBeGreaterThan(0);
    // 설교자 이름은 요약에만 나온다 — 상세 순서 목록에는 설교 제목이 대신 들어간다.
    expect(screen.getByText("이치원 목사")).toBeInTheDocument();
    expect(screen.getByText("감사하는 자가 되라")).toBeInTheDocument();
  });

  it("대표기도가 없는 부는 사회만 보여준다", () => {
    renderWithChurch(<JuboV1Page1 data={DATA} />);
    expect(screen.getByText("최집사")).toBeInTheDocument();
  });

  it("사회/대표기도/설교자가 모두 없으면 요약 줄 자체를 만들지 않는다", () => {
    const data = {
      ...DATA,
      sections: { ...DATA.sections, worshipOrder: { "1부": [], "2부": [] } },
    };
    renderWithChurch(<JuboV1Page1 data={data} />);
    expect(screen.queryByText("사회")).not.toBeInTheDocument();
    expect(screen.queryByText("대표기도")).not.toBeInTheDocument();
  });
});

describe("JuboV1Page1 — 상세 순서 목록", () => {
  it("사회는 특정 절차가 아니라 역할이라 상세 순서 목록의 역할 칸에는 보이지 않는다", () => {
    const { container } = renderWithChurch(<JuboV1Page1 data={DATA} />);
    // 요약 박스에는 "사회"가 보이는 게 맞으므로(역할 자체는 전역에서 안 쓴다고 할 수
    // 없음), 상세 순서 목록의 역할 칸(고정폭 blue-1 라벨)만 좁혀서 확인한다.
    const roleLabels = [...container.querySelectorAll(".w-16.shrink-0.bg-blue-1")].map(
      (el) => el.textContent,
    );
    expect(roleLabels).not.toContain("사회");
    expect(roleLabels).toContain("대표기도");
  });

  it("설교 행은 설교자 이름이 아니라 설교 제목을 보여준다", () => {
    renderWithChurch(<JuboV1Page1 data={DATA} />);
    expect(screen.getByText("감사하는 자가 되라")).toBeInTheDocument();
    // "이치원 목사"는 요약 박스에만 나오고, 상세 목록(설교 행)엔 안 나온다.
    expect(screen.getAllByText("이치원 목사")).toHaveLength(1);
  });

  it("설교 제목이 없으면(옛 데이터) 이름이라도 보여준다", () => {
    const data = {
      ...DATA,
      sections: {
        ...DATA.sections,
        worshipOrder: {
          "1부": [{ role: "설교", name: "이치원 목사" }],
        },
      },
    };
    renderWithChurch(<JuboV1Page1 data={data} />);
    expect(screen.getAllByText("이치원 목사").length).toBeGreaterThan(0);
  });
});
