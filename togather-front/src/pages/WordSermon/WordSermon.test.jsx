vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { describe, it, expect, beforeEach, vi } from "vite-plus/test";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { Routes, Route } from "react-router";
import api from "@/services/api";
import { renderWithChurch } from "@/test/renderWithChurch";
import WordSermon from "./WordSermon";

// 모바일 리스트/데스크톱 그리드가 둘 다(CSS로만 숨겨진 채) DOM에 함께 렌더되므로
// 제목 텍스트는 항상 두 번 나온다 — AllBy로 찾는다.
function recentSermon(videoId, title, date = "2026.05.25") {
  return { videoId, title, date, thumbnailUrl: null, description: "" };
}

// getBroadcastRecentSermons는 백엔드가 서버에서 유튜브를 조회해 내려준다
// (ChurchBroadcastController) — api.get만 URL별로 모킹하면 된다.
function mockApiGet({
  recentSermons = [],
  sermonsSearch = { content: [], pageInfo: { totalPages: 0 } },
} = {}) {
  api.get.mockImplementation((url) => {
    if (url.includes("/church/broadcast/sermons")) {
      return Promise.resolve({ data: { data: recentSermons } });
    }
    if (url === "/church/sermons") {
      return Promise.resolve({ data: { data: sermonsSearch } });
    }
    return Promise.resolve({ data: { data: [] } });
  });
}

const SERMONS = [recentSermon("v1", "부활의 능력"), recentSermon("v2", "성령으로 충만하라")];

describe("WordSermon — 예배 목록(유튜브 최근 업로드)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("조회된 설교 목록이 카드로 렌더된다", async () => {
    mockApiGet({ recentSermons: SERMONS });
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] });

    expect((await screen.findAllByText("부활의 능력")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("성령으로 충만하라").length).toBeGreaterThan(0);
  });

  it("검색어를 입력하고 제출하면 제목으로 클라이언트에서 필터링한다", async () => {
    mockApiGet({ recentSermons: SERMONS });
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] });
    await screen.findAllByText("부활의 능력");

    const input = screen.getByPlaceholderText("설교 제목, 날짜 검색");
    fireEvent.change(input, { target: { value: "부활" } });
    fireEvent.submit(input.closest("form"));

    expect(screen.getAllByText("부활의 능력").length).toBeGreaterThan(0);
    expect(screen.queryByText("성령으로 충만하라")).not.toBeInTheDocument();
  });

  it("예배구분 필터를 선택하면 worshipType 파라미터로 서버에 날짜 매칭을 조회한다", async () => {
    mockApiGet({ recentSermons: SERMONS });
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] });
    await screen.findAllByText("부활의 능력");

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "수요 예배" } });

    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith(
        "/church/sermons",
        expect.objectContaining({ params: expect.objectContaining({ worshipType: "수요 예배" }) }),
      ),
    );
  });

  it("예배구분 필터에 매칭되는 날짜의 영상만 남기고 걸러낸다", async () => {
    const sermons = [
      recentSermon("v1", "부활의 능력", "2026.05.25"),
      recentSermon("v2", "성령으로 충만하라", "2026.05.20"),
    ];
    mockApiGet({
      recentSermons: sermons,
      sermonsSearch: { content: [{ sermonDate: "2026-05-25" }], pageInfo: { totalPages: 1 } },
    });
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] });
    await screen.findAllByText("부활의 능력");

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "수요 예배" } });

    await waitFor(() => expect(screen.queryByText("성령으로 충만하라")).not.toBeInTheDocument());
    expect(screen.getAllByText("부활의 능력").length).toBeGreaterThan(0);
  });

  it("매칭되는 영상이 하나도 없으면 해당 예배에 등록된 영상이 없다는 안내만 보여준다", async () => {
    mockApiGet({
      recentSermons: SERMONS,
      sermonsSearch: { content: [], pageInfo: { totalPages: 0 } },
    });
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] });
    await screen.findAllByText("부활의 능력");

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "수요 예배" } });

    expect(await screen.findByText('"수요 예배"에 등록된 영상이 없습니다.')).toBeInTheDocument();
    expect(screen.queryByText("부활의 능력")).not.toBeInTheDocument();
    expect(screen.queryByText("성령으로 충만하라")).not.toBeInTheDocument();
  });

  it("설교 카드를 클릭하면 상세 페이지로 라우팅 이동한다", async () => {
    mockApiGet({ recentSermons: SERMONS });
    renderWithChurch(
      <Routes>
        <Route path="/말씀/설교" element={<WordSermon />} />
        <Route path="/말씀/설교/:id" element={<div>상세 페이지 진입 확인용 마커</div>} />
      </Routes>,
      { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] },
    );
    const [card] = await screen.findAllByText("부활의 능력");
    fireEvent.click(card.closest("button"));

    expect(screen.getByText("상세 페이지 진입 확인용 마커")).toBeInTheDocument();
  });

  it("페이지네이션은 목록 개수를 기준으로 렌더된다", async () => {
    const many = Array.from({ length: 25 }, (_, i) => recentSermon(`v${i}`, `설교 ${i}`));
    mockApiGet({ recentSermons: many });
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] });
    await screen.findAllByText("설교 0");

    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3" })).toBeInTheDocument();
  });

  it("조회 실패 시 안내 문구를 보여준다(재시도 버튼 없음)", async () => {
    api.get.mockRejectedValue(new Error("network error"));
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교?tab=WORSHIP_VIDEO"] });

    expect(await screen.findByText("데이터를 불러오지 못했습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });
});
