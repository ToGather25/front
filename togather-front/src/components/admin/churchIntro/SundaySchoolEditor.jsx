import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { updateChurchIntroSection } from "@/services/churchIntroService";
import { getAdminMenus } from "@/services/menuService";
import SundaySchool from "@/pages/SundaySchool/SundaySchool";
import SectionEditorLayout from "@/components/admin/SectionEditorLayout";
import ImageUploadField from "@/components/admin/ImageUploadField";
import MemberPicker from "@/components/admin/common/MemberPicker";
import BubbleLoader from "@/components/common/BubbleLoader";
import { useFormDirty } from "@/hooks/useFormDirty";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

function emptyDept(key) {
  return {
    key,
    ageRange: "",
    vision: "",
    description: "",
    worshipTime: "",
    worshipLocation: "",
    pastorName: "",
    pastorMemberId: null,
    pastorRole: "",
    pastorTel: "",
    pastorImage: "",
    activitiesText: "",
    bgImage: "",
  };
}

function toForm(dept) {
  return {
    key: dept.key ?? "",
    ageRange: dept.ageRange ?? "",
    vision: dept.vision ?? "",
    description: dept.description ?? "",
    worshipTime: dept.worship?.time ?? "",
    worshipLocation: dept.worship?.location ?? "",
    pastorName: dept.pastor?.name ?? "",
    pastorMemberId: dept.pastor?.memberId ?? null,
    pastorRole: dept.pastor?.role ?? "",
    pastorTel: dept.pastor?.tel ?? "",
    pastorImage: dept.pastor?.image ?? "",
    activitiesText: (dept.activities ?? []).join("\n"),
    bgImage: dept.bgImage ?? "",
  };
}

function toContent(form) {
  return {
    key: form.key,
    ageRange: form.ageRange,
    vision: form.vision,
    description: form.description,
    worship: { time: form.worshipTime, location: form.worshipLocation },
    pastor: {
      name: form.pastorName,
      memberId: form.pastorMemberId,
      role: form.pastorRole,
      tel: form.pastorTel,
      image: form.pastorImage || null,
    },
    activities: form.activitiesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    bgImage: form.bgImage || null,
  };
}

export default function SundaySchoolEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  // 부서 목록 자체는 메뉴 관리(church_menu)의 "주일학교" 하위 메뉴가 정한다 — 여기서는
  // 추가/삭제하지 않고 내용만 채운다. 숨긴 메뉴도 포함해서 보여줘야 해서(숨겼다고 그
  // 부서 콘텐츠를 못 보거나 잃어버리면 안 되므로) 공개용 church.nav가 아니라 관리자 전체
  // 트리(getAdminMenus)를 따로 조회한다.
  const { data: menuTree, loading: menuLoading } = useFetch(
    () => getAdminMenus(),
    [],
    null,
  );
  const [depts, setDepts] = useState([]);
  const [orphaned, setOrphaned] = useState([]); // 메뉴에서는 빠졌지만 기존 콘텐츠는 보존해야 하는 항목
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([depts, orphaned]);

  useEffect(() => {
    if (!menuTree) return;
    markLoaded();
    const schoolMenu = menuTree.find((item) => item.label === "주일학교");
    const deptKeys = (schoolMenu?.children ?? []).map((c) => c.label);
    const existing = new Map(
      (church.sundaySchool ?? []).map((d) => [d.key, d]),
    );

    setDepts(
      deptKeys.map((key) => toForm(existing.get(key) ?? emptyDept(key))),
    );
    setOrphaned(
      (church.sundaySchool ?? []).filter((d) => !deptKeys.includes(d.key)),
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [menuTree, church.sundaySchool]);

  function update(i, field, value) {
    setDepts((prev) =>
      prev.map((d, idx) => (idx === i ? { ...d, [field]: value } : d)),
    );
  }

  function updatePastor(i, name, memberId, extras) {
    setDepts((prev) =>
      prev.map((d, idx) =>
        idx === i
          ? {
              ...d,
              pastorName: name,
              pastorMemberId: memberId,
              ...(extras && {
                pastorRole: extras.role || d.pastorRole,
                pastorTel: extras.phone || d.pastorTel,
                pastorImage: extras.photoUrl || d.pastorImage,
              }),
            }
          : d,
      ),
    );
  }

  // 메뉴에 없어진(숨긴 게 아니라 아예 빠진) 기존 부서 콘텐츠는 화면에 보이지 않아도
  // 저장할 때 그대로 유지한다 — 메뉴 재구성 전까지 데이터를 잃지 않기 위함.
  const cleanDepts = [...depts.map(toContent), ...orphaned];

  async function handleSave() {
    setSaving(true);
    try {
      await updateChurchIntroSection("SUNDAY_SCHOOL", cleanDepts);
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[SundaySchoolEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionEditorLayout
      title="주일학교"
      description="주일학교 탭에 부서별로 노출됩니다. 부서 자체의 추가·삭제는 메뉴 관리 > 주일학교 하위 메뉴에서 합니다."
      overrides={{ sundaySchool: cleanDepts }}
      preview={<SundaySchool />}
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
      {menuLoading ? (
        <div className="flex justify-center py-8">
          <BubbleLoader size="sm" />
        </div>
      ) : depts.length === 0 ? (
        <p className="text-body-5 text-grey-5 py-4">
          메뉴 관리 &gt; 주일학교 하위 메뉴가 없습니다. 먼저 메뉴를 등록해
          주세요.
        </p>
      ) : (
        depts.map((d, i) => (
          <div
            key={d.key}
            className="bg-white rounded-2xl border border-grey-2 p-6"
          >
            <h2 className="text-body-3 font-bold text-grey-10 mb-5">{d.key}</h2>
            <div className="flex flex-col gap-4">
              <ImageUploadField
                id={`sunday-school-bg-${i}`}
                label="상단 배경 이미지"
                value={d.bgImage}
                onChange={(url) => update(i, "bgImage", url)}
                aspect={21 / 9}
                wide
              />
              <div className="max-w-[var(--size-280)]">
                <label className={labelCls}>연령대</label>
                <input
                  className={inputCls}
                  value={d.ageRange}
                  onChange={(e) => update(i, "ageRange", e.target.value)}
                  placeholder="예) 만 4–7세"
                />
              </div>
              <div>
                <label className={labelCls}>한 줄 비전</label>
                <input
                  className={inputCls}
                  value={d.vision}
                  onChange={(e) => update(i, "vision", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>소개 (여러 줄 가능)</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={d.description}
                  onChange={(e) => update(i, "description", e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>예배 시간</label>
                  <input
                    className={inputCls}
                    value={d.worshipTime}
                    onChange={(e) => update(i, "worshipTime", e.target.value)}
                    placeholder="예) 주일 오전 11:00"
                  />
                </div>
                <div>
                  <label className={labelCls}>예배 장소</label>
                  <input
                    className={inputCls}
                    value={d.worshipLocation}
                    onChange={(e) =>
                      update(i, "worshipLocation", e.target.value)
                    }
                    placeholder="예) 유치부실 (2층)"
                  />
                </div>
              </div>
              <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 lg:items-start">
                <div className="w-40 shrink-0">
                  <ImageUploadField
                    id={`sunday-school-pastor-image-${i}`}
                    label="담당 교역자 사진"
                    value={d.pastorImage}
                    onChange={(url) => update(i, "pastorImage", url)}
                    aspect={3 / 4}
                  />
                </div>
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <MemberPicker
                      churchId={church.id}
                      label="담당 교역자 성함"
                      value={d.pastorName}
                      onChange={(name, memberId, extras) =>
                        updatePastor(i, name, memberId, extras)
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>직함</label>
                    <input
                      className={inputCls}
                      value={d.pastorRole}
                      onChange={(e) => update(i, "pastorRole", e.target.value)}
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className={labelCls}>연락처</label>
                    <input
                      className={inputCls}
                      value={d.pastorTel}
                      onChange={(e) => update(i, "pastorTel", e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className={labelCls}>
                  주요 활동 (줄바꿈으로 여러 개)
                </label>
                <textarea
                  rows={4}
                  className={inputCls}
                  value={d.activitiesText}
                  onChange={(e) => update(i, "activitiesText", e.target.value)}
                  placeholder={"주일 예배\nVBS (여름성경학교)"}
                  aria-label={`${d.key} 주요 활동`}
                />
              </div>
            </div>
          </div>
        ))
      )}
    </SectionEditorLayout>
  );
}
