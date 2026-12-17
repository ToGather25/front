import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { updateChurchIntroSection } from "@/services/churchIntroService";
import Mission from "@/pages/Mission/Mission";
import SectionEditorLayout from "@/components/admin/SectionEditorLayout";
import RepeatableFieldRows from "@/components/admin/RepeatableFieldRows";
import { filterBlankRows } from "@/components/admin/repeatableRows";
import MemberPicker from "@/components/admin/common/MemberPicker";
import { useFormDirty } from "@/hooks/useFormDirty";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-body-3 font-bold text-grey-10 mb-5">{title}</h2>
      {children}
    </div>
  );
}

const ACTIVITY_FIELDS = [
  { key: "name", placeholder: "사역명" },
  { key: "schedule", placeholder: "일정 (예: 매주 토요일 오전 10:00)" },
  { key: "location", placeholder: "장소" },
];

export default function EvangelismEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [description, setDescription] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [leaderMemberId, setLeaderMemberId] = useState(null);
  const [leaderTel, setLeaderTel] = useState("");
  const [schedule, setSchedule] = useState("");
  const [activities, setActivities] = useState([]);
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([
    description,
    leaderName,
    leaderTel,
    schedule,
    activities,
  ]);

  useEffect(() => {
    const e = church.evangelism;
    if (!e) return;
    markLoaded();
    setDescription(e.description ?? "");
    setLeaderName(e.leader?.name ?? "");
    setLeaderMemberId(e.leader?.memberId ?? null);
    setLeaderTel(e.leader?.tel ?? "");
    setSchedule(e.schedule ?? "");
    setActivities(e.activities ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [church.evangelism]);

  function updateLeader(name, memberId, extras) {
    setLeaderName(name);
    setLeaderMemberId(memberId);
    if (extras?.phone) setLeaderTel(extras.phone);
  }

  const cleanActivities = filterBlankRows(activities, ACTIVITY_FIELDS);
  const content = {
    description,
    leader: { name: leaderName, memberId: leaderMemberId, tel: leaderTel },
    schedule,
    activities: cleanActivities,
  };

  async function handleSave() {
    setSaving(true);
    try {
      await updateChurchIntroSection("EVANGELISM", content);
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[EvangelismEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionEditorLayout
      title="전도회 소개"
      description="전도·선교 > 전도회 소개 탭에 노출됩니다."
      overrides={{ evangelism: content }}
      preview={<Mission />}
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
      <Card title="소개 · 회장 · 정기 일정">
        <div className="flex flex-col gap-4">
          <div>
            <label className={labelCls}>전도회 소개 (여러 줄 가능)</label>
            <textarea
              rows={4}
              className={inputCls}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <MemberPicker
                churchId={church.id}
                label="회장"
                value={leaderName}
                onChange={updateLeader}
              />
            </div>
            <div>
              <label className={labelCls}>회장 연락처</label>
              <input
                className={inputCls}
                value={leaderTel}
                onChange={(e) => setLeaderTel(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>정기 일정</label>
              <input
                className={inputCls}
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="예) 매주 토요일 오전 9:30 교회 로비 집결"
              />
            </div>
          </div>
        </div>
      </Card>

      <Card title="주요 사역">
        <RepeatableFieldRows
          rows={activities}
          onChange={setActivities}
          fields={ACTIVITY_FIELDS}
          addLabel="사역"
          emptyRow={{ name: "", schedule: "", location: "" }}
        />
      </Card>
    </SectionEditorLayout>
  );
}
