vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { describe, it, expect, beforeEach, vi } from "vite-plus/test";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import api from "@/services/api";
import { renderWithChurch } from "@/test/renderWithChurch";
import LiveTab from "./LiveTab";

const DEFAULT_BROADCAST_LIVE = { live: false, videoId: null, title: null, fallbackUrl: null };

// getLiveScreen은 /church/sermons/live(관리자 수동 상태)를 먼저 보고, state가 LIVE가
// 아니면 /church/broadcast/live(백엔드가 서버에서 조회한 실제 유튜브 라이브 여부)를
// 덧씌운다 — 두 엔드포인트를 URL별로 따로 모킹한다.
function mockLiveScreen(sermonsLive, broadcastLive = DEFAULT_BROADCAST_LIVE) {
  api.get.mockImplementation((url) => {
    if (url === "/church/sermons/live") return Promise.resolve({ data: { data: sermonsLive } });
    if (url === "/church/broadcast/live") return Promise.resolve({ data: { data: broadcastLive } });
    if (url.includes("/jubo")) return Promise.resolve({ data: { data: [] } });
    return Promise.resolve({ data: { data: null } });
  });
}

describe("LiveTab — 예배·방송 > 라이브", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("LIVE 상태면 실시간 배지와 영상, 설교 정보를 보여준다", async () => {
    mockLiveScreen({
      state: "LIVE",
      youtubeLiveUrl: "https://youtube.com/live/abc12345678",
      sermon: {
        id: "s1",
        title: "부활의 능력",
        scripture: "롬 8:11",
        preacher: "김영수 담임목사",
        worshipType: "주일 1부",
        sermonDate: "2026-05-25",
      },
      bulletinAvailable: true,
      recentSermons: [],
    });

    renderWithChurch(<LiveTab />, { withRouter: true });

    expect(await screen.findByText("부활의 능력")).toBeInTheDocument();
    expect(screen.getByText("LIVE")).toBeInTheDocument();
    expect(
      document.querySelector('iframe[src="https://www.youtube.com/embed/abc12345678?autoplay=1"]'),
    ).toBeInTheDocument();
  });

  it("BEFORE 상태면 '잠시 후 예배가 시작됩니다' 안내와 예정 설교 정보를 보여준다", async () => {
    mockLiveScreen({
      state: "BEFORE",
      youtubeLiveUrl: null,
      sermon: {
        id: "s2",
        title: "성령으로 충만하라",
        scripture: "엡 5:18",
        preacher: "박성민 부목사",
        worshipType: "주일 2부",
        sermonDate: "2026-05-25",
      },
      bulletinAvailable: false,
      recentSermons: [],
    });

    renderWithChurch(<LiveTab />, { withRouter: true });

    expect(await screen.findByText("잠시 후 예배가 시작됩니다")).toBeInTheDocument();
    expect(screen.getByText("성령으로 충만하라")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "예배 주보 보기" })).not.toBeInTheDocument();
  });

  it("ENDED 상태면 라이브 배지 없이 다시보기 영상을 보여준다", async () => {
    mockLiveScreen({
      state: "ENDED",
      youtubeLiveUrl: "https://youtube.com/live/xyz98765432",
      sermon: {
        id: "s1",
        title: "부활의 능력",
        scripture: "롬 8:11",
        preacher: "김영수 담임목사",
        worshipType: "주일 1부",
        sermonDate: "2026-05-25",
      },
      bulletinAvailable: false,
      recentSermons: [],
    });

    renderWithChurch(<LiveTab />, { withRouter: true });

    expect(await screen.findByText("부활의 능력")).toBeInTheDocument();
    expect(screen.queryByText("LIVE")).not.toBeInTheDocument();
  });

  it("ENDED 상태인데 videoId 파싱에 실패하면 다시보기 준비 중 안내를 보여준다", async () => {
    mockLiveScreen({
      state: "ENDED",
      youtubeLiveUrl: null,
      sermon: null,
      bulletinAvailable: false,
      recentSermons: [],
    });

    renderWithChurch(<LiveTab />, { withRouter: true });

    expect(await screen.findByText("다시보기 영상을 준비 중입니다")).toBeInTheDocument();
  });

  it("NONE 상태면 '현재 예정된 예배가 없습니다' 안내를 보여준다", async () => {
    mockLiveScreen({
      state: "NONE",
      youtubeLiveUrl: null,
      sermon: null,
      bulletinAvailable: false,
      recentSermons: [],
    });

    renderWithChurch(<LiveTab />, { withRouter: true });

    expect(await screen.findByText("현재 예정된 예배가 없습니다")).toBeInTheDocument();
  });

  it("bulletinAvailable=true일 때만 '예배 주보 보기' 버튼이 뜨고, 클릭하면 최신 주보 요약 모달이 열린다", async () => {
    mockLiveScreen({
      state: "LIVE",
      youtubeLiveUrl: "https://youtube.com/live/abc12345678",
      sermon: {
        id: "s1",
        title: "부활의 능력",
        scripture: "롬 8:11",
        preacher: "김영수 담임목사",
        worshipType: "주일 1부",
        sermonDate: "2026-05-25",
      },
      bulletinAvailable: true,
      recentSermons: [],
    });
    api.get.mockImplementation((url) => {
      if (url === "/church/sermons/live")
        return Promise.resolve({
          data: {
            data: {
              state: "LIVE",
              youtubeLiveUrl: "https://youtube.com/live/abc12345678",
              sermon: {
                id: "s1",
                title: "부활의 능력",
                scripture: "롬 8:11",
                preacher: "김영수 담임목사",
                worshipType: "주일 1부",
                sermonDate: "2026-05-25",
              },
              bulletinAvailable: true,
              recentSermons: [],
            },
          },
        });
      if (url === "/church/broadcast/live")
        return Promise.resolve({ data: { data: DEFAULT_BROADCAST_LIVE } });
      if (url.endsWith("/jubo")) {
        return Promise.resolve({ data: { data: [{ id: 7 }] } });
      }
      if (url.endsWith("/jubo/7")) {
        return Promise.resolve({
          data: {
            data: {
              id: 7,
              issueNo: "제1호",
              juboDate: "2026-05-25",
              title: "부활의 능력",
              scripture: "롬 8:11",
              sections: {},
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    renderWithChurch(<LiveTab />, { withRouter: true });
    await screen.findByText("부활의 능력");

    expect(screen.queryByText("이번 주 주보")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "예배 주보 보기" }));
    expect(screen.getByText("이번 주 주보")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/제1호/)).toBeInTheDocument());
  });

  it("수동 방송이 없어도(NONE) 백엔드 자동 감지가 라이브면 LIVE로 표시한다", async () => {
    mockLiveScreen(
      {
        state: "NONE",
        youtubeLiveUrl: null,
        sermon: null,
        bulletinAvailable: false,
        recentSermons: [],
      },
      { live: true, videoId: "auto1234567", title: "자동 라이브", fallbackUrl: null },
    );

    renderWithChurch(<LiveTab />, { withRouter: true });

    // 자동 감지 라이브 → LIVE 섹션(영상 + LIVE 배지, sermon 메타가 없어도 배지는 뜬다).
    await waitFor(() =>
      expect(
        document.querySelector(
          'iframe[src="https://www.youtube.com/embed/auto1234567?autoplay=1"]',
        ),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("LIVE")).toBeInTheDocument();
  });
});
