/**
 * 찾은 이메일을 일부만 보여준다. 로컬파트 뒤 2글자만 가리고 도메인은 그대로 보여준다
 * (예: lyb0320@naver.com → lyb03**@naver.com).
 */
export function maskEmail(email) {
  if (!email?.includes("@")) return email ?? "";
  const [local, domain] = email.split("@");
  const hideLen = Math.min(2, local.length);
  return `${local.slice(0, local.length - hideLen)}${"*".repeat(hideLen)}@${domain}`;
}

/** 새 비밀번호 설정 화면의 체크리스트(영문/숫자/8자 이상/특수문자) 판정 */
export function checkPasswordRules(password) {
  return {
    hasLetter: /[a-zA-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasLength: password.length >= 8,
    hasSpecial: /[^a-zA-Z0-9]/.test(password),
  };
}
