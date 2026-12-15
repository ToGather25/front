import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import DeptTab from "./DeptTab";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const PROFILE = {
  role: "장로",
  department: "남선교회 1지회",
  region: "1구역",
  smallGroup: "에벤에셀 다락방",
};
const GROUPS = [
  { type: "REGION", name: "1구역 모임" },
  { type: "SMALL_GROUP", name: "성가대" },
];

function mockGets({ pending = null } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/my/groups") return Promise.resolve({ data: { data: GROUPS } });
    if (url === "/my/dept-change-requests/pending")
      return Promise.resolve({ data: { data: pending } });
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe("DeptTab — 부서 / 직책", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockGets();
  });

  it("profile의 직분·부서·구역·소그룹과 참여 중인 모임 목록(/my/groups)이 렌더된다", async () => {
    renderWithChurch(<DeptTab profile={PROFILE} />);

    expect(screen.getByText("장로")).toBeInTheDocument();
    expect(screen.getByText("남선교회 1지회")).toBeInTheDocument();
    expect(screen.getByText("에벤에셀 다락방")).toBeInTheDocument();
    expect(await screen.findByText("1구역 모임")).toBeInTheDocument();
    expect(screen.getByText("성가대")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/my/groups");
  });

  it("'변경 신청하기'를 클릭하면 직분 없이 소속 부서/구역/소그룹 입력 폼이 뜨고, 신청하면 실제 API가 호출된다", async () => {
    const created = {
      id: 1,
      status: "PENDING",
      requestedRegion: "3구역",
      requestedDepartment: "청년부",
      requestedSmallGroup: "소망조",
    };
    api.post.mockImplementation(() => {
      mockGets({ pending: created });
      return Promise.resolve({ data: { data: created } });
    });
    renderWithChurch(<DeptTab profile={PROFILE} />);
    await screen.findByText("1구역 모임");

    fireEvent.click(await screen.findByRole("button", { name: "변경 신청하기" }));
    expect(screen.getByText("부서 / 직책 변경 신청")).toBeInTheDocument();
    expect(screen.queryByText("직분")).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("소속 부서 입력"), {
      target: { value: "청년부" },
    });
    fireEvent.change(screen.getByPlaceholderText("구역 입력"), { target: { value: "3구역" } });
    fireEvent.change(screen.getByPlaceholderText("소그룹 / 셀 입력"), {
      target: { value: "소망조" },
    });
    fireEvent.click(screen.getByRole("button", { name: "신청하기" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/my/dept-change-requests", {
        region: "3구역",
        department: "청년부",
        smallGroup: "소망조",
      }),
    );
    expect(await screen.findByText("검토 중")).toBeInTheDocument();
  });

  it("이미 대기 중인 신청이 있으면 '변경 신청하기' 대신 검토 중 상태와 요청값이 표시된다", async () => {
    mockGets({
      pending: {
        id: 5,
        status: "PENDING",
        requestedRegion: "2구역",
        requestedDepartment: "장년부",
        requestedSmallGroup: null,
      },
    });
    renderWithChurch(<DeptTab profile={PROFILE} />);

    expect(await screen.findByText("검토 중")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "변경 신청하기" })).not.toBeInTheDocument();
    expect(screen.getByText(/2구역.*장년부/)).toBeInTheDocument();
  });
});
