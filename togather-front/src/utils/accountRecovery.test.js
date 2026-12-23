import { describe, it, expect } from "vite-plus/test";
import { maskEmail, checkPasswordRules } from "./accountRecovery";

describe("maskEmail", () => {
  it("로컬파트 뒤 2글자만 가리고 도메인은 그대로 보여준다", () => {
    expect(maskEmail("lyb0320@naver.com")).toBe("lyb03**@naver.com");
  });

  it("로컬파트가 2글자 이하면 전체를 가린다", () => {
    expect(maskEmail("ab@naver.com")).toBe("**@naver.com");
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
