import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import InquiryTab from "./InquiryTab";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const INQUIRIES = [
  {
    id: 1,
    title: "주소 변경 요청",
    content: "이사했습니다",
    status: "답변 완료",
    answer: "사무실 — 반영 완료했습니다.",
    createdAt: "2026-02-12T09:00:00",
  },
];

describe("InquiryTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("answer 필드를 답변으로 표시한다", () => {
    renderWithChurch(<InquiryTab inquiries={INQUIRIES} setInquiries={() => {}} />);
    expect(screen.getAllByText("사무실 — 반영 완료했습니다.").length).toBeGreaterThan(0);
  });

  it("짧은 문의 내용은 그대로 보이고 '더보기' 버튼이 없다", () => {
    renderWithChurch(<InquiryTab inquiries={INQUIRIES} setInquiries={() => {}} />);
    expect(screen.getAllByText("이사했습니다").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "더보기" })).not.toBeInTheDocument();
  });

  it("긴 문의 내용은 접혀 있다가 '더보기'를 누르면 펼쳐진다", async () => {
    const longContent = "주차 공간이 부족해서 건의드립니다.".repeat(5);
    const user = userEvent.setup();
    renderWithChurch(
      <InquiryTab
        inquiries={[{ ...INQUIRIES[0], content: longContent }]}
        setInquiries={() => {}}
      />,
    );

    const desktop = within(document.querySelector(".hidden.md\\:flex"));
    const moreButton = desktop.getByRole("button", { name: "더보기" });
    expect(desktop.getByText(longContent)).toHaveClass("line-clamp-2");

    await user.click(moreButton);
    expect(desktop.getByRole("button", { name: "접기" })).toBeInTheDocument();
    expect(desktop.getByText(longContent)).not.toHaveClass("line-clamp-2");
  });

  it("문의를 등록하면 addMyInquiry를 호출한다", async () => {
    api.post.mockResolvedValue({
      data: {
        data: {
          id: 2,
          title: "새 문의",
          content: "내용입니다",
          status: "진행 중",
          answer: null,
          createdAt: "2026-03-15T09:00:00",
        },
      },
    });
    const setInquiries = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<InquiryTab inquiries={INQUIRIES} setInquiries={setInquiries} />);

    // 모바일 FAB과 데스크톱 버튼은 서로 다른 모달(별도 state)을 연다 — 첫 번째(모바일) 기준으로 검증한다.
    await user.click(screen.getAllByRole("button", { name: "문의하기" })[0]);
    await user.type(screen.getByPlaceholderText("문의 제목을 입력해 주세요."), "새 문의");
    await user.type(screen.getByPlaceholderText("내용을 입력하세요"), "내용입니다");
    await user.click(screen.getByRole("button", { name: "확인" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/my/inquiries", { title: "새 문의", content: "내용입니다" }),
    );
  });
});
