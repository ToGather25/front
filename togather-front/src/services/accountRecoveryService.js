import api from "./api";

/**
 * 계정 찾기 — 공개(PUBLIC). SMS 인증은 쓰지 않는다(발송 비용 때문에 폐기 —
 * docs/backend-requests.md 참고). 매칭은 항상 1건이다(같은 사람이 계정을 여러 개 가질 수 없음).
 *
 * 이메일 찾기는 이메일 자체를 모르는 상황이라 이름+생년월일+휴대폰으로 찾고, 비밀번호 찾기는
 * 이메일(로그인 계정)은 알고 비밀번호만 잊은 상황이라 이메일+휴대폰으로 본인확인한다.
 */

/**
 * 이메일 찾기 — 이름+생년월일+휴대폰으로 본인확인
 * @param {{ name: string, birthdate: string, phone: string }} payload - birthdate는 "YYYY-MM-DD"
 * @returns {Promise<{ provider: "kakao"|"google"|"naver"|null, email: string }>}
 *   provider가 있으면 해당 플랫폼으로 가입한 계정, null이면 직접 가입한 계정이다.
 * @throws 404 AR001 — 일치하는 계정 없음
 */
export async function findEmail({ name, birthdate, phone }) {
  const res = await api.post(`/auth/find-email`, { name, birthdate, phone });
  return res.data.data;
}

/**
 * 비밀번호 재설정 메일 발송 — 이메일+휴대폰으로 본인확인 후, 그 이메일로 재설정 메일을
 * 보낸다(OAuth 계정이어도 동일한 메일로 보낸다).
 * @param {{ email: string, phone: string }} payload
 * @returns {Promise<{ provider: "kakao"|"google"|"naver"|null, email: string }>} 발송 대상 계정(화면 안내용)
 * @throws 404 AR001 — 일치하는 계정 없음
 */
export async function sendPasswordResetEmail({ email, phone }) {
  const res = await api.post(`/auth/find-password`, { email, phone });
  return res.data.data;
}

/**
 * 비밀번호 재설정 — 메일로 받은 링크의 토큰으로 새 비밀번호를 설정한다. 토큰은 1회성이다.
 * @param {{ resetToken: string, newPassword: string }} payload
 * @throws 404 AR002 — 토큰 무효/만료/재사용
 */
export async function resetPassword({ resetToken, newPassword }) {
  await api.post(`/auth/reset-password`, { resetToken, newPassword });
}
