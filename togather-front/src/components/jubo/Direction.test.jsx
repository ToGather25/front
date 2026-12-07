import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import Direction from "./Direction";

// 기본 church.config.js는 테넌트별 차량운행 노선이 아직 없으므로(routes: []),
// 노선 렌더링을 검증하려면 직접 fixture를 넣는다.
const ROUTE_FIXTURE = {
  name: "테스트 코스",
  color: "#000000",
  waypoints: [{ lat: 0, lng: 0, label: "교회 출발", time: "06:00" }],
};

describe("Direction — 오시는 길", () => {
  it("교회 주소와 셔틀 운행 코스를 렌더한다", () => {
    // renderWithChurch의 church override는 defaultConfig와 병합되지 않고 그대로
    // 대체되므로(ChurchContext.jsx의 initialChurch 참고) Direction이 읽는 나머지
    // 필드(address/location/publicTransit/parking)도 defaultConfig에서 그대로 가져온다.
    renderWithChurch(<Direction />, {
      church: { ...churchConfig, transportGuide: { ...churchConfig.transportGuide, routes: [ROUTE_FIXTURE] } },
    });
    expect(screen.getByText(churchConfig.address)).toBeInTheDocument();
    expect(screen.getByText(ROUTE_FIXTURE.name)).toBeInTheDocument();
  });
});
