/**
 * 찾은 아이디를 일부만 보여준다. "@"가 있으면 이메일 형식으로 보고 로컬파트 뒤 2글자만
 * 가리고 도메인은 그대로 보여준다(예: lyb0320@naver.com → lyb03**@naver.com).
 * 이메일이 아니면(일반 아이디) 앞 4글자만 보여주고 나머지를 가린다.
 */
export function maskLoginId(id) {
  if (!id) return "";
  if (id.includes("@")) {
    const [local, domain] = id.split("@");
    const hideLen = Math.min(2, local.length);
    return `${local.slice(0, local.length - hideLen)}${"*".repeat(hideLen)}@${domain}`;
  }
  if (id.length <= 4) return `${id[0]}${"*".repeat(Math.max(id.length - 1, 3))}`;
  return `${id.slice(0, 4)}${"*".repeat(id.length - 4)}`;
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

/** 인증번호 재전송 타이머 표시용 "MM:SS" */
export function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
