import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { updateChurchIntroSection } from "@/services/churchIntroService";
import Staff from "@/components/church/Staff";
import { StaffTab } from "@/pages/Church/MobileChurch";
import ResponsivePreview from "@/components/admin/ResponsivePreview";
import SectionEditorLayout from "@/components/admin/SectionEditorLayout";
import { filterBlankRows } from "@/components/admin/repeatableRows";
import ImageFormRows from "@/components/admin/ImageFormRows";
import ImageUploadField from "@/components/admin/ImageUploadField";
import MemberPicker from "@/components/admin/common/MemberPicker";
import { useFormDirty } from "@/hooks/useFormDirty";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

function Card({ title, children, description }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-body-3 font-bold text-grey-10 mb-1">{title}</h2>
      {description && <p className="text-body-5 text-grey-5 mb-4">{description}</p>}
      <div className={description ? "" : "mt-5"}>{children}</div>
    </div>
  );
}

const STAFF_FIELDS = [
  { key: "name", placeholder: "성함 (직함 포함)", type: "member", memberIdKey: "memberId" },
  { key: "role", placeholder: "역할/소개" },
  { key: "tel", placeholder: "연락처" },
  { key: "email", placeholder: "이메일" },
  { key: "education", placeholder: "학력 (간단히 한 줄)" },
  { key: "career", placeholder: "경력 (간단히 한 줄)" },
  { key: "image", placeholder: "사진", type: "image", aspect: 3 / 4 },
];

// 화면/저장 포맷은 담임목사와 같은 string[](배열, MobileChurch의 StaffCardMobile이 .map을
// 돌리는 형식)이지만, 여기서는 "간단히 한 줄"만 받아 폼에서는 문자열 하나로 다루고
// 불러올 때/저장할 때만 배열과 서로 변환한다.
function toSimpleLine(arr) {
  return (arr ?? [])[0] ?? "";
}
function toSimpleArray(line) {
  return line?.trim() ? [line.trim()] : [];
}

// reportImage: 전도·선교 > 선교지 소식 탭의 선교사 카드 배경 사진 — 인물 사진(image)과
// 별개로 둔다(카드가 가로로 넓은 박스라 인물 사진의 3:4 비율을 그대로 쓰면 어색하다).
const MISSIONARY_FIELDS = [
  { key: "name", placeholder: "성함", type: "member", memberIdKey: "memberId" },
  { key: "location", placeholder: "파송 지역/소속" },
  { key: "tel", placeholder: "연락처" },
  { key: "email", placeholder: "이메일" },
  { key: "image", placeholder: "인물 사진", type: "image", aspect: 3 / 4 },
  { key: "reportImage", placeholder: "선교지 소식 카드 배경 사진", type: "image", aspect: 16 / 9 },
];

const GROUPS = [
  { key: "clergy", label: "교역자 (부목사·전도사·간사)" },
  { key: "elders", label: "시무장로" },
  { key: "associateElders", label: "협동·사역장로" },
  { key: "retiredElders", label: "은퇴장로" },
];

export default function StaffEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [headPastor, setHeadPastor] = useState({
    name: "",
    memberId: null,
    tel: "",
    email: "",
    role: "",
    image: "",
    education: "",
    career: "",
  });
  const [groups, setGroups] = useState({
    clergy: [],
    elders: [],
    associateElders: [],
    retiredElders: [],
  });
  const [missionaries, setMissionaries] = useState([]);
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([headPastor, groups, missionaries]);

  useEffect(() => {
    const s = church.staff;
    if (!s) return;
    markLoaded();
    const hp = s.headPastor ?? {};
    setHeadPastor({
      name: hp.name ?? "",
      memberId: hp.memberId ?? null,
      tel: hp.tel ?? "",
      email: hp.email ?? "",
      role: hp.role ?? "",
      image: hp.image ?? "",
      education: (hp.education ?? []).join("\n"),
      career: (hp.career ?? []).join("\n"),
    });
    const toFormRow = (p) => ({
      ...p,
      education: toSimpleLine(p.education),
      career: toSimpleLine(p.career),
    });
    setGroups({
      clergy: (s.clergy ?? []).map(toFormRow),
      elders: (s.elders ?? []).map(toFormRow),
      associateElders: (s.associateElders ?? []).map(toFormRow),
      retiredElders: (s.retiredElders ?? []).map(toFormRow),
    });
    setMissionaries(s.missionaries ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [church.staff]);

  const cleanGroups = Object.fromEntries(
    GROUPS.map(({ key }) => [
      key,
      filterBlankRows(groups[key], STAFF_FIELDS).map((p) => ({
        ...p,
        education: toSimpleArray(p.education),
        career: toSimpleArray(p.career),
      })),
    ]),
  );
  const cleanMissionaries = filterBlankRows(missionaries, MISSIONARY_FIELDS);
  const cleanHeadPastor = {
    ...headPastor,
    image: headPastor.image || null,
    education: headPastor.education
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    career: headPastor.career
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
  };

  async function handleSave() {
    setSaving(true);
    try {
      await updateChurchIntroSection("STAFF", {
        filterTags: church.staff?.filterTags, // 현재 화면에 쓰이지 않는 값 — 그대로 보존
        headPastor: cleanHeadPastor,
        ...cleanGroups,
        missionaries: cleanMissionaries,
      });
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[StaffEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionEditorLayout
      title="섬기는 사람들"
      description="교회소개 > 섬기는 사람들 탭에 노출됩니다."
      overrides={{
        staff: {
          filterTags: church.staff?.filterTags,
          headPastor: cleanHeadPastor,
          ...cleanGroups,
          missionaries: cleanMissionaries,
        },
      }}
      preview={<ResponsivePreview mobile={StaffTab} desktop={Staff} />}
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
      <Card title="담임목사님">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <MemberPicker
              churchId={church.id}
              label="성함 (직함 포함)"
              value={headPastor.name}
              onChange={(name, memberId, extras) =>
                setHeadPastor((p) => ({
                  ...p,
                  name,
                  memberId,
                  ...(extras && { role: extras.role || p.role, tel: extras.phone || p.tel }),
                }))
              }
            />
          </div>
          <div>
            <label className={labelCls}>교회 내 역할/소개 한 줄</label>
            <input
              className={inputCls}
              value={headPastor.role}
              onChange={(e) => setHeadPastor((p) => ({ ...p, role: e.target.value }))}
            />
          </div>
          <div>
            <label className={labelCls}>연락처</label>
            <input
              className={inputCls}
              value={headPastor.tel}
              onChange={(e) => setHeadPastor((p) => ({ ...p, tel: e.target.value }))}
            />
          </div>
          <div>
            <label className={labelCls}>이메일</label>
            <input
              className={inputCls}
              value={headPastor.email}
              onChange={(e) => setHeadPastor((p) => ({ ...p, email: e.target.value }))}
            />
          </div>
          <div className="lg:col-span-2 flex flex-col lg:flex-row gap-6 items-start">
            <div className="w-60 shrink-0">
              <ImageUploadField
                id="head-pastor-image"
                label="담임 목사님 사진"
                value={headPastor.image}
                onChange={(url) => setHeadPastor((p) => ({ ...p, image: url }))}
                aspect={3 / 4}
              />
            </div>
            <div className="flex-1 flex flex-col gap-4 w-full">
              <div>
                <label className={labelCls}>학력 (줄바꿈으로 여러 줄)</label>
                <textarea
                  rows={5}
                  className={inputCls}
                  value={headPastor.education}
                  onChange={(e) => setHeadPastor((p) => ({ ...p, education: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelCls}>경력 (줄바꿈으로 여러 줄)</label>
                <textarea
                  rows={5}
                  className={inputCls}
                  value={headPastor.career}
                  onChange={(e) => setHeadPastor((p) => ({ ...p, career: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      {GROUPS.map(({ key, label }) => (
        <Card key={key} title={label}>
          <ImageFormRows
            churchId={church.id}
            rows={groups[key]}
            onChange={(rows) => setGroups((g) => ({ ...g, [key]: rows }))}
            fields={STAFF_FIELDS}
            addLabel={label}
            emptyRow={{
              name: "",
              memberId: null,
              role: "",
              tel: "",
              email: "",
              education: "",
              career: "",
              image: "",
            }}
          />
        </Card>
      ))}

      <Card title="파송 선교사">
        <ImageFormRows
          churchId={church.id}
          rows={missionaries}
          onChange={setMissionaries}
          fields={MISSIONARY_FIELDS}
          addLabel="파송 선교사"
          emptyRow={{
            name: "",
            memberId: null,
            location: "",
            tel: "",
            email: "",
            image: "",
            reportImage: "",
          }}
        />
      </Card>
    </SectionEditorLayout>
  );
}
