import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import ResetPassword from "./ResetPassword";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import api from "@/services/api";

function renderResetPassword(path = "/reset-password?token=tok-1") {
  const result = renderWithChurch(<ResetPassword />, {
    withRouter: true,
    initialEntries: [path],
  });
  const desktop = within(result.container.querySelector(".hidden.md\\:flex"));
  return { ...result, desktop };
}

describe("ResetPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("URL의 토큰과 새 비밀번호로 재설정을 요청하고 완료 화면을 보여준다", async () => {
    api.post.mockResolvedValue({ data: { data: null } });
    const user = userEvent.setup();
    const { desktop } = renderResetPassword();

    await user.type(desktop.getByLabelText("새 비밀번호"), "newpassword1");
    await user.click(desktop.getByRole("button", { name: "비밀번호 변경" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/auth/reset-password", {
        resetToken: "tok-1",
        newPassword: "newpassword1",
      }),
    );
    expect(await desktop.findByText("비밀번호가 변경되었습니다.")).toBeInTheDocument();
  });

  it("토큰이 없으면 바로 유효하지 않다는 화면을 보여준다", () => {
    const { desktop } = renderResetPassword("/reset-password");

    expect(desktop.getByText("재설정 링크가 유효하지 않습니다")).toBeInTheDocument();
    expect(desktop.getByRole("link", { name: "비밀번호 찾기로 이동" })).toHaveAttribute(
      "href",
      "/find-password",
    );
  });

  it("토큰이 만료/재사용되었으면(404) 유효하지 않다는 화면으로 전환한다", async () => {
    api.post.mockRejectedValue({ response: { status: 404, data: { code: "AR002" } } });
    const user = userEvent.setup();
    const { desktop } = renderResetPassword();

    await user.type(desktop.getByLabelText("새 비밀번호"), "newpassword1");
    await user.click(desktop.getByRole("button", { name: "비밀번호 변경" }));

    expect(await desktop.findByText("재설정 링크가 유효하지 않습니다")).toBeInTheDocument();
  });

  it("8자 미만 비밀번호는 서버에 보내지 않고 안내만 한다", async () => {
    const user = userEvent.setup();
    const { desktop } = renderResetPassword();

    await user.type(desktop.getByLabelText("새 비밀번호"), "short");
    await user.click(desktop.getByRole("button", { name: "비밀번호 변경" }));

    expect(await desktop.findByText("비밀번호는 8자 이상 입력해 주세요.")).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
});
