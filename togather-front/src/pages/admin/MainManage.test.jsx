import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import MainManage from "./MainManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const PROFILE = {
  representativeImageUrl: "https://example.com/hero.jpg",
  slogan: "함께 걸어가는 믿음의 공동체",
  instagramUrl: "https://www.instagram.com/okgil",
  offeringBankName: "국민은행",
  offeringAccountNumber: "000-000000-00-000",
  offeringAccountHolder: "옥길교회",
  offeringNote: "헌금은 예배 전후에 안내함을 이용해 주세요.",
};

function mockGet({ profile = PROFILE } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/church/profile") return Promise.resolve({ data: { data: profile } });
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe("MainManage — 홈 배너 · 헌금 안내 (실API 연동)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("마운트 시 배너 이미지/인스타그램/헌금 계좌를 조회해 입력값에 채운다", async () => {
    mockGet();
    renderWithChurch(<MainManage />);

    expect(await screen.findByAltText("")).toHaveAttribute("src", "https://example.com/hero.jpg");
    expect(screen.getByDisplayValue("함께 걸어가는 믿음의 공동체")).toBeInTheDocument();
    expect(screen.getByDisplayValue("https://www.instagram.com/okgil")).toBeInTheDocument();
    expect(screen.getByDisplayValue("국민은행")).toBeInTheDocument();
    expect(screen.getByDisplayValue("000-000000-00-000")).toBeInTheDocument();
    expect(screen.getByDisplayValue("옥길교회")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("헌금은 예배 전후에 안내함을 이용해 주세요."),
    ).toBeInTheDocument();
  });

  it("저장을 누르면 교회 프로필(배너·인스타그램·헌금 안내문구)을 저장한다", async () => {
    mockGet({ profile: { representativeImageUrl: "", instagramUrl: "", offeringBankName: "" } });
    api.patch.mockResolvedValue({ data: { data: {} } });
    const user = userEvent.setup();
    renderWithChurch(<MainManage />);

    const bankInput = await screen.findByLabelText("은행명");
    await user.type(screen.getByLabelText("슬로건"), "함께 걸어가는 믿음의 공동체");
    await user.type(bankInput, "신한은행");
    await user.type(screen.getByLabelText("안내 문구"), "현장 헌금함을 이용해 주세요.");
    await user.click(screen.getByRole("button", { name: "변경사항 저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/church/admin/profile", {
        representativeImageUrl: null,
        slogan: "함께 걸어가는 믿음의 공동체",
        instagramUrl: null,
        offeringBankName: "신한은행",
        offeringAccountNumber: null,
        offeringAccountHolder: null,
        offeringNote: "현장 헌금함을 이용해 주세요.",
        appIconUrl: null,
      }),
    );
    expect(await screen.findByText("저장되었습니다")).toBeInTheDocument();
  });
});
