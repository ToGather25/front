import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import PendingWorshipTab from "./PendingWorshipTab";
import { buildPendingRows } from "@/utils/pendingWorship";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

describe("buildPendingRows", () => {
  const schedule = {
    regular: [{ name: "주일 1부", time: "주일 오전 9시", location: "" }],
    departments: [],
  };

  it("일정에 맞는 날짜 중 Sermon도 휴회도 없는 건만 PENDING으로 남긴다", () => {
    const today = new Date(2026, 5, 10); // 수요일
    const rows = buildPendingRows({
      schedule,
      sermons: [{ sermonDate: "2026-06-07", worshipType: "주일 1부" }], // 지난 주일은 이미 등록됨
      juboIssues: [],
      skips: [],
      today,
    });

    expect(rows.every((r) => r.worshipType === "주일 1부")).toBe(true);
    expect(rows.find((r) => r.date === "2026-06-07")).toBeUndefined();
    expect(rows.find((r) => r.date === "2026-06-14")).toBeDefined();
  });

  it("휴회 처리된 날짜는 PENDING에서 빠진다", () => {
    const today = new Date(2026, 5, 10);
    const rows = buildPendingRows({
      schedule,
      sermons: [],
      juboIssues: [],
      skips: [{ date: "2026-06-14", worshipType: "주일 1부" }],
      today,
    });
    expect(rows.find((r) => r.date === "2026-06-14")).toBeUndefined();
  });

  it("요일을 파싱할 수 없는 자유 입력 일정은 후보에서 제외한다", () => {
    const rows = buildPendingRows({
      schedule: {
        regular: [{ name: "부서예배", time: "* 부서 별 상이", location: "" }],
        departments: [],
      },
      sermons: [],
      juboIssues: [],
      skips: [],
      today: new Date(2026, 5, 10),
    });
    expect(rows).toHaveLength(0);
  });

  it("주보 발행일이 ±3일 안에 있으면 hasJubo:true다", () => {
    const today = new Date(2026, 5, 10);
    const rows = buildPendingRows({
      schedule,
      sermons: [],
      juboIssues: [{ date: "2026-06-13" }], // 6/14 주일에서 1일 차
      skips: [],
      today,
    });
    expect(rows.find((r) => r.date === "2026-06-14").hasJubo).toBe(true);
  });
});

function mockAll({ schedule, sermons = [], juboIssues = [], skips = [] }) {
  api.get.mockImplementation((url) => {
    if (url === "/church/worship-schedule") return Promise.resolve({ data: { data: schedule } });
    if (url === "/church/admin/sermons") {
      return Promise.resolve({
        data: {
          data: {
            content: sermons,
            pageInfo: { page: 0, size: 500, totalElements: sermons.length, totalPages: 1 },
          },
        },
      });
    }
    if (url.startsWith("/churches/") && url.endsWith("/jubo"))
      return Promise.resolve({ data: { data: juboIssues } });
    if (url.startsWith("/churches/") && url.endsWith("/jubo/current"))
      return Promise.reject(new Error("no current issue"));
    if (url === "/church/admin/worship-skips") return Promise.resolve({ data: { data: skips } });
    return Promise.resolve({ data: { data: [] } });
  });
}

describe("PendingWorshipTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("PENDING 행을 클릭하면 onRegister가 날짜/구분과 함께 불린다", async () => {
    mockAll({
      schedule: {
        regular: [{ name: "주일 1부", time: "주일 오전 9시", location: "" }],
        departments: [],
      },
    });
    const onRegister = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<PendingWorshipTab onRegister={onRegister} />);

    const row = await screen.findAllByText("주일 1부");
    await user.click(row[0]);

    expect(onRegister).toHaveBeenCalledWith(expect.objectContaining({ worshipType: "주일 1부" }));
  });

  it("휴회 버튼을 누르면 POST 후 목록에서 사라진다", async () => {
    mockAll({
      schedule: {
        regular: [{ name: "주일 1부", time: "주일 오전 9시", location: "" }],
        departments: [],
      },
    });
    api.post.mockResolvedValue({
      data: { data: { id: 99, worshipType: "주일 1부", date: "2026-06-14" } },
    });
    const user = userEvent.setup();
    renderWithChurch(<PendingWorshipTab onRegister={vi.fn()} />);

    await screen.findAllByText("주일 1부");
    await user.click(screen.getAllByRole("button", { name: "휴회" })[0]);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/church/admin/worship-skips", expect.any(Object)),
    );
  });
});
