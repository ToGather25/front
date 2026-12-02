import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import History from "./History";

describe("History", () => {
  it("설립 연도와 모든 시대를 한 번에 렌더한다(스크롤 타임라인, 페이지네이션 없음)", () => {
    renderWithChurch(<History />);

    expect(screen.getByText(`since ${churchConfig.history.foundedYear}`)).toBeInTheDocument();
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
