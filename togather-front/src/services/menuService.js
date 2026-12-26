import api from "./api";
import defaultConfig from "@/config/church.config";
import { patchChurchCache } from "@/contexts/ChurchContext";

/**
 * @typedef {{code:string, label:string, to:string, visible:boolean, orderNo:number, children:MenuItem[]}} MenuItem
 */

/**
 * 공개 메뉴 트리 — 숨긴 항목(부모 포함 하위 전체)은 응답에서 이미 제외되어 있다.
 * @param {string} churchId
 * @returns {Promise<MenuItem[]>}
 */
export async function getPublicMenus(churchId) {
  const res = await api.get(`/churches/${churchId}/menus`);
  return res.data.data;
}

/**
 * 메뉴 트리 전체 조회 (관리자) — 숨긴 항목 포함.
 * @returns {Promise<MenuItem[]>}
 */
export async function getAdminMenus() {
  const res = await api.get(`/church/admin/menus`);
  return res.data.data;
}

/** getPublicMenus와 동일한 규칙(숨긴 항목은 부모 포함 하위 전체 제외)을 프론트에서 재현한다 —
 * 저장 직후 서버를 다시 조회하지 않고도 church.nav를 즉시 갱신하기 위함. */
function toPublicTree(tree) {
  return tree
    .filter((n) => n.visible)
    .map((n) => ({ ...n, children: n.children ? toPublicTree(n.children) : n.children }));
}

/**
 * 메뉴 트리 전체 교체 (관리자).
 * @param {MenuItem[]} tree
 */
export async function updateAdminMenus(tree) {
  await api.put(`/church/admin/menus`, tree);
  // RootLayout 등 church.nav를 읽는 공개 내비게이션이 재로그인 전까지 저장 전 메뉴를
  // 보여주는 문제를 막는다(ChurchProvider는 부팅 시 한 번만 조회하고 다시 조회하지 않는다).
  const nav = toPublicTree(tree);
  patchChurchCache("nav", nav.length ? nav : defaultConfig.nav);
}
