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
      church: {
        ...churchConfig,
        sundaySchool: [dept],
        nav: [{ label: "주일학교", children: [{ label: "테스트부", to: "/주일학교?tab=테스트부" }] }],
      },
    });

    expect(screen.getAllByText("테스트부").length).toBeGreaterThan(0);
    expect(screen.queryByText("예배 안내")).not.toBeInTheDocument();
    expect(screen.queryByText("담당 교역자")).not.toBeInTheDocument();
    expect(screen.queryByText("주요 활동")).not.toBeInTheDocument();
  });

  it("메뉴 관리에서 숨긴(메뉴에 없는) 부서는 콘텐츠가 남아있어도 탭에 노출되지 않는다", () => {
    const depts = [
      { key: "유치부", ageRange: "", vision: "", description: "", worship: {}, pastor: {}, activities: [] },
      { key: "초등부", ageRange: "", vision: "", description: "", worship: {}, pastor: {}, activities: [] },
    ];
    renderWithChurch(<SundaySchool />, {
      withRouter: true,
      church: {
        ...churchConfig,
        sundaySchool: depts,
        // "초등부"는 메뉴에서 빠져 있다 — 공개 화면에서 탭/콘텐츠가 보이면 안 된다.
        nav: [{ label: "주일학교", children: [{ label: "유치부", to: "/주일학교?tab=유치부" }] }],
      },
    });

    expect(screen.getAllByText("유치부").length).toBeGreaterThan(0);
    expect(screen.queryByText("초등부")).not.toBeInTheDocument();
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
