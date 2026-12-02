import { describe, it, expect } from "vite-plus/test";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import WordTabBar from "./WordTabBar";

function renderTabBar(path = "/말씀") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <WordTabBar />
    </MemoryRouter>,
  );
}

describe("WordTabBar", () => {
  it("3개 탭을 CSV 명세 순서·라벨대로 렌더한다", () => {
    renderTabBar();
    const tabs = screen.getAllByRole("button");
    expect(tabs.map((t) => t.textContent)).toEqual([
      "예배 안내",
      "예배 목록",
      "스마트 주보",
    ]);
  });

  it("tab 쿼리 파라미터가 없으면 '예배 목록'이 기본 활성 탭이다", () => {
    renderTabBar("/말씀");
    expect(screen.getByRole("button", { name: "예배 목록" })).toHaveClass("border-blue-8");
    expect(screen.getByRole("button", { name: "예배 안내" })).not.toHaveClass("border-blue-8");
  });

  it("tab 쿼리 파라미터와 일치하는 탭만 활성 스타일을 갖는다", () => {
    renderTabBar("/말씀?tab=예배 안내");
    expect(screen.getByRole("button", { name: "예배 안내" })).toHaveClass("border-blue-8");
    expect(screen.getByRole("button", { name: "예배 목록" })).not.toHaveClass("border-blue-8");
  });

  it("탭을 클릭하면 해당 탭이 활성화된다", () => {
    renderTabBar("/말씀");
    fireEvent.click(screen.getByRole("button", { name: "스마트 주보" }));

    expect(screen.getByRole("button", { name: "스마트 주보" })).toHaveClass("border-blue-8");
    expect(screen.getByRole("button", { name: "예배 목록" })).not.toHaveClass("border-blue-8");
  });
});
