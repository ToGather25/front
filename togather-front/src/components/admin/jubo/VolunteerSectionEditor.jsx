import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import BubbleLoader from "@/components/common/BubbleLoader";
import MemberPicker from "@/components/admin/common/MemberPicker";
import { useSectionPrefill } from "@/hooks/useSectionPrefill";
import { getVolunteer } from "@/services/juboService";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary transition-colors";

const VolunteerSectionEditor = forwardRef(function VolunteerSectionEditor(
  { churchId, onPrefillError, initialSections },
  ref,
) {
  const {
    data: initial,
    loading: prefillLoading,
    error: prefillError,
  } = useSectionPrefill(() => getVolunteer(churchId), initialSections?.VOLUNTEER, [churchId]);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    if (prefillError) onPrefillError?.();
  }, [prefillError, onPrefillError]);

  useEffect(() => {
    if (initial) setRows(initial);
  }, [initial]);

  function updateRow(index, field, value) {
    setRows((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function updateRowMember(index, field, memberIdField, name, memberId) {
    setRows((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: name, [memberIdField]: memberId };
      return next;
    });
  }

  function addRow() {
    setRows((prev) => [...prev, { role: "", part1: "", part2: "" }]);
  }

  function removeRow(index) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  useImperativeHandle(ref, () => ({ getDraft: () => ({ VOLUNTEER: rows }) }));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-body-3 font-bold text-grey-10">봉사 안내</h3>
        <button onClick={addRow} className="text-caption text-primary font-semibold" type="button">
          + 행 추가
        </button>
      </div>
      {prefillLoading && (
        <div className="flex justify-center py-2">
          <BubbleLoader size="sm" />
        </div>
      )}
      <div className="flex flex-col gap-2 mb-4">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-col gap-2 border border-grey-2 rounded-xl p-3">
            <div className="flex items-center gap-2">
              <input
                className={`${inputCls} flex-1`}
                placeholder="구분 (예: 대표기도)"
                aria-label="구분"
                value={row.role}
                onChange={(e) => updateRow(i, "role", e.target.value)}
              />
              <button
                onClick={() => removeRow(i)}
                className="shrink-0 text-caption text-grey-5 hover:text-red-500"
                type="button"
              >
                삭제
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <MemberPicker
                churchId={churchId}
                label="1부 담당"
                value={row.part1}
                onChange={(name, memberId) =>
                  updateRowMember(i, "part1", "part1MemberId", name, memberId)
                }
              />
              <MemberPicker
                churchId={churchId}
                label="2부 담당"
                value={row.part2}
                onChange={(name, memberId) =>
                  updateRowMember(i, "part2", "part2MemberId", name, memberId)
                }
              />
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-caption text-grey-5">등록된 항목이 없습니다.</p>}
      </div>
    </div>
  );
});

export default VolunteerSectionEditor;
