import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import FindId from "./FindId";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import api from "@/services/api";

// md:hidden(모바일)/hidden md:flex(데스크톱) 두 패널이 jsdom에는 매체쿼리 없이 동시에
// 렌더되므로, 데스크톱 패널로 범위를 좁혀서 검증한다(모바일 패널은 MobileFindId 자체 몫).
function renderFindId() {
  const result = renderWithChurch(<FindId />, { withRouter: true });
  const desktop = within(result.container.querySelector(".hidden.md\\:flex"));
  return { ...result, desktop };
}

async function pickDate(user, scope, iso) {
  const [y, m, d] = iso.split("-").map(Number);
  await user.click(scope.getByLabelText("생년월일"));
  const popover = within(scope.getByTestId("date-picker-popover"));
  await user.selectOptions(popover.getByLabelText("연도 선택"), String(y));
  await user.selectOptions(popover.getByLabelText("월 선택"), String(m - 1));
  await user.click(popover.getByText(String(d), { exact: true }));
}

async function fillForm(user, desktop) {
  await user.type(desktop.getByPlaceholderText("홍길동"), "홍길동");
  await pickDate(user, desktop, "1990-01-01");
  await user.type(desktop.getByPlaceholderText("010-0000-0000"), "010-1234-5678");
  await user.click(desktop.getByRole("button", { name: "이메일 찾기" }));
}

describe("FindId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("이름·생년월일·휴대폰 번호를 제출하면 직접가입 이메일을 마스킹해 보여준다", async () => {
    api.post.mockResolvedValue({ data: { data: { provider: null, email: "test@example.com" } } });
    const user = userEvent.setup();
    const { desktop } = renderFindId();

    await fillForm(user, desktop);

    await waitFor(() => expect(desktop.getByText("te**@example.com")).toBeInTheDocument(), {
      timeout: 2000,
    });
    expect(api.post).toHaveBeenCalledWith("/auth/find-email", {
      name: "홍길동",
      birthdate: "1990-01-01",
      phone: "010-1234-5678",
    });
    expect(desktop.getByText("이메일을 찾았습니다")).toBeInTheDocument();
    expect(desktop.getByRole("link", { name: "비밀번호 찾기" })).toBeInTheDocument();
  });

  it("OAuth로 가입한 계정이면 가입 플랫폼을 함께 보여주고 비밀번호 찾기 링크는 숨긴다", async () => {
    api.post.mockResolvedValue({ data: { data: { provider: "kakao", email: "user@kakao.com" } } });
    const user = userEvent.setup();
    const { desktop } = renderFindId();

    await fillForm(user, desktop);

    expect(await desktop.findByText(/카카오 계정으로 가입하셨어요/)).toBeInTheDocument();
    expect(desktop.queryByRole("link", { name: "비밀번호 찾기" })).not.toBeInTheDocument();
  });

  it("일치하는 계정이 없으면(404) 확인 안내를 보여준다", async () => {
    api.post.mockRejectedValue({ response: { status: 404, data: { code: "AR001" } } });
    const user = userEvent.setup();
    const { desktop } = renderFindId();

    await fillForm(user, desktop);

    expect(
      await desktop.findByText(
        "일치하는 계정을 찾을 수 없습니다. 이름·생년월일·휴대폰 번호를 확인해 주세요.",
      ),
    ).toBeInTheDocument();
  });

  it("서버 오류(500)는 계정 없음과 다른 문구로 안내한다", async () => {
    api.post.mockRejectedValue({ response: { status: 500 } });
    const user = userEvent.setup();
    const { desktop } = renderFindId();

    await fillForm(user, desktop);

    expect(
      await desktop.findByText("일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
  });

  it("제출 중에는 버튼이 비활성화된다", async () => {
    api.post.mockReturnValue(new Promise(() => {})); // 응답 대기 상태 유지
    const user = userEvent.setup();
    const { desktop } = renderFindId();

    await fillForm(user, desktop);

    expect(desktop.getByRole("button", { name: "확인 중..." })).toBeDisabled();
  });
});
