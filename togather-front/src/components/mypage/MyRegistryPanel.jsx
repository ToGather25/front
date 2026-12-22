import { useEffect, useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { registryApi as api } from "@/services/registryService";
import { getMyPendingDeptChangeRequest, requestDeptChange } from "@/services/myPageService";
import MemberNameLink from "@/components/common/MemberNameLink";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import { ReadonlyField, StatusBadge } from "./shared";

/** 마지막 글자 받침 유무로 "로/으로" 조사를 고른다(받침 없거나 ㄹ받침이면 "로"). */
function josaRo(word) {
  const code = word?.charCodeAt(word.length - 1) - 0xac00;
  if (!(code >= 0 && code <= 11171)) return "로";
  const batchim = code % 28;
  return batchim === 0 || batchim === 8 ? "로" : "으로";
}

const card = "bg-white border border-bluegrey-2 md:border-grey-3 rounded-xl md:rounded-2xl p-4 md:p-8";
const sectionTitle = "text-body-3 md:text-sub-tit-4 font-bold text-grey-11 mb-3.5 md:mb-6";
const fieldInput =
  "w-full min-h-11 border border-grey-4 rounded-lg px-4 py-3 text-body-4 text-grey-10 bg-white outline-none focus:border-primary transition-colors disabled:opacity-50 disabled:bg-grey-1";
const primaryBtn =
  "px-4 py-2 text-body-5 md:px-5 md:py-2.5 md:text-body-4 rounded-lg bg-primary text-white font-semibold disabled:opacity-50 hover:bg-blue-8 transition-colors";
const secondaryBtn =
  "px-4 py-2 text-body-5 md:px-5 md:py-2.5 md:text-body-4 rounded-lg border border-grey-4 text-grey-8 font-medium hover:bg-grey-1 transition-colors disabled:opacity-50";
const STATUS_LABELS = { PENDING: "승인 대기", APPROVED: "승인", REJECTED: "반려" };
const CHANGE_FIELD_LABELS = {
  phone: "연락처",
  address: "주소",
  photoUrl: "사진 주소",
  vehicleNumbers: "차량번호",
  maritalStatus: "결혼 여부",
};

export default function MyRegistryPanel({ onNavigateInfo }) {
  const { church } = useChurch();
  const pushToast = useToast();
  const request = useFetch(() => Promise.all([api.me(), api.myChanges()]), [], null);
  // 부서/직책 변경 신청은 교적부 self-service API(SELF_FIELDS)에 role/region/department가
  // 없어 받지 못한다 — 기존 /my/dept-change-requests 엔드포인트를 그대로 쓴다. 다만 자유
  // 입력 대신 실제 구역/부서/봉사 중에서 고르도록 활성 소속 목록만 따로 불러온다.
  const { data: affiliationOptions } = useFetch(api.myAffiliations, [], []);
  const {
    data: pendingDeptRequest,
    loading: pendingDeptLoading,
    refetch: refetchPendingDept,
  } = useFetch(() => getMyPendingDeptChangeRequest(), [church.id], null);
  const [deptChangeMode, setDeptChangeMode] = useState(false);
  const [deptForm, setDeptForm] = useState({ district: "", department: "", services: [] });
  const [deptSubmitting, setDeptSubmitting] = useState(false);
  const [form, setForm] = useState({}),
    [visibility, setVisibility] = useState({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(null);
  useEffect(() => {
    if (!request.data) return;
    const me = request.data[0];
    setForm({
      phone: me.phone || "",
      address: me.address || "",
      vehicleNumbers: (me.vehicleNumbers || []).join(", "),
      maritalStatus: me.maritalStatus || "",
    });
    setVisibility({
      phonePublic: me.phonePublic ?? me.directoryDefaults?.phonePublicDefault ?? false,
      addressPublic: me.addressPublic ?? me.directoryDefaults?.addressPublicDefault ?? false,
      photoPublic: me.photoPublic ?? me.directoryDefaults?.photoPublicDefault ?? false,
    });
    setHydrated(request.data);
  }, [request.data]);
  async function run(action, message) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      await request.refetch();
      setNotice(message);
    } catch (e) {
      setError(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function handleSubmitDeptChange() {
    setDeptSubmitting(true);
    try {
      await requestDeptChange({
        region: deptForm.district,
        department: deptForm.department,
        smallGroup: deptForm.services.join(", "),
      });
      pushToast("변경 신청이 접수되었습니다. 관리자 승인 후 반영됩니다.", "success");
      setDeptChangeMode(false);
      refetchPendingDept();
    } catch (err) {
      console.error("[MyRegistryPanel] 부서/직책 변경 신청 실패:", err);
      const message =
        err?.response?.data?.code === "MB005"
          ? "이미 처리 대기 중인 변경 신청이 있습니다."
          : "변경 신청에 실패했습니다. 잠시 후 다시 시도해 주세요.";
      pushToast(message, "error");
    } finally {
      setDeptSubmitting(false);
    }
  }
  if (request.loading || (request.data && hydrated !== request.data))
    return (
      <section role="status" aria-label="교적 정보를 불러오는 중입니다." className={`${card} flex justify-center py-16`}>
        <BubbleLoader size="sm" />
      </section>
    );
  if (request.error || !request.data)
    return (
      <section className={card}>
        <p role="alert" className="text-body-4 text-red-7 mb-3">
          교적 정보를 불러오지 못했습니다. 교적 연결 상태를 교회에 확인해 주세요.
        </p>
        <button type="button" onClick={request.refetch} className={secondaryBtn}>
          다시 시도
        </button>
      </section>
    );
  const me = request.data[0],
    changes = request.data[1],
    pending = changes.some((r) => r.status === "PENDING"),
    serviceNames =
      (me.affiliations || [])
        .filter((a) => a.type === "SERVICE")
        .map((a) => a.name)
        .join(", ") || "-";
  async function submit(event) {
    event.preventDefault();
    const next = {
      phone: form.phone.replace(/[^0-9]/g, ""),
      address: form.address || null,
      vehicleNumbers: form.vehicleNumbers
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
      maritalStatus: form.maritalStatus || null,
    };
    const patch = Object.fromEntries(
      Object.entries(next).filter(
        ([key, value]) => JSON.stringify(value) !== JSON.stringify(me[key] ?? null),
      ),
    );
    if (!Object.keys(patch).length) {
      setNotice("변경한 내용이 없습니다.");
      return;
    }
    await run(
      () => api.requestChange(patch),
      "수정 요청을 제출했습니다. 승인 전까지 현재 교적이 유지됩니다.",
    );
  }
  return (
    <div className="space-y-4 md:space-y-5">
      <section className={card}>
        {!deptChangeMode ? (
          <>
            <div className="flex items-center justify-between mb-3.5 md:mb-6">
              <h2 className="text-body-3 md:text-sub-tit-4 font-bold text-grey-11">내 교적</h2>
              {!pendingDeptLoading &&
                (pendingDeptRequest ? (
                  <span className="text-body-5 text-grey-5">검토 중</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDeptForm({
                        district: me.region || "",
                        department: me.department || "",
                        services: (me.affiliations || [])
                          .filter((a) => a.type === "SERVICE")
                          .map((a) => a.name),
                      });
                      setDeptChangeMode(true);
                    }}
                    className="text-body-5 text-primary hover:underline"
                  >
                    변경 신청하기
                  </button>
                ))}
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadonlyField label="직분" value={me.role || "-"} note="※ 사무실 문의로 변경 가능합니다." />
                <ReadonlyField label="소속 부서" value={me.department || "-"} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadonlyField label="구역" value={me.region || "-"} />
                <ReadonlyField label="봉사" value={serviceNames} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadonlyField label="생년월일" value={me.birthDate || "미입력"} />
                <ReadonlyField label="세례/입교일" value={me.baptismDate || "미입력"} />
              </div>
            </div>
            {pendingDeptRequest && (
              <div className="mt-4 rounded-xl bg-blue-1 px-4 py-3 text-body-5 text-primary">
                구역 {pendingDeptRequest.requestedRegion || "-"} / 부서{" "}
                {pendingDeptRequest.requestedDepartment || "-"} / 봉사{" "}
                {pendingDeptRequest.requestedSmallGroup || "-"}
                {josaRo(pendingDeptRequest.requestedSmallGroup || "-")} 변경 신청을 검토 중입니다.
              </div>
            )}
            <p className="text-body-5 text-grey-6 mt-3">
              ※ 이름, 생년월일, 직분, 세례 정보는 관리자에게 문의하여 변경 가능합니다.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-body-3 md:text-sub-tit-4 font-bold text-grey-11 mb-3.5 md:mb-6">
              부서 / 직책 변경 신청
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-body-5 text-grey-7 mb-1">소속 부서</span>
                  <select
                    className={fieldInput}
                    value={deptForm.department}
                    onChange={(e) => setDeptForm({ ...deptForm, department: e.target.value })}
                  >
                    <option value="">선택 안 함</option>
                    {affiliationOptions
                      .filter((a) => a.type === "DEPARTMENT")
                      .map((a) => (
                        <option key={a.id} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block">
                  <span className="block text-body-5 text-grey-7 mb-1">구역</span>
                  <select
                    className={fieldInput}
                    value={deptForm.district}
                    onChange={(e) => setDeptForm({ ...deptForm, district: e.target.value })}
                  >
                    <option value="">선택 안 함</option>
                    {affiliationOptions
                      .filter((a) => a.type === "DISTRICT")
                      .map((a) => (
                        <option key={a.id} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              <fieldset>
                <legend className="text-body-5 text-grey-7 mb-1.5">봉사 (복수 선택)</legend>
                <div className="flex flex-wrap gap-4">
                  {affiliationOptions
                    .filter((a) => a.type === "SERVICE")
                    .map((a) => (
                      <label
                        key={a.id}
                        className="flex items-center gap-2 text-body-4 text-grey-8 cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          className="w-4 h-4 md:w-5 md:h-5 accent-primary"
                          checked={deptForm.services.includes(a.name)}
                          onChange={(e) =>
                            setDeptForm((f) => ({
                              ...f,
                              services: e.target.checked
                                ? [...f.services, a.name]
                                : f.services.filter((v) => v !== a.name),
                            }))
                          }
                        />
                        {a.name}
                      </label>
                    ))}
                </div>
              </fieldset>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeptChangeMode(false)}
                disabled={deptSubmitting}
                className={secondaryBtn}
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleSubmitDeptChange}
                disabled={deptSubmitting}
                className={primaryBtn}
              >
                {deptSubmitting ? "신청 중..." : "신청하기"}
              </button>
            </div>
          </>
        )}
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>가족 정보</h2>
        {me.family ? (
          <div className="border border-grey-3 rounded-lg bg-bluegrey-1 divide-y divide-grey-2">
            {me.family.members.map((m) => (
              <div key={m.memberId} className="flex items-center justify-between px-4 py-2.5">
                <MemberNameLink
                  memberId={m.memberId}
                  name={m.name}
                  className="text-body-5 font-semibold text-primary hover:underline"
                />
                <span className="text-body-6 text-grey-5">{m.relationship}</span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            message="연결된 가족이 없습니다. 교회 관리자에게 문의해 주세요."
            className="border-none min-h-0 py-3"
          />
        )}
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>교적 수정 요청</h2>
        {pending && (
          <p role="status" className="text-body-5 text-primary bg-blue-1 rounded-lg px-3.5 py-2.5 mb-4">
            검토 중인 요청이 있습니다. 처리 후 새 요청을 제출할 수 있습니다.
          </p>
        )}
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ["phone", "연락처"],
              ["address", "주소"],
              ["vehicleNumbers", "차량번호(쉼표로 구분)"],
            ].map(([key, label]) => (
              <label key={key} className="block">
                <span className="block text-body-5 text-grey-7 mb-1">{label}</span>
                <input
                  className={fieldInput}
                  value={form[key] || ""}
                  disabled={pending}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </label>
            ))}
            <label className="block">
              <span className="block text-body-5 text-grey-7 mb-1">결혼 여부</span>
              <select
                className={fieldInput}
                value={form.maritalStatus || ""}
                disabled={pending}
                onChange={(e) => setForm((f) => ({ ...f, maritalStatus: e.target.value }))}
              >
                <option value="">미입력</option>
                <option value="SINGLE">미혼</option>
                <option value="MARRIED">기혼</option>
                <option value="OTHER">기타</option>
              </select>
            </label>
          </div>
          <p className="text-body-5 text-grey-6">
            사진은{" "}
            <button type="button" onClick={onNavigateInfo} className="font-semibold text-grey-9 underline">
              내 정보
            </button>
            에서 변경할 수 있습니다.
          </p>
          <div className="flex justify-end">
            <button type="submit" className={primaryBtn} disabled={busy || pending}>
              수정 요청 제출
            </button>
          </div>
        </form>
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>교적부 공개 설정</h2>
        <p className="text-body-5 text-grey-6 mb-3">
          교회 등록 교인에게 공개할 항목을 선택합니다.
        </p>
        <div className="flex flex-wrap gap-4 mb-4">
          {[
            ["phonePublic", "연락처"],
            ["addressPublic", "주소(동·읍·면)"],
            ["photoPublic", "사진"],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-body-4 text-grey-8 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 md:w-5 md:h-5 accent-primary"
                checked={!!visibility[key]}
                onChange={(e) => setVisibility((v) => ({ ...v, [key]: e.target.checked }))}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            className={secondaryBtn}
            disabled={busy}
            onClick={() => run(() => api.visibility(visibility), "공개 설정을 저장했습니다.")}
          >
            공개 설정 저장
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>수정 요청 내역</h2>
        {changes.length ? (
          <div className="space-y-2.5">
            {changes.map((r) => (
              <div key={r.id} className="bg-bluegrey-1 rounded-xl p-4">
                <div className="flex items-center justify-between gap-3 mb-1">
                  <span className="text-body-6 text-grey-5">
                    {new Date(r.requestedAt).toLocaleString("ko-KR")}
                  </span>
                  <StatusBadge status={STATUS_LABELS[r.status] ?? r.status} />
                </div>
                <p className="text-body-5 text-grey-8">
                  {Object.keys(r.changes)
                    .map((k) => CHANGE_FIELD_LABELS[k] || k)
                    .join(", ")}
                </p>
                {r.rejectReason && (
                  <p className="text-body-5 text-red-7 mt-1">반려 사유: {r.rejectReason}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState message="수정 요청 내역이 없습니다." className="border-none min-h-0 py-3" />
        )}
      </section>

      {error && (
        <p role="alert" className="text-body-5 text-red-7 bg-red-50 rounded-lg px-4 py-3">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-body-5 text-primary bg-blue-1 rounded-lg px-4 py-3">
          {notice}
        </p>
      )}
    </div>
  );
}
