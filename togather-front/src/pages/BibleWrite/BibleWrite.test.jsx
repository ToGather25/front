import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import bibleData from "@/data/bible.json";
import BibleWrite from "./BibleWrite";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));

import api from "@/services/api";

// api.get을 BibleWrite(+내부 MobileBible)가 부르는 엔드포인트별로 분기한다 — 단일
// mockResolvedValue로는 저장구절/현황/랭킹 GET도 진도 응답 모양을 받아 배열 순회가 깨진다.
function mockBibleGet(progress = { completed: [], lastPosition: null }, saved = []) {
  api.get.mockImplementation((url) => {
    if (url.startsWith("/my/bible/")) return Promise.resolve({ data: { data: progress } });
    if (url === "/bible/saved-verses") return Promise.resolve({ data: { data: saved } });
    if (url.endsWith("/status")) {
      return Promise.resolve({
        data: { data: { totalPct: 0, monthGoalPct: 0, goal: null, activeDates: [] } },
      });
    }
    if (url.endsWith("/ranking")) {
      return Promise.resolve({ data: { data: { neighbors: [], monthly: [], total: [] } } });
    }
    return Promise.resolve({ data: { data: null } });
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockBibleGet();
  api.put.mockResolvedValue({ data: null });
});

describe("BibleWrite — 로그인 가드", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("로그인하지 않은 상태로 접근하면 로그인 필요 모달만 보여준다", () => {
    renderWithChurch(<BibleWrite />, { withAuth: true });
    expect(screen.getByText("로그인이 필요한 서비스입니다")).toBeInTheDocument();
  });

  it("로그인된 상태로 접근하면 모달 없이 본문이 보인다", () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
    renderWithChurch(<BibleWrite />, { withAuth: true });
    expect(screen.queryByText("로그인이 필요한 서비스입니다")).not.toBeInTheDocument();
  });
});

describe("BibleWrite — state.book 변환", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
  });

  it("BibleStatusView에서 넘어온 전체 이름(state.book)을 약어로 변환해 정상 표시한다", () => {
    renderWithChurch(<BibleWrite />, {
      withAuth: true,
      initialEntries: [{ pathname: "/말씀/쓰기", state: { book: "창세기" } }],
    });
    expect(screen.getByRole("button", { name: "창세기" })).toBeInTheDocument();
  });

  it("전체 이름이 약어로 변환된 뒤에는 해당 책의 장·절이 정상 조회된다", () => {
    const { container } = renderWithChurch(<BibleWrite />, {
      withAuth: true,
      initialEntries: [{ pathname: "/말씀/쓰기", state: { book: "출애굽기" } }],
    });
    expect(screen.getByRole("button", { name: "출애굽기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1장" })).toBeInTheDocument();
    expect(container.querySelector("textarea")).toBeInTheDocument();
  });
});

describe("BibleWrite — 쓰기 로직", () => {
  function renderWrite() {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
    return renderWithChurch(<BibleWrite />, { withAuth: true });
  }

  beforeEach(() => {
    localStorage.clear();
  });

  it("책 선택 모달에서 다른 책을 클릭하면 헤더 표시와 장·절이 갱신된다", async () => {
    const user = userEvent.setup();
    renderWrite();

    // 먼저 1장 1절이 아닌 상태로 이동시켜, 책 변경 후 "1장 1절로 리셋됨"을
    // "애초에 안 바뀐 것"과 구분할 수 있게 한다.
    await user.click(screen.getByRole("button", { name: "1장" }));
    await user.click(screen.getByRole("button", { name: "3" }));
    expect(screen.getByRole("button", { name: "3장" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "1절" }));
    const verseButtons = screen.getAllByRole("button", { name: /^\d+$/ });
    const otherVerse = verseButtons.find((b) => b.textContent !== "1");
    await user.click(otherVerse);
    expect(
      screen.getByRole("button", { name: `${otherVerse.textContent}절` }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "창세기" }));
    await user.click(screen.getByRole("button", { name: "출애굽기" }));

    expect(screen.getByRole("button", { name: "출애굽기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1장" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1절" })).toBeInTheDocument();
  });

  it("장 드롭다운에서 다른 장을 클릭하면 해당 장으로 이동하고 입력이 초기화된다", async () => {
    const user = userEvent.setup();
    const { container } = renderWrite();

    // 먼저 입력값을 채워둬서, 장 이동 후 정말로 초기화되는지 검증할 수 있게 한다.
    const textarea = container.querySelector("textarea");
    await user.type(textarea, "가나다");
    expect(textarea).not.toHaveValue("");

    await user.click(screen.getByRole("button", { name: "1장" }));
    await user.click(screen.getByRole("button", { name: "2" }));

    expect(screen.getByRole("button", { name: "2장" })).toBeInTheDocument();
    expect(container.querySelector("textarea")).toHaveValue("");
  });

  it("정답을 입력하면 완료 처리되고 오늘 쓴 절 수가 증가한다", async () => {
    const user = userEvent.setup();
    const { container } = renderWrite();

    const targetText = bibleData["창1:1"].trim();
    const textarea = container.querySelector("textarea");
    await user.type(textarea, targetText);

    expect(screen.getByText("오늘 쓴 절 수 : 1절")).toBeInTheDocument();
  });

  it("마지막 절이 아니면 정답 입력 후 700ms 뒤 다음 절로 자동 이동한다", async () => {
    const user = userEvent.setup();
    const { container } = renderWrite();

    const targetText = bibleData["창1:1"].trim();
    const textarea = container.querySelector("textarea");
    await user.type(textarea, targetText);

    await waitFor(
      () => expect(screen.getByRole("button", { name: "2절" })).toBeInTheDocument(),
      { timeout: 2000 },
    );
  });

  it("완료 상태에서 '다시 쓰기'를 누르면 입력이 초기화되고 다시 작성할 수 있다", async () => {
    const user = userEvent.setup();
    const { container } = renderWrite();

    const targetText = bibleData["창1:1"].trim();
    const textarea = container.querySelector("textarea");
    await user.type(textarea, targetText);

    await user.click(screen.getByRole("button", { name: "다시 쓰기" }));

    expect(container.querySelector("textarea")).toHaveValue("");
    expect(screen.getByText("오늘 쓴 절 수 : 1절")).toBeInTheDocument();
  });

  it("장의 마지막 절을 완료하면 '다음 장으로' 버튼이 나타난다", async () => {
    const user = userEvent.setup();
    const { container } = renderWrite();

    // 절 드롭다운을 열어 이 장(창세기 1장)의 마지막 절 번호를 실제 데이터 기준으로 찾는다
    await user.click(screen.getByRole("button", { name: "1절" }));
    const verseButtons = screen.getAllByRole("button", { name: /^\d+$/ });
    const lastVerseNum = Math.max(...verseButtons.map((b) => Number(b.textContent)));
    await user.click(screen.getByRole("button", { name: String(lastVerseNum) }));

    const targetText = bibleData[`창1:${lastVerseNum}`].trim();
    const textarea = container.querySelector("textarea");
    await user.type(textarea, targetText);

    expect(await screen.findByRole("button", { name: "다음 장으로" })).toBeInTheDocument();
  });

  it("랭킹 탭으로 전환하면 랭킹 뷰가 렌더된다", async () => {
    const user = userEvent.setup();
    renderWrite();
    await user.click(screen.getByRole("button", { name: "랭킹" }));
    expect(screen.getByText("월간 순위표")).toBeInTheDocument();
  });

  it("내 구절 탭으로 전환하면 저장된 구절 뷰가 렌더된다", async () => {
    const user = userEvent.setup();
    renderWrite();
    await user.click(screen.getByRole("button", { name: "내 구절" }));
    expect(screen.getByPlaceholderText("검색할 내용을 입력하세요")).toBeInTheDocument();
  });

  it("내 현황 탭으로 전환하면 현황 뷰가 렌더된다", async () => {
    const user = userEvent.setup();
    renderWrite();
    await user.click(screen.getByRole("button", { name: "내 현황" }));
    expect(screen.getByText("전체 완독률")).toBeInTheDocument();
  });

  it("정답을 입력하면 완료를 서버에 저장한다", async () => {
    const user = userEvent.setup();
    const { container } = renderWrite();

    const targetText = bibleData["창1:1"].trim();
    await user.type(container.querySelector("textarea"), targetText);

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/my/bible/WRITE/progress", {
        book: "창",
        chapter: 1,
        verse: 1,
        completed: true,
      }),
    );
  });

  it("완료 저장이 실패하면 토스트를 보여주고 오늘 쓴 절 수를 되돌린다", async () => {
    const user = userEvent.setup();
    api.put.mockImplementation((url) =>
      url.endsWith("/progress") ? Promise.reject(new Error("network error")) : Promise.resolve({ data: null }),
    );
    const { container } = renderWrite();

    const targetText = bibleData["창1:1"].trim();
    await user.type(container.querySelector("textarea"), targetText);

    expect(await screen.findByText("진도 저장에 실패했습니다. 다시 시도해 주세요.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("오늘 쓴 절 수 : 0절")).toBeInTheDocument());
  });

  it("장·절을 옮기면 마지막 위치를 서버에 저장한다", async () => {
    const user = userEvent.setup();
    renderWrite();

    await user.click(screen.getByRole("button", { name: "1절" }));
    await user.click(screen.getByRole("button", { name: "2" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/my/bible/WRITE/position", {
        book: "창",
        chapter: 1,
        verse: 2,
      }),
    );
  });
});

describe("BibleWrite — 서버 진도 복원", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
  });

  it("하트로 저장한 구절이 '내 구절'에 보인다(완료 기록이 아니라 저장 구절 기준)", async () => {
    mockBibleGet(
      { completed: [], lastPosition: null },
      [
        {
          id: "v1",
          mode: "WRITE",
          book: "창세기",
          chapter: 1,
          verseFrom: 1,
          verseTo: null,
          text: bibleData["창1:1"].trim(),
        },
      ],
    );
    const user = userEvent.setup();
    renderWithChurch(<BibleWrite />, { withAuth: true });

    await user.click(screen.getByRole("button", { name: "내 구절" }));
    expect((await screen.findAllByText(bibleData["창1:1"].trim())).length).toBeGreaterThan(0);
  });

  it("서버에 저장된 마지막 위치로 이동한다", async () => {
    mockBibleGet({ completed: [], lastPosition: { book: "출", chapter: 3, verse: 5 } });
    renderWithChurch(<BibleWrite />, { withAuth: true });

    expect(await screen.findByRole("button", { name: "출애굽기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3장" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5절" })).toBeInTheDocument();
  });

  it("서버 마지막 위치를 받아오기 전에는 기본 위치를 서버에 저장하지 않는다(복원 경쟁 방지)", async () => {
    let resolveProgress;
    api.get.mockImplementation((url) => {
      if (url.startsWith("/my/bible/")) {
        return new Promise((resolve) => {
          resolveProgress = () =>
            resolve({ data: { data: { completed: [], lastPosition: { book: "출", chapter: 3, verse: 5 } } } });
        });
      }
      if (url === "/bible/saved-verses") return Promise.resolve({ data: { data: [] } });
      if (url.endsWith("/status")) {
        return Promise.resolve({
          data: { data: { totalPct: 0, monthGoalPct: 0, goal: null, activeDates: [] } },
        });
      }
      if (url.endsWith("/ranking")) {
        return Promise.resolve({ data: { data: { neighbors: [], monthly: [], total: [] } } });
      }
      return Promise.resolve({ data: { data: null } });
    });
    renderWithChurch(<BibleWrite />, { withAuth: true });

    // 복원이 아직 끝나지 않았다 — 기본 위치(창 1장 1절)를 서버에 저장하면 안 된다.
    expect(api.put).not.toHaveBeenCalledWith("/my/bible/WRITE/position", expect.anything());

    resolveProgress();
    await screen.findByRole("button", { name: "출애굽기" });

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/my/bible/WRITE/position", {
        book: "출",
        chapter: 3,
        verse: 5,
      }),
    );
    expect(api.put).not.toHaveBeenCalledWith("/my/bible/WRITE/position", {
      book: "창",
      chapter: 1,
      verse: 1,
    });
  });
});
