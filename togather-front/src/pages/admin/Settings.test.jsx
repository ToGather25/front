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

const PROFILE = {
  representativeImageUrl: "https://example.com/hero.jpg",
  slogan: "함께 걸어가는 믿음의 공동체",
  instagramUrl: "https://www.instagram.com/okgil",
  offeringBankName: "국민은행",
  offeringAccountNumber: "000-000000-00-000",
  offeringAccountHolder: "옥길교회 재정부",
  offeringNote: "헌금은 예배 전후에 안내함을 이용해 주세요.",
  appIconUrl: "https://example.com/icon.png",
  faviconUrl: "https://example.com/favicon.png",
  devotionUrl: "https://www.godpia.com/qt/qt.asp",
};

function mockGet({ info = INFO, profile = PROFILE } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/church/admin/church-info") return Promise.resolve({ data: { data: info } });
    if (url === "/church/profile") return Promise.resolve({ data: { data: profile } });
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe("Settings — 교회 기본 정보 · 홈 배너 · 앱 아이콘 · 헌금 안내 통합 (실API 연동)", () => {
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

  it("GET /church/profile 값(배너 이미지/슬로건/인스타그램/헌금 계좌/앱 아이콘)을 입력값에 채운다", async () => {
    const { container } = renderWithChurch(<Settings />);

    expect(
      await screen.findByDisplayValue("함께 걸어가는 믿음의 공동체"),
    ).toBeInTheDocument();
    // 배너 이미지/앱 아이콘/파비콘 전부 장식용 이미지(alt="")라 역할 쿼리 대신 src로 찾는다.
    expect(container.querySelector('img[src="https://example.com/hero.jpg"]')).toBeInTheDocument();
    expect(container.querySelector('img[src="https://example.com/icon.png"]')).toBeInTheDocument();
    expect(
      container.querySelector('img[src="https://example.com/favicon.png"]'),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("https://www.instagram.com/okgil")).toBeInTheDocument();
    expect(screen.getByDisplayValue("국민은행")).toBeInTheDocument();
    expect(screen.getByDisplayValue("000-000000-00-000")).toBeInTheDocument();
    expect(screen.getByDisplayValue("옥길교회 재정부")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("헌금은 예배 전후에 안내함을 이용해 주세요."),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("https://www.godpia.com/qt/qt.asp")).toBeInTheDocument();
  });

  it("저장을 누르면 교회 기본 정보는 PUT으로, 배너·앱 아이콘·헌금 안내는 PATCH로 함께 전송한다", async () => {
    api.put.mockResolvedValue({ data: { data: { ...INFO, pastor: "김새이름" } } });
    api.patch.mockResolvedValue({ data: { data: PROFILE } });
    const user = userEvent.setup();
    renderWithChurch(<Settings />);

    const pastorInput = await screen.findByDisplayValue("임재호");
    await user.clear(pastorInput);
    await user.type(pastorInput, "김새이름");
    await screen.findByDisplayValue("함께 걸어가는 믿음의 공동체");
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
    expect(api.put.mock.calls[0][0]).toBe("/church/admin/church-info");
    expect(api.put.mock.calls[0][1].pastor).toBe("김새이름");

    expect(api.patch).toHaveBeenCalledWith("/church/admin/profile", {
      representativeImageUrl: "https://example.com/hero.jpg",
      slogan: "함께 걸어가는 믿음의 공동체",
      instagramUrl: "https://www.instagram.com/okgil",
      offeringBankName: "국민은행",
      offeringAccountNumber: "000-000000-00-000",
      offeringAccountHolder: "옥길교회 재정부",
      offeringNote: "헌금은 예배 전후에 안내함을 이용해 주세요.",
      appIconUrl: "https://example.com/icon.png",
      faviconUrl: "https://example.com/favicon.png",
      devotionUrl: "https://www.godpia.com/qt/qt.asp",
    });
    expect(await screen.findByText("저장되었습니다")).toBeInTheDocument();
  });

  it("빈 값으로 저장하면 각 필드를 null로 보낸다(비워두면 해당 영역을 숨기는 백엔드 규칙)", async () => {
    mockGet({ profile: { appIconUrl: null, faviconUrl: null, devotionUrl: null } });
    api.put.mockResolvedValue({ data: { data: INFO } });
    api.patch.mockResolvedValue({
      data: { data: { appIconUrl: null, faviconUrl: null, devotionUrl: null } },
    });
    const user = userEvent.setup();
    renderWithChurch(<Settings />);

    await screen.findByDisplayValue("옥길교회");
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/church/admin/profile", {
        representativeImageUrl: null,
        slogan: null,
        instagramUrl: null,
        offeringBankName: null,
        offeringAccountNumber: null,
        offeringAccountHolder: null,
        offeringNote: null,
        appIconUrl: null,
        faviconUrl: null,
        devotionUrl: null,
      }),
    );
  });

  it("교회소개 콘텐츠 수정은 다른 관리 화면으로 안내한다", () => {
    renderWithChurch(<Settings />);

    expect(screen.getByRole("link", { name: "교회 콘텐츠 관리" })).toHaveAttribute(
      "href",
      "/admin/church-intro",
    );
  });
});
