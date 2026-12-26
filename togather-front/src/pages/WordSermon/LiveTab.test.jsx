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

  it("bulletinAvailable=true일 때만 '예배 주보 보기' 버튼이 뜨고, 클릭하면 이번 주 주보 요약이 열린다", async () => {
    // getCurrentWeekJubo는 실제 현재 시각 기준으로 이번 주(일~토)인지 가린다 — 시계를
    // 고정하는 대신(waitFor와 fake timer를 같이 쓰면 교착되기 쉽다) 오늘 날짜를 그대로
    // 발행 주보의 juboDate로 써서 항상 "이번 주"에 걸치게 한다.
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
      today.getDate(),
    ).padStart(2, "0")}`;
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
        return Promise.resolve({ data: { data: [{ id: 7, juboDate: todayKey }] } });
      }
      if (url.endsWith("/jubo/7")) {
        return Promise.resolve({
          data: {
            data: {
              id: 7,
              issueNo: "제1호",
              juboDate: todayKey,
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
    // 모바일 전체화면/데스크톱 모달이 jsdom(미디어쿼리 미평가)에선 동시에 렌더된다.
    expect(screen.getAllByText("이번 주 주보")).toHaveLength(2);
    await waitFor(() => expect(screen.getAllByText(/제1호/)).toHaveLength(2));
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
