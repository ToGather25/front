import { describe, it, expect } from "vite-plus/test";
import { render, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ChurchProvider } from "@/contexts/ChurchContext";
import churchConfig from "@/config/church.config";
import Church from "./Church";

// md:hidden(모바일)/hidden md:block(데스크톱) 두 패널이 jsdom에는 매체쿼리 없이
// 동시에 렌더되므로, 데스크톱 패널(이 컴포넌트가 직접 관리하는 탭 상태)로 범위를
// 좁혀서 검증한다 — 모바일 패널은 MobileChurch 자체 테스트의 몫이다.
function renderChurch() {
  const result = render(
    <MemoryRouter initialEntries={["/교회소개"]}>
      <ChurchProvider>
        <Church />
      </ChurchProvider>
    </MemoryRouter>,
  );
  const desktop = within(result.container.querySelector(".hidden.md\\:block"));
  return { ...result, desktop };
}

describe("Church 셸", () => {
  it("초기 탭은 인사말이고 Greeting 콘텐츠가 보인다", () => {
    const { desktop } = renderChurch();
    expect(desktop.getByRole("button", { name: "인사말" })).toHaveClass("border-blue-8");
    expect(desktop.getByText(churchConfig.greeting.title)).toBeInTheDocument();
  });

  it("탭 버튼을 클릭하면 해당 섹션으로 전환된다", () => {
    const { desktop } = renderChurch();
    fireEvent.click(desktop.getByRole("button", { name: "섬기는 사람들" }));
    expect(desktop.getByText(churchConfig.staff.headPastor.name)).toBeInTheDocument();
    expect(desktop.queryByText(churchConfig.greeting.title)).not.toBeInTheDocument();
  });

  it("7개 탭 버튼이 렌더되고 예배 안내 탭은 없다(예배·방송으로 이전됨)", () => {
    const { desktop } = renderChurch();
    [
      "인사말",
      "교회 비전",
      "교회 연혁",
      "섬기는 사람들",
      "층별 안내",
      "오시는 길",
      "차량운행 안내",
    ].forEach((tab) => {
      expect(desktop.getByRole("button", { name: tab })).toBeInTheDocument();
    });
    expect(desktop.queryByRole("button", { name: "예배 안내" })).not.toBeInTheDocument();
  });
});
