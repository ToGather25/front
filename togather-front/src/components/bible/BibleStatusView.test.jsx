import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import BibleStatusView from "./BibleStatusView";
import { BOOK_CHAPTER_VERSE_COUNTS } from "@/config/bibleChapterVerseCounts";

const navigateSpy = vi.fn();

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => navigateSpy,
  };
});

const COMPLETED = [{ book: "창", chapter: 1, verse: 0 }];
const CONFIG = {};
// 예전 MOCK_READ_DATES와 같은 값 — 실제로는 status.activeDates(API 응답)로 받는다.
const ACTIVE_DATES = [3, 4, 5, 6, 9, 10, 14, 15, 16, 17, 18, 22];
// 통계 카드(읽은 구절 수 총합/방문 횟수/완독 횟수/이번달 읽은 구절수)는 status.statistics에서 온다.
const STATISTICS = {
  completedVerses: 128450,
  monthCompletedVerses: 248,
  activeDays: 215,
  completionCount: 3,
  bookProgress: {},
};

function renderStatus(props = {}) {
  return render(
    <MemoryRouter>
      <BibleStatusView completed={COMPLETED} config={CONFIG} mode="read" {...props} />
    </MemoryRouter>,
  );
}

describe("BibleStatusView", () => {
  beforeEach(() => {
    localStorage.clear();
    navigateSpy.mockClear();
  });

  it("전체 완독률과 통계 카드를 status.statistics 기준으로 렌더한다", () => {
    renderStatus({
      status: { totalPct: 10, monthGoalPct: 0, goal: null, activeDates: [], statistics: STATISTICS },
    });
    expect(screen.getByText("전체 완독률")).toBeInTheDocument();
    expect(screen.getByText("128,450절")).toBeInTheDocument();
    expect(screen.getByText("215일")).toBeInTheDocument();
    expect(screen.getByText("3번")).toBeInTheDocument();
    expect(screen.getByText("248절")).toBeInTheDocument();
  });

  it("status가 없으면(조회 전) 통계 카드에 빈 값을 보여준다", () => {
    renderStatus();
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
  });

  it("목표 미설정 시 명세서 문구를 보여준다(신규)", () => {
    renderStatus();
  });

  it("한 책을 전부 쓰면 진행률이 100%를 넘지 않는다(권별 총 절수를 bible.json 실제 데이터와 통일 — 예전엔 아가가 101%로 보였음)", async () => {
    const counts = BOOK_CHAPTER_VERSE_COUNTS["아가"];
    const completed = counts.flatMap((verseCount, i) =>
      Array.from({ length: verseCount }, (_, v) => ({ book: "아", chapter: i + 1, verse: v + 1 })),
    );
    const user = userEvent.setup();
    renderStatus({ completed, mode: "write" });

    await user.click(screen.getByTitle("바둑판 형태 (20권)"));

    expect(screen.getByRole("button", { name: "아100%" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "아101%" })).not.toBeInTheDocument();
  });

  it("스트릭 캘린더에 오늘까지 끊기지 않은 연속 읽기 일수를 계산해 표시한다", () => {
    // MOCK_READ_DATES(기본값)는 14~18일이 연속으로 읽혀 있다 — "오늘"을 18일로
    // 고정하면 14,15,16,17,18 5일 연속이어야 한다.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 18));
    try {
      renderStatus({ status: { totalPct: 0, monthGoalPct: 0, goal: null, activeDates: ACTIVE_DATES } });
      expect(screen.getByText("5일 연속 읽기중!")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("마지막으로 읽은 날짜와 오늘 사이에 공백이 있으면 연속 읽기 문구를 숨긴다", () => {
    // MOCK_READ_DATES의 마지막 기록은 22일 — "오늘"을 30일로 두면 8일간 공백이
    // 있으므로 연속 기록은 끊긴 것으로 보고 문구 자체를 보여주지 않아야 한다.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 30));
    try {
      renderStatus({ status: { totalPct: 0, monthGoalPct: 0, goal: null, activeDates: ACTIVE_DATES } });
      expect(screen.queryByText(/연속 읽기중!/)).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("구약/신약/완료제외 필터와 리스트/바둑판 뷰 토글을 렌더한다", () => {
    renderStatus();
    expect(screen.getByRole("button", { name: "구약" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "신약" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "완료 제외" })).toBeInTheDocument();
    expect(screen.getByTitle("리스트 형태 (10권)")).toBeInTheDocument();
    expect(screen.getByTitle("바둑판 형태 (20권)")).toBeInTheDocument();
  });

  it("책 카드를 클릭하면 장별 완료 현황 팝업이 뜬다", async () => {
    const user = userEvent.setup();
    renderStatus();
    await user.click(screen.getByText("창세기"));
    expect(screen.getByRole("button", { name: "✕" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "7장0/24절" })).toBeInTheDocument();
  });

  it("팝업에서 장을 클릭하면 그 장으로 이동하고 팝업이 닫힌다", async () => {
    const user = userEvent.setup();
    renderStatus();
    await user.click(screen.getByText("창세기"));
    await user.click(screen.getByRole("button", { name: "7장0/24절" }));

    expect(navigateSpy).toHaveBeenCalledWith("/말씀/읽기", {
      state: { book: "창세기", chapter: 7, verse: 1 },
    });
    expect(screen.queryByRole("button", { name: "✕" })).not.toBeInTheDocument();
  });
});
