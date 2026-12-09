import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import TransportGuide from "./TransportGuide";

// 기본 church.config.js는 테넌트별 차량운행 노선이 아직 없으므로(routes: []),
// 노선 렌더링을 검증하려면 직접 fixture를 넣는다.
const ROUTE_FIXTURE = {
  name: "테스트 코스",
  color: "#000000",
  waypoints: [
    { lat: 0, lng: 0, label: "교회 출발", time: "06:00" },
    { lat: 0, lng: 0, label: "교회 도착", time: "06:30" },
  ],
};

describe("TransportGuide", () => {
  it("경유지가 있는 모든 코스를 표로 렌더한다", () => {
    renderWithChurch(<TransportGuide />, {
      church: { ...churchConfig, transportGuide: { ...churchConfig.transportGuide, routes: [ROUTE_FIXTURE] } },
    });

    expect(screen.getByText(ROUTE_FIXTURE.name)).toBeInTheDocument();
    ROUTE_FIXTURE.waypoints.forEach((wp) => {
      expect(screen.getAllByText(wp.label).length).toBeGreaterThan(0);
      expect(screen.getAllByText(wp.time).length).toBeGreaterThan(0);
    });
  });

  it("운행 코스가 없으면 표 대신 빈 상태 문구를 보여준다", () => {
    renderWithChurch(<TransportGuide />, {
      church: { ...churchConfig, transportGuide: { ...churchConfig.transportGuide, routes: [] } },
    });

    expect(screen.getByText("등록된 차량운행 안내가 없습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("주의사항 목록을 보여준다", () => {
    renderWithChurch(<TransportGuide />);
    churchConfig.transportGuide.notes.forEach((note) => {
      expect(screen.getByText(note)).toBeInTheDocument();
    });
  });
});
