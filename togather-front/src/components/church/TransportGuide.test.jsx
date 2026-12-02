import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import TransportGuide from "./TransportGuide";

describe("TransportGuide", () => {
  it("경유지가 있는 모든 코스를 표로 렌더한다", () => {
    renderWithChurch(<TransportGuide />);

    churchConfig.transportGuide.routes.forEach((route) => {
      expect(screen.getByText(route.name)).toBeInTheDocument();
      route.waypoints.forEach((wp) => {
        expect(screen.getAllByText(wp.label).length).toBeGreaterThan(0);
        expect(screen.getAllByText(wp.time).length).toBeGreaterThan(0);
      });
    });
  });

  it("주의사항 목록을 보여준다", () => {
    renderWithChurch(<TransportGuide />);
    churchConfig.transportGuide.notes.forEach((note) => {
      expect(screen.getByText(note)).toBeInTheDocument();
    });
  });
});
