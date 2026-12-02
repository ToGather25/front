import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import WorshipInfo from "./WorshipInfo";

describe("WorshipInfo", () => {
  it("정기 예배 행을 모두 렌더한다", () => {
    renderWithChurch(<WorshipInfo />);
    churchConfig.worshipSchedule.regular.forEach(({ name, time, location }) => {
      const table = screen.getByText(name).closest("table");
      expect(table).not.toBeNull();
      expect(table).toHaveTextContent(time);
      expect(table).toHaveTextContent(location);
    });
  });

  it("주일학교예배 행을 모두 렌더한다", () => {
    renderWithChurch(<WorshipInfo />);
    churchConfig.worshipSchedule.departments.forEach(({ name, time, location }) => {
      const table = screen.getByText(name).closest("table");
      expect(table).not.toBeNull();
      expect(table).toHaveTextContent(time);
      expect(table).toHaveTextContent(location);
    });
  });
});
