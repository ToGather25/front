import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import defaultConfig from "@/config/church.config";
import Mission from "./Mission";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn() },
}));

import api from "@/services/api";

const MISSION_NEWS = [
  {
    id: 1,
    title: "태국 치앙마이 선교 보고 (2026년)",
    author: "김선교 선교사",
    date: "2026-04-20",
    body: "현지 교회 개척을 위한 연합 예배를 드렸습니다.",
  },
  {
    id: 2,
    title: "태국 치앙마이 선교 보고 (2025년)",
    author: "김선교 선교사",
    date: "2025-04-18",
    body: "작년 사역 보고입니다.",
  },
  {
    id: 3,
    title: "캄보디아 어린이 사역 보고",
    author: "이복음 선교사",
    date: "2026-03-15",
    body: "지역 어린이들에게 성경 이야기를 전했습니다.",
  },
];

describe("Mission — 선교지 소식(선교사별 묶음)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: MISSION_NEWS, total: MISSION_NEWS.length } });
  });

  it("개별 보고가 아니라 선교사별로 묶어서 보여주고, 보고 건수를 표시한다", async () => {
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=선교지 소식"], withRouter: true });

    // 목록 첫 화면(앞면)에는 사역지 없이 이름만 보인다.
    expect(await screen.findByText("김선교 선교사")).toBeInTheDocument();
    expect(screen.getByText("이복음 선교사")).toBeInTheDocument();
    expect(screen.getByText("총 2건")).toBeInTheDocument();
    expect(screen.getByText("총 1건")).toBeInTheDocument();
    // 최상위 묶음 카드엔 가장 최근 보고 제목만 미리보기로 보이고, 지난 보고는 숨어 있다
    // (묶여 있으므로 — 선교사를 눌러 들어가야 보인다).
    expect(screen.getByText("태국 치앙마이 선교 보고 (2026년)")).toBeInTheDocument();
    expect(screen.queryByText("태국 치앙마이 선교 보고 (2025년)")).not.toBeInTheDocument();
  });

  it("선교사를 누르면 그 선교사의 보고 목록(날짜순)이 나온다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=선교지 소식"], withRouter: true });

    await user.click(await screen.findByText("김선교 선교사"));

    expect(screen.getByText("태국 치앙마이 선교 보고 (2026년)")).toBeInTheDocument();
    expect(screen.getByText("태국 치앙마이 선교 보고 (2025년)")).toBeInTheDocument();
    expect(screen.queryByText("캄보디아 어린이 사역 보고")).not.toBeInTheDocument();
  });

  it("보고를 누르면 모바일에서는 팝업이 아니라 전체화면으로 상세가 뜬다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=선교지 소식"], withRouter: true });

    await user.click(await screen.findByText("김선교 선교사"));
    await user.click(screen.getByText("태국 치앙마이 선교 보고 (2026년)"));

    const mobileDetail = document.querySelector(".md\\:hidden.fixed.inset-0");
    expect(mobileDetail).not.toBeNull();
    expect(within(mobileDetail).getByText("현지 교회 개척을 위한 연합 예배를 드렸습니다.")).toBeInTheDocument();
  });

  it("교회소개 섬기는사람들의 파송 선교사 이름과 일치하면, 상세 화면 이름 옆에 (사역지)로 보여준다", async () => {
    const church = {
      ...defaultConfig,
      staff: { ...defaultConfig.staff, missionaries: [{ name: "김선교 선교사", location: "태국" }] },
    };
    const user = userEvent.setup();
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=선교지 소식"],
      withRouter: true,
      church,
    });

    // 앞면은 매칭 여부와 무관하게 이름만 보인다.
    expect(await screen.findByText("김선교 선교사")).toBeInTheDocument();
    await user.click(screen.getByText("김선교 선교사"));
    expect(screen.getByText("김선교 선교사(태국)")).toBeInTheDocument();

    // 매칭되는 선교사가 없는 "이복음 선교사"는 괄호 없이 이름만 보인다.
    await user.click(screen.getByRole("button", { name: "목록으로" }));
    await user.click(screen.getByText("이복음 선교사"));
    expect(screen.getByText("이복음 선교사")).toBeInTheDocument();
    expect(screen.queryByText(/이복음 선교사\(/)).not.toBeInTheDocument();
  });

  it("선교사의 보고가 10건을 넘으면 표 아래 페이지네이션이 생긴다", async () => {
    const manyReports = Array.from({ length: 12 }, (_, i) => ({
      id: 100 + i,
      title: `연례 사역보고 ${i + 1}`,
      author: "박선교 선교사",
      date: `202${i % 6}-01-0${(i % 9) + 1}`,
      body: `${i + 1}번째 보고 본문`,
    }));
    api.get.mockResolvedValue({ data: { data: manyReports, total: manyReports.length } });
    const user = userEvent.setup();
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=선교지 소식"], withRouter: true });

    await user.click(await screen.findByText("박선교 선교사"));

    expect(screen.getByText("번호")).toBeInTheDocument();
    expect(screen.getByText("제목")).toBeInTheDocument();
    expect(screen.getByText("보고일")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^\d+$/ }).length).toBeGreaterThan(1);
  });

  it("선교지 소식이 하나도 없으면 빈 상태 문구를 보여준다", async () => {
    api.get.mockResolvedValue({ data: { data: [], total: 0 } });
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=선교지 소식"], withRouter: true });

    expect(await screen.findByText("등록된 선교지 소식이 없습니다.")).toBeInTheDocument();
  });

  it("전도회 정보가 비어 있으면 카드/사역 목록을 숨기고 빈 상태 문구만 보여준다", async () => {
    const church = {
      ...defaultConfig,
      evangelism: { description: "", leader: {}, schedule: "", activities: [] },
    };
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=전도회 소개"], withRouter: true, church });

    expect(screen.queryByText("회장")).not.toBeInTheDocument();
    expect(screen.queryByText("정기 일정")).not.toBeInTheDocument();
    expect(screen.getByText("등록된 사역 정보가 없습니다.")).toBeInTheDocument();
  });

  it("국내 선교 정보가 비어 있으면 그쪽만 빈 상태로, 해외는 정상 표시된다", () => {
    const church = {
      ...defaultConfig,
      missions: {
        국내: { title: "", description: "", items: [] },
        해외: defaultConfig.missions.해외,
      },
    };
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=국내외 선교"], withRouter: true, church });

    expect(screen.getByText("등록된 국내 선교 정보가 없습니다.")).toBeInTheDocument();
    expect(screen.getByText(defaultConfig.missions.해외.title)).toBeInTheDocument();
  });
});
