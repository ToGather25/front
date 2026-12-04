import { useState } from "react";
import { describe, it, expect } from "vite-plus/test";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PhoneVerifyField from "./PhoneVerifyField";

/**
 * 백엔드에 SMS 발송/검증 API가 아직 없어(PhoneVerifyField.jsx 상단 주석 참고) 6자리를
 * 입력하면 로컬에서 바로 인증완료 처리하는 프론트 전용 로직 — 이 게이팅만 검증한다.
 */
function Harness() {
  const [phone, setPhone] = useState("");
  const [verified, setVerified] = useState(false);
  return (
    <>
      <PhoneVerifyField phone={phone} onPhoneChange={setPhone} verified={verified} onVerifiedChange={setVerified} />
      <p data-testid="verified-state">{String(verified)}</p>
    </>
  );
}

describe("PhoneVerifyField", () => {
  it("재전송 전에는 인증번호 입력창이 보이지 않는다", () => {
    render(<Harness />);
    expect(screen.queryByPlaceholderText("인증번호 6자리")).not.toBeInTheDocument();
  });

  it("전송을 누르면 버튼 라벨이 재전송으로 바뀌고, 6자리를 입력하면 인증완료로 처리된다", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByPlaceholderText("010-0000-0000"), "010-1234-5678");
    await user.click(screen.getByRole("button", { name: "전송" }));

    expect(screen.getByRole("button", { name: "재전송" })).toBeInTheDocument();

    const codeInput = screen.getByPlaceholderText("인증번호 6자리");
    await user.type(codeInput, "123456");

    expect(screen.getByText("✓ 인증완료")).toBeInTheDocument();
    expect(screen.getByTestId("verified-state")).toHaveTextContent("true");
  });

  it("5자리까지만 입력하면 아직 인증완료가 아니다", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByPlaceholderText("010-0000-0000"), "010-1234-5678");
    await user.click(screen.getByRole("button", { name: "전송" }));
    await user.type(screen.getByPlaceholderText("인증번호 6자리"), "12345");

    expect(screen.queryByText("✓ 인증완료")).not.toBeInTheDocument();
    expect(screen.getByTestId("verified-state")).toHaveTextContent("false");
  });
});
