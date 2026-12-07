// actuator는 /api 프리픽스 밖에 있어 api.js의 axios 인스턴스를 재사용하지 않고
// VITE_API_BASE_URL에서 /api를 떼어낸 전용 base로 직접 fetch한다.
const ACTUATOR_BASE = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/api\/?$/, "");

/**
 * 배포된 백엔드의 빌드 커밋(짧은 해시)을 가져온다 — 스플래시 화면에 표시해
 * 지금 떠 있는 서버가 어느 배포인지 바로 확인하기 위함.
 * @returns {Promise<string|null>}
 */
export async function getBuildCommit() {
  const res = await fetch(`${ACTUATOR_BASE}/actuator/info`);
  if (!res.ok) throw new Error(`actuator/info ${res.status}`);
  const data = await res.json();
  const commit = data.build?.commit;
  if (!commit) return null;
  return /^[0-9a-f]{40}$/i.test(commit) ? commit.slice(0, 7) : commit;
}
