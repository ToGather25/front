import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import InfoTab from "./InfoTab";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";
beforeEach(() => api.get.mockResolvedValue({data:{data:[]}}));

describe("InfoTab — 회원탈퇴", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("user", JSON.stringify({ email: "hong@example.com" }));
    // 탈퇴 확정 후 logout()이 내부적으로 /auth/logout을 best-effort로 호출한다.
    api.post.mockResolvedValue({ data: null });
  });

  it("탈퇴를 확정하면 withdrawAccount를 호출하고 로그아웃한다", async () => {
    api.delete.mockResolvedValue({ data: null });
    const user = userEvent.setup();
    renderWithChurch(
      <InfoTab userForm={{ name: "홍길동" }} setUserForm={() => {}} onNavigateDept={() => {}} />,
      { withAuth: true },
    );

    await user.click(screen.getAllByRole("button", { name: "회원 탈퇴" })[0]);
    await user.click(screen.getByRole("button", { name: "탈퇴 신청" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/my/account"));
    await user.click(screen.getByRole("button", { name: "확인" }));

    expect(localStorage.getItem("user")).toBeNull();
  });

  it("탈퇴 API가 실패하면 에러 메시지를 보여주고 로그아웃하지 않는다", async () => {
    api.delete.mockRejectedValue(new Error("network error"));
    const user = userEvent.setup();
    renderWithChurch(
      <InfoTab userForm={{ name: "홍길동" }} setUserForm={() => {}} onNavigateDept={() => {}} />,
      { withAuth: true },
    );

    await user.click(screen.getAllByRole("button", { name: "회원 탈퇴" })[0]);
    await user.click(screen.getByRole("button", { name: "탈퇴 신청" }));

    expect(
      await screen.findByText("탈퇴 처리에 실패했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
    expect(localStorage.getItem("user")).not.toBeNull();
  });
});

describe("InfoTab — 프로필 사진 업로드", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("user", JSON.stringify({ email: "hong@example.com" }));
  });

  it("이미지를 고르면 업로드하고 onProfileSaved로 프로필을 다시 불러온다", async () => {
    api.post.mockResolvedValue({
      data: { data: { name: "홍길동", profileImageUrl: "https://example.test/a.png" } },
    });
    const onProfileSaved = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(
      <InfoTab
        userForm={{ name: "홍길동" }}
        setUserForm={() => {}}
        onNavigateDept={() => {}}
        onProfileSaved={onProfileSaved}
      />,
      { withAuth: true },
    );

    const file = new File(["img"], "photo.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("프로필 사진 파일"), file);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/my/profile/photo",
        expect.any(FormData),
        expect.objectContaining({ headers: { "Content-Type": "multipart/form-data" } }),
      ),
    );
    await waitFor(() => expect(onProfileSaved).toHaveBeenCalled());
  });
});

describe("InfoTab — 내 정보 저장", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("user", JSON.stringify({ email: "hong@example.com" }));
  });

  it("전화번호가 비어있으면 주소만 요청하고 이름은 전송하지 않는다", async () => {
    api.patch.mockResolvedValue({ data: { data: { name: "김철수" } } });
    const onProfileSaved = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(
      <InfoTab
        profile={{ name: "홍길동", phone: "", address: "" }}
        userForm={{ name: "김철수", phone: "", address: "서울" }}
        setUserForm={() => {}}
        onNavigateDept={() => {}}
        onProfileSaved={onProfileSaved}
      />,
      { withAuth: true },
    );

    await user.click(screen.getAllByRole("button", { name: "저장하기" })[0]);

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/my/profile", { phone:undefined,address: "서울" }),
    );
    expect(onProfileSaved).toHaveBeenCalled();
    expect(await screen.findByText("수정 요청을 제출했습니다. 관리자 승인 후 반영됩니다.")).toBeInTheDocument();
  });

  it("저장 전에는 입력 중인 이름이 아니라 저장된 프로필 이름을 보여준다", () => {
    renderWithChurch(
      <InfoTab
        profile={{ name: "홍길동" }}
        userForm={{ name: "김철수", phone: "", address: "" }}
        setUserForm={() => {}}
        onNavigateDept={() => {}}
      />,
      { withAuth: true },
    );

    expect(screen.getAllByText(/홍길동/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/김철수/)).not.toBeInTheDocument();
  });
});
