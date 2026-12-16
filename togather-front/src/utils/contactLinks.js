/** 전화/팩스 번호를 tel: 링크로 쓸 수 있게 다듬는다 — 숫자와 +만 남긴다.
 * 팩스도 결국 같은 전화 회선이라 tel:로 그 번호에 걸 수 있다(브라우저가 실제로
 * 팩스를 전송하진 못하지만, 탭하면 그 번호로 연결은 된다). */
export function telHref(phone) {
  return `tel:${(phone ?? "").replace(/[^0-9+]/g, "")}`;
}

export function mailtoHref(email) {
  return `mailto:${email ?? ""}`;
}
