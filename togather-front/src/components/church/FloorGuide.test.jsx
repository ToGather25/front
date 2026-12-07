import { describe, it, expect } from "vite-plus/test";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import FloorGuide from "./FloorGuide";

// 기본 church.config.js는 테넌트별 안내도 이미지가 아직 없으므로(image: null), 사진이
// 있는 경우를 검증하는 테스트는 직접 fixture를 넣는다.
const FLOORS_WITH_IMAGE = [
  { floor: "4층", rooms: "테스트실 4", image: "/test-floor-4.png" },
  { floor: "1층", rooms: "테스트실 1", image: "/test-floor-1.png" },
];

describe("FloorGuide", () => {
  it("층 목록을 렌더하고 기본으로 첫 번째 층 사진을 보여준다", () => {
    renderWithChurch(<FloorGuide />, { church: { floorGuide: FLOORS_WITH_IMAGE } });
    const first = FLOORS_WITH_IMAGE[0];
    expect(screen.getByText(first.rooms)).toBeInTheDocument();
    expect(screen.getByAltText(first.floor)).toBeInTheDocument();
  });

  it("다른 층 버튼을 클릭하면 우측 사진이 전환된다", () => {
    renderWithChurch(<FloorGuide />, { church: { floorGuide: FLOORS_WITH_IMAGE } });
    fireEvent.click(screen.getByRole("button", { name: "1층" }));
    expect(screen.getByAltText("1층")).toBeInTheDocument();
    expect(screen.queryByAltText("4층")).not.toBeInTheDocument();
  });

  it("선택한 층에 이미지가 없으면 사진 없이 배경색 플레이스홀더만 보여준다", () => {
    renderWithChurch(<FloorGuide />, {
      church: { floorGuide: [{ floor: "5층", rooms: "테스트실", image: null }] },
    });
    expect(screen.queryByAltText("5층")).not.toBeInTheDocument();
  });
});
