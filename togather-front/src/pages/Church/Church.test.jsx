import { describe, it, expect } from "vite-plus/test";
import { render, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useNavigate, useLocation } from "react-router";
import { ChurchProvider } from "@/contexts/ChurchContext";
import { ToastProvider } from "@/contexts/ToastContext";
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

function PrevPage() {
  return <p>이전 페이지</p>;
}

function BackButton() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      뒤로
    </button>
  );
}

function LocationProbe() {
  const location = useLocation();
  return <p data-testid="location">{location.pathname + location.search}</p>;
}

function renderWithHistory() {
  const result = render(
    <MemoryRouter initialEntries={["/말씀?tab=예배%20안내", "/교회소개"]} initialIndex={1}>
      <LocationProbe />
      <BackButton />
      <Routes>
        <Route path="/말씀" element={<PrevPage />} />
        <Route
          path="/교회소개"
          element={
            <ToastProvider>
              <ChurchProvider>
                <Church />
              </ChurchProvider>
            </ToastProvider>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  const mobile = within(result.container.querySelector(".md\\:hidden"));
  return { ...result, mobile };
}

describe("Church — 모바일 탭은 URL(tab 쿼리)과 동기화되고 뒤로가기는 한 번에 빠져나간다", () => {
  it("모바일 탭을 누르면 URL의 tab 쿼리가 바뀐다", () => {
    const { mobile, getByTestId } = renderWithHistory();

    fireEvent.click(mobile.getByRole("button", { name: "교회 연혁" }));

    const location = getByTestId("location").textContent;
    expect(location.startsWith("/교회소개?")).toBe(true);
    expect(new URLSearchParams(location.split("?")[1]).get("tab")).toBe("INTRO_HISTORY");
  });

  it("탭을 여러 번 바꿔도 뒤로가기 한 번이면 교회소개 진입 전 화면으로 돌아간다", () => {
    const { mobile, getByText, getByRole } = renderWithHistory();

    fireEvent.click(mobile.getByRole("button", { name: "교회 연혁" }));
    fireEvent.click(mobile.getByRole("button", { name: "오시는 길" }));
    fireEvent.click(mobile.getByRole("button", { name: "인사말" }));

    fireEvent.click(getByRole("button", { name: "뒤로" }));

    expect(getByText("이전 페이지")).toBeInTheDocument();
  });
});
