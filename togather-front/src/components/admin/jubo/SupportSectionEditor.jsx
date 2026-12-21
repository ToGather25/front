import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import BubbleLoader from "@/components/common/BubbleLoader";
import { useSectionPrefill } from "@/hooks/useSectionPrefill";
import { getSupport } from "@/services/juboService";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary transition-colors";

const SupportSectionEditor = forwardRef(function SupportSectionEditor(
  { churchId, onPrefillError, initialSections },
  ref,
) {
  const {
    data: initial,
    loading: prefillLoading,
    error: prefillError,
  } = useSectionPrefill(() => getSupport(churchId), initialSections?.SUPPORT, [churchId]);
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

  function addRow() {
    setRows((prev) => [...prev, { organization: "", target: "", region: "" }]);
  }

  function removeRow(index) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  useImperativeHandle(ref, () => ({ getDraft: () => ({ SUPPORT: rows }) }));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-body-3 font-bold text-grey-10">후원 안내</h3>
        <button onClick={addRow} className="text-caption text-primary font-semibold" type="button">
          + 행 추가
        </button>
      </div>
      {prefillLoading && <div className="flex justify-center py-2"><BubbleLoader size="sm" /></div>}
      <div className="flex flex-col gap-2 mb-4">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-col lg:flex-row lg:items-center gap-2 border border-grey-2 rounded-xl p-2.5 lg:border-0 lg:p-0">
            <input
              className={inputCls}
              placeholder="기관 (예: 베트남 | 호치민)"
              aria-label="기관"
              value={row.organization}
              onChange={(e) => updateRow(i, "organization", e.target.value)}
            />
            <input
              className={inputCls}
              placeholder="대상 (예: 선교사님 성함)"
              aria-label="대상"
              value={row.target}
              onChange={(e) => updateRow(i, "target", e.target.value)}
            />
            <input
              className={inputCls}
              placeholder="후원구역"
              aria-label="후원구역"
              value={row.region}
              onChange={(e) => updateRow(i, "region", e.target.value)}
            />
            <button
              onClick={() => removeRow(i)}
              className="shrink-0 self-end lg:self-auto text-caption text-grey-5 hover:text-red-500"
              type="button"
            >
              삭제
            </button>
          </div>
        ))}
        {rows.length === 0 && <p className="text-caption text-grey-5">등록된 항목이 없습니다.</p>}
      </div>
    </div>
  );
});

export default SupportSectionEditor;
