/** "01012345678" → "010-1234-5678" (전화번호가 저장된 형식 그대로인 11자리 숫자만
 * 대상 — 이미 형식이 다르거나 자릿수가 다르면 원본을 그대로 보여준다). */
export function formatPhone(phone) {
  const digits = (phone ?? "").replace(/[^0-9]/g, "");
  if (digits.length !== 11) return phone;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}
