import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import InquiriesManage from "./InquiriesManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));

import api from "@/services/api";

const PRAYERS = [
  {
    id: 1,
    type: "기도",
    title: null,
    content: "건강을 위해 기도합니다",
    status: "진행 중",
    reply: null,
    createdAt: "2026-02-10T09:00:00",
  },
];

const INQUIRIES = [
  {
    id: 7,
    title: "주차 문의",
    content: "주차장이 어디인가요",
    status: "진행 중",
    answer: null,
    createdAt: "2026-02-10T09:00:00",
  },
];

// 답변자는 기본적으로 교적부 검색 버튼이라 타이핑이 안 된다 — "직접 입력"을 눌러야
// 자유 텍스트 입력칸(placeholder: "답변자 이름 직접 입력 (교적부에 없는 사람)")이 뜬다.
async function typeAuthor(user, name) {
  await user.click(screen.getByText("직접 입력"));
  await user.type(screen.getByPlaceholderText("답변자 이름 직접 입력 (교적부에 없는 사람)"), name);
}

describe("InquiriesManage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/prayers") return Promise.resolve({ data: { data: PRAYERS } });
      if (url === "/church/admin/member-inquiries")
        return Promise.resolve({ data: { data: INQUIRIES } });
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
  });

  it("기도/상담 탭에서 목록을 조회하고 답변을 저장한다", async () => {
    api.put.mockResolvedValue({
      data: { data: { ...PRAYERS[0], reply: { author: "담당 교역자", text: "함께 기도합니다" } } },
    });
    const user = userEvent.setup();
    renderWithChurch(<InquiriesManage />);

    expect(await screen.findByText("건강을 위해 기도합니다")).toBeInTheDocument();
    await typeAuthor(user, "담당 교역자");
    await user.type(screen.getByPlaceholderText("답변을 입력하세요."), "함께 기도합니다");
    await user.click(screen.getByRole("button", { name: "답변 저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/church/admin/prayers/1/reply", {
        author: "담당 교역자",
        text: "함께 기도합니다",
      }),
    );
  });

  it("교인 문의 탭으로 전환해 답변을 저장한다", async () => {
    api.put.mockResolvedValue({
      data: { data: { ...INQUIRIES[0], answer: "본당 옆 주차장입니다", answerAuthor: "사무실" } },
    });
    const user = userEvent.setup();
    renderWithChurch(<InquiriesManage />);

    await user.click(screen.getByRole("button", { name: "문의 답변" }));
    expect(await screen.findByText("주차 문의")).toBeInTheDocument();

    await typeAuthor(user, "사무실");
    await user.type(screen.getByPlaceholderText("답변을 입력하세요."), "본당 옆 주차장입니다");
    await user.click(screen.getByRole("button", { name: "답변 저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/church/admin/member-inquiries/7/answer", {
        author: "사무실",
        answer: "본당 옆 주차장입니다",
      }),
    );
  });

  it("답변 저장이 실패하면 서버가 내려준 사유를 그대로 보여준다", async () => {
    api.put.mockRejectedValue({ response: { data: { message: "교적부를 찾을 수 없습니다." } } });
    const user = userEvent.setup();
    renderWithChurch(<InquiriesManage />);

    expect(await screen.findByText("건강을 위해 기도합니다")).toBeInTheDocument();
    await typeAuthor(user, "담당 교역자");
    await user.type(screen.getByPlaceholderText("답변을 입력하세요."), "함께 기도합니다");
    await user.click(screen.getByRole("button", { name: "답변 저장" }));

    expect(await screen.findByText("교적부를 찾을 수 없습니다.")).toBeInTheDocument();
  });

  it("이미 답변이 있으면 텍스트로 보여주고 '수정'을 눌러야 편집할 수 있다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/prayers") {
        return Promise.resolve({
          data: {
            data: [{ ...PRAYERS[0], status: "답변 완료", reply: { author: "담당 교역자", text: "응답된 답변" } }],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    const user = userEvent.setup();
    renderWithChurch(<InquiriesManage />);

    expect(await screen.findByText("응답된 답변")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("답변을 입력하세요.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "수정" }));
    expect(screen.getByPlaceholderText("답변을 입력하세요.")).toBeInTheDocument();
  });

  it("10개 이하면 페이지네이션이 보이지만 비활성 상태다", async () => {
    renderWithChurch(<InquiriesManage />);

    expect(await screen.findByText("건강을 위해 기도합니다")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "이전 페이지" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "다음 페이지" })).toBeDisabled();
  });

  it("10개를 넘으면 다음 페이지 버튼이 활성화되고 다음 페이지에서 나머지를 보여준다", async () => {
    const manyPrayers = Array.from({ length: 11 }, (_, i) => ({
      ...PRAYERS[0],
      id: i + 1,
      content: `기도 제목 ${i + 1}`,
    }));
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/prayers") return Promise.resolve({ data: { data: manyPrayers } });
      return Promise.resolve({ data: { data: [] } });
    });
    const user = userEvent.setup();
    renderWithChurch(<InquiriesManage />);

    expect(await screen.findByText("기도 제목 1")).toBeInTheDocument();
    expect(screen.queryByText("기도 제목 11")).not.toBeInTheDocument();
    const nextButton = screen.getByRole("button", { name: "다음 페이지" });
    expect(nextButton).not.toBeDisabled();

    await user.click(nextButton);

    expect(await screen.findByText("기도 제목 11")).toBeInTheDocument();
    expect(screen.queryByText("기도 제목 1")).not.toBeInTheDocument();
  });
});
