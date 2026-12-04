import { describe, it, expect } from "vite-plus/test";
import { maskLoginId, checkPasswordRules } from "./accountRecovery";

describe("maskLoginId", () => {
  it("이메일 형식이면 로컬파트 뒤 2글자만 가리고 도메인은 그대로 보여준다", () => {
    expect(maskLoginId("lyb0320@naver.com")).toBe("lyb03**@naver.com");
  });

  it("일반 아이디는 앞 4글자만 보여준다", () => {
    expect(maskLoginId("test1234")).toBe("test****");
  });
});

describe("checkPasswordRules", () => {
  it("영문/숫자/8자이상/특수문자 조건을 각각 판정한다", () => {
    expect(checkPasswordRules("abc12345")).toEqual({
      hasLetter: true,
      hasNumber: true,
      hasLength: true,
      hasSpecial: false,
    });
    expect(checkPasswordRules("abc123!@")).toEqual({
      hasLetter: true,
      hasNumber: true,
      hasLength: true,
      hasSpecial: true,
    });
  });
});
