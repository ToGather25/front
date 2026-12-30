import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import Settings from "./Settings";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), put: vi.fn(), patch: vi.fn() },
}));

import api from "@/services/api";

const INFO = {
  name: "옥길교회",
  shortName: "옥길",
  denomination: "대한예수교장로회 고신교단",
  pastor: "임재호",
  address: "경기도 부천시 양지로 166번길 34",
  tel: "02) 2615-4067",
  fax: "02) 2683-4326",
  email: "okgil@gmail.com",
  youtubeUrl: "https://www.youtube.com/@okgilchurch",
  youtubeChannelId: "",
};

const PROFILE = { appIconUrl: null };

function mockGet({ info = INFO, profile = PROFILE } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/church/admin/church-info") return Promise.resolve({ data: { data: info } });
    if (url === "/church/profile") return Promise.resolve({ data: { data: profile } });
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe("Settings — 교회 기본 정보 수정", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet();
  });

  it("GET /church/admin/church-info 값을 입력폼에 채운다", async () => {
    renderWithChurch(<Settings />);

    expect(await screen.findByDisplayValue("옥길교회")).toBeInTheDocument();
    expect(screen.getByDisplayValue("대한예수교장로회 고신교단")).toBeInTheDocument();
    expect(screen.getByDisplayValue("임재호")).toBeInTheDocument();
  });

  it("값을 수정하고 저장하면 PUT /church/admin/church-info로 전송한다", async () => {
    api.put.mockResolvedValue({ data: { data: { ...INFO, pastor: "김새이름" } } });
    api.patch.mockResolvedValue({ data: { data: { appIconUrl: null } } });
    const user = userEvent.setup();
    renderWithChurch(<Settings />);

    const pastorInput = await screen.findByDisplayValue("임재호");
    await user.clear(pastorInput);
    await user.type(pastorInput, "김새이름");
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
    expect(api.put.mock.calls[0][0]).toBe("/church/admin/church-info");
    expect(api.put.mock.calls[0][1].pastor).toBe("김새이름");
    expect(await screen.findByText("저장되었습니다")).toBeInTheDocument();
  });

  it("앱 아이콘은 교회 프로필(/church/profile)에서 조회하고, 저장 시 PATCH /church/admin/profile로 같이 전송한다(메인 페이지 관리에서 이 화면으로 이동함)", async () => {
    mockGet({ profile: { appIconUrl: "https://example.com/icon.png" } });
    api.put.mockResolvedValue({ data: { data: INFO } });
    api.patch.mockResolvedValue({ data: { data: { appIconUrl: "https://example.com/icon.png" } } });
    const user = userEvent.setup();
    renderWithChurch(<Settings />);

    expect(await screen.findByAltText("")).toHaveAttribute("src", "https://example.com/icon.png");

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/church/admin/profile", {
        appIconUrl: "https://example.com/icon.png",
      }),
    );
  });

  it("홈 배너/교회소개 수정은 다른 관리 화면으로 안내한다", () => {
    renderWithChurch(<Settings />);

    expect(screen.getByRole("link", { name: "메인 페이지 관리" })).toHaveAttribute(
      "href",
      "/admin/main",
    );
    expect(screen.getByRole("link", { name: "교회 콘텐츠 관리" })).toHaveAttribute(
      "href",
      "/admin/church-intro",
    );
  });
});
