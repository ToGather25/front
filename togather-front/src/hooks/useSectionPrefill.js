import { useFetch } from "./useFetch";

/**
 * 주보 섹션 에디터(admin/jubo/*SectionEditor) 공용 프리필 훅.
 *
 * 편집 중인 초안에 이 섹션이 이미 저장된 적 있으면(draftValue가 undefined가 아님) 그
 * 내용을 그대로 쓴다 — 공개 "최신 발행본" 조회를 하지 않는다(운영에 발행본이 없으면
 * 그 조회가 404라 초안 내용이 빈 값으로 덮일 뻔했던 문제). 아직 한 번도 저장 안 한
 * 섹션(새로 만든 호)일 때만 직전 발행본에서 시작 템플릿을 가져온다.
 *
 * @param {() => Promise<any>} fetchPublic - 직전 발행본 조회(getWorshipServices 등)
 * @param {any} draftValue - draft?.sections?.[TYPE], 키가 없으면 undefined
 * @param {any[]} deps - fetchPublic이 참조하는 의존성(보통 [churchId])
 */
export function useSectionPrefill(fetchPublic, draftValue, deps) {
  const hasDraft = draftValue !== undefined;
  const { data, loading, error } = useFetch(
    () => (hasDraft ? Promise.resolve(null) : fetchPublic()),
    [...deps, hasDraft],
    null,
  );
  return hasDraft ? { data: draftValue, loading: false, error: null } : { data, loading, error };
}
