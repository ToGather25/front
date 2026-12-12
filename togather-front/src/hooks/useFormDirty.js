import { useEffect, useRef, useState, useCallback } from "react";

/**
 * 폼 상태(deps)가 사용자가 실제로 건드려서 바뀌었는지(= 저장 안 하고 나가면 잃어버리는
 * 변경이 있는지)를 추적한다. 단순히 deps를 이전 값과 비교하면 "데이터 로드" 자체도
 * 변경으로 잡혀 마운트 직후 또는 church 데이터가 막 채워진 순간에도 dirty가 돼버린다
 * — 그래서 markLoaded()를 부르면 다음 effect 실행에서 "기준값(baseline)"을 지금
 * deps로 다시 맞추고, 그 이후로는 기준값과 달라진 게 있을 때만 dirty로 잡는다.
 *
 * "다음 변화 한 번만 무시" 같은 1회성 플래그(이전 구현)는 React 18 StrictMode가
 * 마운트 effect를 두 번 실행하는 것과 충돌한다 — 첫 번째 호출에서 플래그를 소비해
 * 버리면 변경이 전혀 없었는데도 두 번째 호출에서 곧바로 dirty가 됐었다. 기준값과
 * 실제로 달라졌는지를 비교하는 방식은 같은 deps로 또 실행돼도 항상 "안 변함"으로
 * 나오므로 몇 번을 더 실행해도 안전하다(idempotent).
 *
 * 사용법: 폼 상태를 채우는 useEffect 맨 앞에서 markLoaded()를 호출해 그 effect가
 * 만드는 값 변화를 기준값으로 흡수하고, 저장 성공 후에는 markSaved()로 dirty를 다시
 * false로 되돌린다. markSaved()는 기준값은 건드리지 않는다 — 건드리면 저장 직후
 * 사용자가 바로 이어서 입력한 진짜 변경까지 한 번 삼켜버린다.
 *
 * @param {any[]} deps 폼이 들고 있는 상태값들(React useEffect와 동일하게 매 렌더
 *   동일한 길이의 배열이어야 한다)
 */
export function useFormDirty(deps) {
  const [isDirty, setIsDirty] = useState(false);
  const baselineRef = useRef(deps); // "현재는 깨끗하다"고 보는 기준값
  const pendingSyncRef = useRef(true); // true면 이번 effect 실행에서 기준값을 지금 deps로 재동기화

  useEffect(() => {
    if (pendingSyncRef.current) {
      pendingSyncRef.current = false;
      baselineRef.current = deps;
      return;
    }
    const changed = deps.some((v, i) => !Object.is(v, baselineRef.current[i]));
    if (changed) setIsDirty(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const markLoaded = useCallback(() => {
    pendingSyncRef.current = true;
  }, []);

  const markSaved = useCallback(() => {
    setIsDirty(false);
  }, []);

  return { isDirty, markLoaded, markSaved };
}
