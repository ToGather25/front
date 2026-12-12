import { useEffect, useRef, useState, useCallback } from "react";

/**
 * 폼 상태(deps)가 사용자가 실제로 건드려서 바뀌었는지(= 저장 안 하고 나가면 잃어버리는
 * 변경이 있는지)를 추적한다. 단순히 deps를 이전 값과 비교하면 "데이터 로드" 자체도
 * 변경으로 잡혀 마운트 직후 또는 church 데이터가 막 채워진 순간에도 dirty가 돼버린다
 * — 그래서 "다음 번 값 변화 한 번은 무시한다"는 억제 플래그를 둔다.
 *
 * 사용법: 폼 상태를 채우는 useEffect 맨 앞에서 markLoaded()를 호출해 그 effect가
 * 만드는 값 변화를 억제하고, 저장 성공 후에는 markSaved()로 dirty를 다시 false로
 * 되돌린다. markSaved()는 억제 플래그는 건드리지 않는다 — 건드리면 저장 직후 사용자가
 * 바로 이어서 입력한 진짜 변경까지 한 번 삼켜버린다(저장 후 서버 데이터가 다시
 * 내려와 로드 effect가 재실행되는 경우는 그 effect 자신이 markLoaded()를 부르므로
 * 별도 처리가 필요 없다).
 *
 * @param {any[]} deps 폼이 들고 있는 상태값들(React useEffect와 동일하게 매 렌더
 *   동일한 길이의 배열이어야 한다)
 */
export function useFormDirty(deps) {
  const [isDirty, setIsDirty] = useState(false);
  const suppressRef = useRef(true); // 마운트 시 최초 1회(및 로드 직후 1회)는 무시

  useEffect(() => {
    if (suppressRef.current) {
      suppressRef.current = false;
      return;
    }
    setIsDirty(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const markLoaded = useCallback(() => {
    suppressRef.current = true;
  }, []);

  const markSaved = useCallback(() => {
    setIsDirty(false);
  }, []);

  return { isDirty, markLoaded, markSaved };
}
