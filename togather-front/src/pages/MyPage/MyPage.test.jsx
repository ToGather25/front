import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import { toDateKey } from "@/utils/date";
import MyPage from "./MyPage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

describe("MyPage — 로그인 가드 + 탭 전환", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    api.get.mockImplementation((url) =>
      Promise.resolve({ data: { data: url === "/my/profile" ? {} : [] } }),
    );
  });

  it("비로그인 상태면 로그인 필요 모달을 보여주고 탭 콘텐츠는 렌더되지 않는다", () => {
    renderWithChurch(<MyPage />, { withAuth: true });
    expect(screen.getByText("로그인이 필요한 서비스입니다")).toBeInTheDocument();
    expect(screen.queryByText("내 프로필")).not.toBeInTheDocument();
  });

  it("로그인하면 5개 탭 버튼과 기본 탭(내 정보) 콘텐츠가 보인다", async () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
    renderWithChurch(<MyPage />, { withAuth: true });

    // 주의: "내 교적"은 사이드바 탭 버튼, 모바일 하단 탭, InfoTab 내부의 "메뉴에서
    // 확인" 링크가 같은 라벨을 쓰므로 getByRole은 "multiple elements"로 실패한다.
    // getAllByRole로 존재 여부만 확인한다(다른 4개는 원래도 1개뿐이라 안전).
    ["내 정보", "내 교적", "일정", "기도 / 상담", "문의하기"].forEach((label) => {
      expect(screen.getAllByRole("button", { name: label }).length).toBeGreaterThan(0);
    });
    // "내 정보" 콘텐츠는 /my/profile 조회가 끝난 뒤에 뜬다(그 전엔 로딩 스피너).
    expect(await screen.findByText("내 프로필")).toBeInTheDocument();
  });

  it("로그인한 사용자의 실제 이름을 보여준다(목업 이름이 아니라)", async () => {
    localStorage.setItem(
      "user",
      JSON.stringify({ email: "test@togather.com", name: "박신실", community: "청년부" }),
    );
    renderWithChurch(<MyPage />, { withAuth: true });

    // 사이드바 아바타 카드는 로그인 응답(currentUser.name)으로 즉시 뜬다.
    expect(screen.getAllByText("박신실").length).toBeGreaterThan(0);
    expect(screen.queryByText("김민수")).not.toBeInTheDocument();
    await screen.findByText("내 프로필");
    expect(screen.queryByText("김민수")).not.toBeInTheDocument();
  });

  it("'일정' 탭을 클릭하면 ScheduleTab 콘텐츠로 전환된다", () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
    renderWithChurch(<MyPage />, { withAuth: true });

    // 데스크톱 사이드바 탭과 모바일 하단 탭이 같은 라벨로 동시에 렌더된다(둘 다 같은
    // activeTab state를 공유하므로 아무거나 눌러도 된다).
    fireEvent.click(screen.getAllByRole("button", { name: "일정" })[0]);

    expect(screen.getAllByRole("button", { name: "일정 추가" }).length).toBeGreaterThan(0);
    expect(screen.queryByText("내 프로필")).not.toBeInTheDocument();
  });

  it("일정 탭에서 일정을 추가하고 다른 탭으로 이동했다가 돌아오면 추가한 일정이 유지된다", async () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
    // 캘린더 UI는 현재 보고 있는 달(이번 달) 셀에 있는 일정만 보여주므로,
    // 응답 날짜도 실제로 고르는 "이번 달 15일"과 맞춰야 한다.
    const today = new Date();
    const addedDate = toDateKey(today.getFullYear(), today.getMonth(), 15);
    api.post.mockResolvedValue({
      data: { data: { id: 999, title: "지속성 테스트 일정", date: addedDate, memo: "" } },
    });
    renderWithChurch(<MyPage />, { withAuth: true });

    fireEvent.click(screen.getAllByRole("button", { name: "일정" })[0]);
    expect(screen.queryByText("지속성 테스트 일정")).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "일정 추가" })[0]);
    fireEvent.change(screen.getAllByPlaceholderText("예) 구역 모임")[0], {
      target: { value: "지속성 테스트 일정" },
    });
    // 날짜 · 시간은 커스텀 달력 팝오버로 입력한다 — 날짜만 고르면 충분하다.
    fireEvent.click(screen.getAllByRole("button", { name: "연도. 월. 일." })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "15" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "추가" })[0]);

    await waitFor(() => {
      expect(screen.getAllByText("지속성 테스트 일정").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByRole("button", { name: "문의하기" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "일정" })[0]);

    expect(screen.getAllByText("지속성 테스트 일정").length).toBeGreaterThan(0);
  });
});
