import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import History from "./History";

describe("History", () => {
  it("설립 연도와 모든 시대를 한 번에 렌더한다(스크롤 타임라인, 페이지네이션 없음)", () => {
    // 기본 church.config.js는 테넌트별 설립 연도가 아직 없으므로(foundedYear: null),
    // "since {year}" 표시를 검증하려면 직접 fixture를 넣는다. renderWithChurch의 church
    // override는 defaultConfig와 병합되지 않고 그대로 대체되므로(ChurchContext.jsx의
    // initialChurch 참고) items도 함께 넘겨 비워지지 않게 한다.
    renderWithChurch(<History />, {
      church: { history: { ...churchConfig.history, foundedYear: 1999 } },
    });

    expect(screen.getByText("since 1999")).toBeInTheDocument();
    churchConfig.history.items.forEach((item) => {
      expect(screen.getByText(item.era)).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: "다음 시대" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "이전 시대" })).not.toBeInTheDocument();
  });

  it("각 시대의 이벤트 날짜를 보여준다", () => {
    renderWithChurch(<History />);
    const firstEvent = churchConfig.history.items[0].events[0];
    expect(screen.getByText(firstEvent.date)).toBeInTheDocument();
  });
});
