import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import SundaySchool from "./SundaySchool";

describe("SundaySchool", () => {
  it("부서가 하나도 없으면 크래시 없이 빈 상태 문구를 보여준다", () => {
    renderWithChurch(<SundaySchool />, {
      withRouter: true,
      church: { ...churchConfig, sundaySchool: [] },
    });

    expect(screen.getByText("등록된 주일학교 부서가 없습니다.")).toBeInTheDocument();
  });

  it("부서에 없는 필드(연령대/비전/예배 안내/담당 교역자/주요 활동)는 렌더하지 않는다", () => {
    const dept = {
      key: "테스트부",
      ageRange: "",
      vision: "",
      description: "",
      worship: {},
      pastor: {},
      activities: [],
    };
    renderWithChurch(<SundaySchool />, {
      withRouter: true,
      church: { ...churchConfig, sundaySchool: [dept] },
    });

    expect(screen.getAllByText("테스트부").length).toBeGreaterThan(0);
    expect(screen.queryByText("예배 안내")).not.toBeInTheDocument();
    expect(screen.queryByText("담당 교역자")).not.toBeInTheDocument();
    expect(screen.queryByText("주요 활동")).not.toBeInTheDocument();
  });

  it("데이터가 있는 부서는 기존처럼 전부 보여준다", () => {
    renderWithChurch(<SundaySchool />, {
      withRouter: true,
      church: { ...churchConfig, sundaySchool: [churchConfig.sundaySchool[0]] },
    });

    const dept = churchConfig.sundaySchool[0];
    expect(screen.getAllByText(dept.key).length).toBeGreaterThan(0);
    expect(screen.getAllByText("예배 안내").length).toBeGreaterThan(0);
    expect(screen.getAllByText("담당 교역자").length).toBeGreaterThan(0);
    expect(screen.getAllByText("주요 활동").length).toBeGreaterThan(0);
  });
});
