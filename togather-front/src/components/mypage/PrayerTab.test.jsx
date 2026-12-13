import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import PrayerTab from "./PrayerTab";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const PRAYERS = [
  {
    id: 1,
    type: "기도",
    title: "건강을 위한 기도",
    content: "건강을 위해 기도합니다",
    status: "답변 완료",
    reply: { author: "임재호 목사", text: "함께 기도하겠습니다" },
    createdAt: "2026-02-10T09:00:00",
  },
];

describe("PrayerTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("제목이 있으면 제목을 헤딩으로, 내용과 답변을 함께 보여준다", () => {
    renderWithChurch(<PrayerTab prayers={PRAYERS} setPrayers={() => {}} />);
    expect(screen.getAllByText("건강을 위한 기도").length).toBeGreaterThan(0);
    expect(screen.getAllByText("건강을 위해 기도합니다").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/함께 기도하겠습니다/).length).toBeGreaterThan(0);
  });

  it("신청일(createdAt)을 날짜로 표시한다", () => {
    renderWithChurch(<PrayerTab prayers={PRAYERS} setPrayers={() => {}} />);
    expect(screen.getAllByText("2026.02.10").length).toBeGreaterThan(0);
  });

  it("신청 시 유형을 선택할 수 있고 addMyPrayer를 호출한다", async () => {
    api.post.mockResolvedValue({
      data: {
        data: {
          id: 2,
          type: "상담",
          title: "진로 고민",
          content: "고민이 있습니다",
          status: "진행 중",
          createdAt: "2026-03-15T09:00:00",
        },
      },
    });
    const setPrayers = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<PrayerTab prayers={PRAYERS} setPrayers={setPrayers} />);

    // 신청 폼은 모바일(md:hidden)과 데스크톱 인라인 폼(hidden md:flex)이 동시에
    // 렌더되고, 이제 둘 다 "신청하기" 버튼을 쓰므로(실제 브라우저에선 CSS로 한쪽만
    // 보임) 데스크톱 쪽으로 좁혀서 검증한다.
    const desktop = within(document.querySelector(".hidden.md\\:flex"));
    await user.click(desktop.getByRole("button", { name: "신청하기" }));
    await user.click(desktop.getByRole("button", { name: "상담" }));
    await user.type(desktop.getByPlaceholderText("상담 제목을 입력해 주세요."), "진로 고민");
    await user.type(desktop.getByPlaceholderText("상담 내용을 작성해주세요."), "고민이 있습니다");
    await user.click(desktop.getByRole("button", { name: "신청" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/my/prayers", {
        type: "상담",
        title: "진로 고민",
        content: "고민이 있습니다",
      }),
    );
  });

  it("데스크톱 신청 폼에는 이름/연락처가 자동으로 채워진다(문의하기와 동일)", async () => {
    const user = userEvent.setup();
    const profile = { name: "박신실", phone: "010-1234-5678" };
    renderWithChurch(<PrayerTab profile={profile} prayers={PRAYERS} setPrayers={() => {}} />);

    const desktop = within(document.querySelector(".hidden.md\\:flex"));
    await user.click(desktop.getByRole("button", { name: "신청하기" }));
    expect(desktop.getByText("박신실")).toBeInTheDocument();
    expect(desktop.getByText("010-1234-5678")).toBeInTheDocument();
  });
});
