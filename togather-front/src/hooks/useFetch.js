import { useState, useEffect, useCallback, useRef } from "react";

/**
 * 범용 비동기 데이터 페칭 훅
 *
 * @param {(...args: any[]) => Promise<any>} fetchFn  - 서비스 함수
 * @param {any[]} deps                                - 의존성 배열 (변경 시 재요청)
 * @param {any}   initialData                         - 초기 데이터 (로딩 중 표시할 기본값)
 *
 * @example
 * const { data: events, loading } = useFetch(
 *   () => getEvents(church.id, { year, month }),
 *   [church.id, year, month],
 *   []
 * );
 */
export function useFetch(fetchFn, deps = [], initialData = null) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // deps가 빠르게 여러 번 바뀌면(예: 검색어 타이핑) 먼저 보낸 요청이 나중에 보낸
  // 요청보다 늦게 응답할 수 있다 — 매번 증가하는 id로 "가장 최근에 보낸 요청"만
  // state에 반영해 늦게 온 응답이 최신 결과를 덮지 않게 한다.
  const latestRef = useRef(0);

  const load = useCallback(async () => {
    const id = ++latestRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFn();
      if (id === latestRef.current) setData(result);
    } catch (err) {
      if (id === latestRef.current) {
        setError(err);
        console.error("[useFetch] error:", err);
      }
    } finally {
      if (id === latestRef.current) setLoading(false);
    }
  }, deps); // oxlint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error, refetch: load };
}
