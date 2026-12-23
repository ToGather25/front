import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import FindPassword from "./FindPassword";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import api from "@/services/api";

// md:hidden(모바일)/hidden md:flex(데스크톱) 두 패널이 jsdom에는 매체쿼리 없이 동시에
// 렌더되므로, 데스크톱 패널로 범위를 좁혀서 검증한다(모바일 패널은 MobileFindPassword 자체 몫).
function renderFindPassword() {
  const result = renderWithChurch(<FindPassword />, { withRouter: true });
  const desktop = within(result.container.querySelector(".hidden.md\\:flex"));
  return { ...result, desktop };
}

async function fillForm(user, desktop) {
  await user.type(desktop.getByLabelText("이메일"), "member@example.com");
  await user.type(desktop.getByLabelText("휴대폰 번호"), "010-1234-5678");
  await user.click(desktop.getByRole("button", { name: "재설정 메일 받기" }));
}

describe("FindPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("본인 확인에 성공하면 직접가입 이메일로 재설정 메일을 보내고 완료 화면을 보여준다", async () => {
    api.post.mockResolvedValue({ data: { data: { provider: null, email: "member@example.com" } } });
    const user = userEvent.setup();
    const { desktop } = renderFindPassword();

    await fillForm(user, desktop);

    expect(await desktop.findByText("재설정 메일을 보냈습니다")).toBeInTheDocument();
    expect(desktop.getByText("memb**@example.com")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/auth/find-password", {
      email: "member@example.com",
      phone: "010-1234-5678",
    });
  });

  it("OAuth로 가입한 계정이면 안내 문구를 함께 보여준다", async () => {
    api.post.mockResolvedValue({ data: { data: { provider: "google", email: "user@gmail.com" } } });
    const user = userEvent.setup();
    const { desktop } = renderFindPassword();

    await fillForm(user, desktop);

    expect(await desktop.findByText(/구글 계정으로 가입하셨어요/)).toBeInTheDocument();
  });

  it("계정 정보가 일치하지 않으면(404) 확인 안내를 보여준다", async () => {
    api.post.mockRejectedValue({ response: { status: 404, data: { code: "AR001" } } });
    const user = userEvent.setup();
    const { desktop } = renderFindPassword();

    await fillForm(user, desktop);

    expect(
      await desktop.findByText(
        "일치하는 계정을 찾을 수 없습니다. 이메일과 휴대폰 번호를 확인해 주세요.",
      ),
    ).toBeInTheDocument();
  });

  it("서버 오류(500)는 계정 없음과 다른 문구로 안내한다", async () => {
    api.post.mockRejectedValue({ response: { status: 500 } });
    const user = userEvent.setup();
    const { desktop } = renderFindPassword();

    await fillForm(user, desktop);

    expect(
      await desktop.findByText("일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
  });

  it("제출 중에는 버튼이 비활성화된다", async () => {
    api.post.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    const { desktop } = renderFindPassword();

    await fillForm(user, desktop);

    expect(desktop.getByRole("button", { name: "확인 중..." })).toBeDisabled();
  });
});
