import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { updateChurchIntroSection } from "@/services/churchIntroService";
import FloorGuide from "@/components/church/FloorGuide";
import { FloorTab } from "@/pages/Church/MobileChurch";
import ResponsivePreview from "@/components/admin/ResponsivePreview";
import SectionEditorLayout from "@/components/admin/SectionEditorLayout";
import ImageFormRows from "@/components/admin/ImageFormRows";
import { filterBlankRows } from "@/components/admin/repeatableRows";
import { useFormDirty } from "@/hooks/useFormDirty";

const FLOOR_FIELDS = [
  { key: "floor", placeholder: "층 (예: 2층)" },
  { key: "rooms", placeholder: "해당 층 시설 (쉼표로 구분)" },
  { key: "image", placeholder: "도면 이미지", type: "image", aspect: 4 / 3 },
];

export default function FloorGuideEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([rows]);

  useEffect(() => {
    if (!church.floorGuide) return;
    markLoaded();
    setRows(church.floorGuide);
  }, [church.floorGuide]);

  const cleanRows = filterBlankRows(rows, FLOOR_FIELDS).map((r) => ({
    ...r,
    image: r.image || null,
  }));

  async function handleSave() {
    setSaving(true);
    try {
      await updateChurchIntroSection("FLOOR_GUIDE", cleanRows);
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[FloorGuideEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionEditorLayout
      title="층별 안내"
      description="교회소개 > 층별 안내 탭에 노출됩니다. 위에서부터 입력한 순서대로 표시됩니다."
      overrides={{ floorGuide: cleanRows }}
      preview={<ResponsivePreview mobile={FloorTab} desktop={FloorGuide} />}
      isDirty={isDirty}
      actions={
        <>
          <button
            onClick={handleSave}
            disabled={saving}
            className="shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
          >
            {saving ? "저장 중..." : "저장"}
          </button>
        </>
      }
    >
      <div className="bg-white rounded-2xl border border-grey-2 p-6">
        <ImageFormRows
          rows={rows}
          onChange={setRows}
          fields={FLOOR_FIELDS}
          addLabel="층"
          emptyRow={{ floor: "", rooms: "", image: "" }}
        />
      </div>
    </SectionEditorLayout>
  );
}
