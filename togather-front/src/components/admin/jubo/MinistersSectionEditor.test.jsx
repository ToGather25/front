import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render as rtlRender, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/contexts/ToastContext";
import MinistersSectionEditor from "./MinistersSectionEditor";

// 이름 입력이 이제 MemberPicker(useToast 사용)라 ToastProvider가 필요하다.
function render(ui) {
  return rtlRender(<ToastProvider>{ui}</ToastProvider>);
}

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

describe("MinistersSectionEditor — 레거시 '역할 | 이름' 문자열 호환", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("예전 문자열 포맷(역할 | 이름)을 역할/이름으로 분해해 보여준다", async () => {
    render(
      <MinistersSectionEditor
        churchId="church-1"
        initialSections={{ MINISTERS: [{ title: "교역자", items: ["담임목사 | 홍길동"] }] }}
      />,
    );
    expect(await screen.findByDisplayValue("담임목사")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "홍길동" })).toBeInTheDocument();
  });
});

describe("MinistersSectionEditor — 이름 교적부 연결", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("이름을 교적부에서 검색해 고르면 memberId가 getDraft 결과에 포함된다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/members") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                {
                  id: "m-public-1",
                  name: "홍길동",
                  birthDate: "",
                  phone: "",
                  newcomer: false,
                  registeredAt: "",
                },
              ],
              pageInfo: { page: 0, size: 10, totalElements: 1, totalPages: 1 },
            },
          },
        });
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
    const ref = { current: null };
    const user = userEvent.setup();
    render(
      <MinistersSectionEditor
        ref={ref}
        churchId="church-1"
        initialSections={{
          MINISTERS: [{ title: "교역자", items: [{ role: "담임목사", name: "", memberId: null }] }],
        }}
      />,
    );
    await screen.findByDisplayValue("담임목사");

    await user.click(screen.getByRole("button", { name: "교적부에서 검색" }));
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "홍길동");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    const draft = ref.current.getDraft();
    expect(draft.MINISTERS[0].items[0]).toMatchObject({
      role: "담임목사",
      name: "홍길동",
      memberId: "m-public-1",
    });
  });

  it("+ 항목 추가로 만든 새 그룹/세부 항목은 객체 포맷으로 시작한다", async () => {
    const ref = { current: null };
    const user = userEvent.setup();
    render(
      <MinistersSectionEditor ref={ref} churchId="church-1" initialSections={{ MINISTERS: [] }} />,
    );
    await screen.findByText("등록된 항목이 없습니다.");

    await user.click(screen.getByRole("button", { name: "+ 항목 추가" }));
    await user.click(screen.getByRole("button", { name: "+ 세부 항목 추가" }));

    const draft = ref.current.getDraft();
    expect(draft.MINISTERS[0].items[0]).toEqual({ role: "", name: "", memberId: null });
  });
});
