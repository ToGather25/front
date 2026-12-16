import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import BubbleLoader from "@/components/common/BubbleLoader";
import MemberPicker from "@/components/admin/common/MemberPicker";
import { useSectionPrefill } from "@/hooks/useSectionPrefill";
import { getMinisters, normalizeMinisterGroups } from "@/services/juboService";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary transition-colors";

const MinistersSectionEditor = forwardRef(function MinistersSectionEditor(
  { churchId, onPrefillError, initialSections },
  ref,
) {
  const {
    data: initial,
    loading: prefillLoading,
    error: prefillError,
  } = useSectionPrefill(() => getMinisters(churchId), initialSections?.MINISTERS, [churchId]);
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    if (prefillError) onPrefillError?.();
  }, [prefillError, onPrefillError]);

  useEffect(() => {
    // useSectionPrefill이 draft 경로일 때는 sectionTransforms를 안 거친 원본을 그대로
    // 주므로(아직 레거시 "역할 | 이름" 문자열일 수 있음), 여기서도 같은 정규화를 거친다.
    if (initial) setGroups(normalizeMinisterGroups(initial));
  }, [initial]);

  function addGroup() {
    setGroups((prev) => [...prev, { title: "", items: [{ role: "", name: "", memberId: null }] }]);
  }

  function updateGroupTitle(gi, value) {
    setGroups((prev) => {
      const next = [...prev];
      next[gi] = { ...next[gi], title: value };
      return next;
    });
  }

  function removeGroup(gi) {
    setGroups((prev) => prev.filter((_, i) => i !== gi));
  }

  function addItem(gi) {
    setGroups((prev) => {
      const next = [...prev];
      next[gi] = {
        ...next[gi],
        items: [...next[gi].items, { role: "", name: "", memberId: null }],
      };
      return next;
    });
  }

  function updateItemRole(gi, ii, role) {
    setGroups((prev) => {
      const next = [...prev];
      const items = [...next[gi].items];
      items[ii] = { ...items[ii], role };
      next[gi] = { ...next[gi], items };
      return next;
    });
  }

  function updateItemMember(gi, ii, name, memberId, extras) {
    setGroups((prev) => {
      const next = [...prev];
      const items = [...next[gi].items];
      const prevItem = items[ii];
      items[ii] = {
        ...prevItem,
        name,
        memberId,
        // 역할 칸은 "담임목사"처럼 이 화면 전용으로 직접 지어 붙이는 라벨이라 이미
        // 값이 있으면 덮어쓰지 않고, 비어 있을 때만 교적부 직분으로 채운다.
        ...(extras?.role && !prevItem.role && { role: extras.role }),
      };
      next[gi] = { ...next[gi], items };
      return next;
    });
  }

  function removeItem(gi, ii) {
    setGroups((prev) => {
      const next = [...prev];
      next[gi] = { ...next[gi], items: next[gi].items.filter((_, i) => i !== ii) };
      return next;
    });
  }

  useImperativeHandle(ref, () => ({ getDraft: () => ({ MINISTERS: groups }) }));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-body-3 font-bold text-grey-10">섬기는 분들</h3>
        <button
          onClick={addGroup}
          className="text-caption text-primary font-semibold"
          type="button"
        >
          + 항목 추가
        </button>
      </div>
      {prefillLoading && (
        <div className="flex justify-center py-2">
          <BubbleLoader size="sm" />
        </div>
      )}
      <div className="flex flex-col gap-4 mb-4">
        {groups.map((group, gi) => (
          <div key={gi} className="border border-grey-2 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <input
                className={inputCls}
                placeholder="제목 (예: 교역자)"
                aria-label="제목"
                value={group.title}
                onChange={(e) => updateGroupTitle(gi, e.target.value)}
              />
              <button
                onClick={() => removeGroup(gi)}
                className="shrink-0 text-caption text-grey-5 hover:text-red-500"
                type="button"
              >
                항목 삭제
              </button>
            </div>
            <div className="flex flex-col gap-2 pl-2">
              {group.items.map((item, ii) => (
                <div key={ii} className="flex flex-col gap-2 border border-grey-2 rounded-lg p-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      className={`${inputCls} flex-1`}
                      placeholder="역할 (예: 담임목사)"
                      aria-label="역할"
                      value={item.role}
                      onChange={(e) => updateItemRole(gi, ii, e.target.value)}
                    />
                    <button
                      onClick={() => removeItem(gi, ii)}
                      className="shrink-0 text-caption text-grey-5 hover:text-red-500"
                      type="button"
                    >
                      삭제
                    </button>
                  </div>
                  <MemberPicker
                    churchId={churchId}
                    label="이름"
                    value={item.name}
                    onChange={(name, memberId, extras) =>
                      updateItemMember(gi, ii, name, memberId, extras)
                    }
                  />
                </div>
              ))}
              <button
                onClick={() => addItem(gi)}
                className="self-start text-caption text-primary"
                type="button"
              >
                + 세부 항목 추가
              </button>
            </div>
          </div>
        ))}
        {groups.length === 0 && <p className="text-caption text-grey-5">등록된 항목이 없습니다.</p>}
      </div>
    </div>
  );
});

export default MinistersSectionEditor;
