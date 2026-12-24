import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useFetch } from "@/hooks/useFetch";
import { useChurch } from "@/contexts/ChurchContext";
import { useAuth } from "@/contexts/auth";
import MemberNameLink from "@/components/common/MemberNameLink";
import MemberPicker from "@/components/admin/common/MemberPicker";
import BubbleLoader from "@/components/common/BubbleLoader";
import NumberedPagination from "@/components/common/NumberedPagination";
import ImageUploadField from "@/components/admin/ImageUploadField";
import ModalBackButton from "@/components/admin/common/ModalBackButton";
import KakaoAddressSearchModal from "@/components/admin/KakaoAddressSearchModal";
import { useToast } from "@/contexts/ToastContext";
import {
  registryApi as api,
  memberChangeRequestApi,
  downloadRegistryFile,
} from "@/services/registryService";
import { josaI } from "@/utils/korean";
import IcoClose from "@/assets/web-icon/popup-close.svg";
import Disclosure from "@/components/admin/common/Disclosure";

const input =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 bg-white text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const button =
  "rounded-xl bg-primary text-white px-4 py-2 md:px-5 md:py-2.5 text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors";
const secondary =
  "rounded-xl border border-grey-3 bg-white text-grey-7 px-4 py-2 md:px-5 md:py-2.5 text-body-5 md:text-body-4 font-medium hover:border-primary hover:text-primary disabled:opacity-50 transition-colors";
const smallSecondary =
  "rounded-lg border border-grey-3 bg-white text-grey-7 px-2.5 py-1 text-body-5 font-medium hover:border-primary hover:text-primary disabled:opacity-50 transition-colors";
const types = {
  POSITION: "직분",
  DISTRICT: "구역",
  DEPARTMENT: "부서",
  SERVICE: "봉사",
};

/** 거주지 주소 입력칸 오른쪽의 돋보기 핀 — 누르면 카카오맵 주소 검색 팝업이 열린다
 * (church/churchIntro의 DirectionEditor/ShuttleEditor와 같은 아이콘). 직접 타이핑도
 * 여전히 되고, 검색은 보조 수단이다. */
function PinSearchIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
      />
      <circle cx="12" cy="10.5" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const FAMILY_RELATIONSHIPS = [
  "배우자",
  "자녀",
  "부모",
  "형제자매",
  "조부모",
  "손자녀",
  "기타",
];
const MEMBERS_PAGE_SIZE = 20;
/** "01012345678" → "010-1234-5678" (전화번호가 저장된 형식 그대로인 11자리 숫자만
 * 대상 — 이미 형식이 다르거나 자릿수가 다르면 원본을 그대로 보여준다). */
function formatPhone(phone) {
  const digits = (phone ?? "").replace(/[^0-9]/g, "");
  if (digits.length !== 11) return phone;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}
const errorText = (error) =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.message ||
  "처리하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.";
function Field({ label, children, className = "" }) {
  return (
    <label
      className={`flex flex-col gap-2 text-body-5 md:text-body-4 font-semibold text-grey-7 ${className}`}
    >
      {label}
      {children}
    </label>
  );
}
function Message({ error, children }) {
  return (
    <p
      role={error ? "alert" : "status"}
      className={`text-body-5 md:text-body-4 py-2 ${error ? "text-red-7" : "text-grey-6"}`}
    >
      {children}
    </p>
  );
}
function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}
function Loaded({ request, children }) {
  if (request.loading)
    return (
      <div className="bg-white rounded-2xl border border-grey-2 flex justify-center py-16">
        <BubbleLoader size="sm" />
      </div>
    );
  if (request.error)
    return (
      <div className="bg-white rounded-2xl border border-grey-2 py-16 flex flex-col items-center gap-3 text-grey-5 text-body-5 md:text-body-3">
        <p>정보를 불러오지 못했습니다.</p>
        <button className={secondary} onClick={request.refetch}>
          다시 시도
        </button>
      </div>
    );
  return children;
}
function JsonValue({ value }) {
  return (
    <span className="break-words">
      {value == null || value === ""
        ? "미입력"
        : Array.isArray(value)
          ? value.join(", ")
          : String(value)}
    </span>
  );
}

const historyLabels = {
  ...Object.fromEntries([
    ["name", "이름"],
    ["phone", "연락처"],
    ["address", "거주지 주소"],
    ["birthDate", "생년월일"],
    ["role", "직분"],
    ["region", "구역"],
    ["department", "부서"],
    ["smallGroup", "봉사"],
    ["email", "이메일"],
    ["baptismDate", "세례/입교일"],
    ["note", "메모"],
    ["gender", "성별"],
    ["photoUrl", "사진"],
    ["baptismType", "세례 구분"],
    ["baptismOfficiant", "집례자"],
    ["vehicleNumbers", "차량번호"],
    ["maritalStatus", "결혼 여부"],
    ["registrationDate", "교회 등록일"],
    ["registrationType", "등록 유형"],
    ["status", "상태"],
    ["phonePublic", "연락처 공개"],
    ["addressPublic", "주소 공개"],
    ["photoPublic", "사진 공개"],
    ["affiliations", "소속"],
    ["family", "가족"],
    ["relationship", "가족 관계"],
    ["deletedAt", "비활성 일시"],
  ]),
};
// 성별/결혼여부 등은 교회마다 달라지지 않는 고정 enum이라 하드코딩해도 되지만, "상태"는
// 교회가 직접 커스텀 상태를 추가할 수 있어(Settings()의 "교인 상태 설정") 고정 맵만으로는
// 새로 만든 커스텀 상태 코드를 못 알아보고 코드 그대로("CUSTOM_AB12..." 등) 보여주게 된다 —
// 그래서 상태는 실제로 불러온 statusLabels(code→name)를 우선으로 찾는다.
function HistoryDifference({ before = {}, after = {}, statusLabels = {} }) {
  const keys = [
    ...new Set([...Object.keys(before), ...Object.keys(after)]),
  ].filter(
    (key) =>
      !key.toLowerCase().endsWith("id") &&
      JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
  const display = (value, key) => {
    if (value == null || value === "") return "미입력";
    if (typeof value === "boolean") return value ? "공개" : "비공개";
    if (Array.isArray(value))
      return value.map((v) => display(v, key)).join(", ");
    if (typeof value === "object")
      return value.name || value.relationship || "변경됨";
    if (key === "status") return statusLabels[value] || value;
    return (
      {
        MALE: "남성",
        FEMALE: "여성",
        OTHER: "기타",
        SINGLE: "미혼",
        MARRIED: "기혼",
        REGULAR: "일반",
        TRANSFER_IN: "전입",
        BAPTISM: "세례",
        CONFIRMATION: "입교",
      }[value] || String(value)
    );
  };
  return keys.length ? (
    <dl className="space-y-2 text-body-5 text-grey-7">
      {keys.map((key) => (
        <div
          key={key}
          className="grid grid-cols-3 gap-2 border-b border-grey-2 py-2"
        >
          <dt className="text-grey-6 font-semibold">
            {historyLabels[key] || "변경 항목"}
          </dt>
          <dd className="break-words">
            <span className="sr-only">변경 전 </span>
            {display(before[key], key)}
          </dd>
          <dd className="break-words text-grey-10">
            <span className="sr-only">변경 후 </span>
            {display(after[key], key)}
          </dd>
        </div>
      ))}
    </dl>
  ) : (
    <Message>변경 내용이 기록되었습니다.</Message>
  );
}

export function Members() {
  const categories = useFetch(api.affiliations, [], []);
  const statuses = useFetch(api.statuses, [], []);
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState({}),
    [query, setQuery] = useState({}),
    [page, setPage] = useState(0),
    [editing, setEditing] = useState(null),
    [viewing, setViewing] = useState(null),
    [selected, setSelected] = useState([]),
    [showAdvanced, setShowAdvanced] = useState(false);
  const request = useFetch(
    () => api.members({ ...query, page, size: MEMBERS_PAGE_SIZE }),
    [query, page],
    { content: [], pageInfo: {} },
  );
  const action = useAction();
  // 교인 변경 요청 탭에서 이름을 눌러 이 탭으로 넘어오면(memberId 쿼리) 목록이 아니라
  // 그 사람의 보기 화면을 바로 연다(수정 화면이 아니라) — 한 번만 열고 주소는 깨끗하게
  // 되돌린다.
  useEffect(() => {
    const focusId = searchParams.get("memberId");
    if (!focusId) return;
    setViewing(focusId);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("memberId");
        return next;
      },
      { replace: true },
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const set = (key) => (event) =>
    setForm((f) => ({ ...f, [key]: event.target.value || undefined }));
  const statusLabels = Object.fromEntries(
    statuses.data.map((s) => [s.code, s.name]),
  );
  const allSelected =
    request.data.content.length > 0 &&
    request.data.content.every((m) => selected.includes(m.id));
  function toggleSelectAll(checked) {
    setSelected(checked ? request.data.content.map((m) => m.id) : []);
  }
  if (editing !== null)
    return (
      <MemberEditor
        id={editing || null}
        onBack={() => {
          setEditing(null);
          request.refetch();
        }}
      />
    );
  if (viewing !== null)
    return (
      <MemberEditor
        id={viewing}
        readOnly
        onBack={() => setViewing(null)}
        onEdit={() => {
          setEditing(viewing);
          setViewing(null);
        }}
      />
    );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <button className={button} onClick={() => setEditing("")}>
          교인 등록
        </button>
        <button
          className={secondary}
          disabled={action.busy}
          onClick={() =>
            action.run(async () =>
              downloadRegistryFile(
                await api.export({
                  ...query,
                  ids: selected.length ? selected.join(",") : undefined,
                }),
                "교적부.xlsx",
              ),
            )
          }
        >
          {selected.length
            ? `선택 ${selected.length}명 다운로드`
            : "현재 필터 다운로드"}
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-grey-2 p-6">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPage(0);
            setSelected([]);
            setQuery(form);
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-end gap-3">
            <Field label="이름 / 연락처 / 차량번호 검색" className="lg:flex-1">
              <input
                className={input}
                value={form.keyword || ""}
                onChange={set("keyword")}
              />
            </Field>
            <div className="flex gap-2">
              <button
                type="button"
                aria-expanded={showAdvanced}
                onClick={() => setShowAdvanced((v) => !v)}
                className={`${secondary} flex-1 lg:flex-none lg:ml-auto`}
              >
                상세 검색 {showAdvanced ? "닫기" : "열기"}
              </button>
              <button className={`${button} flex-1 lg:flex-none`}>검색</button>
            </div>
          </div>
          {showAdvanced && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-grey-2">
              {[
                ["role", "직분"],
                ["region", "구역"],
                ["department", "부서"],
              ].map(([key, label]) => (
                <Field label={label} key={key}>
                  <input
                    className={input}
                    value={form[key] || ""}
                    onChange={set(key)}
                  />
                </Field>
              ))}
              <Field label="교인 상태">
                <select
                  className={input}
                  value={form.status || ""}
                  onChange={set("status")}
                >
                  <option value="">전체</option>
                  {statuses.data.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="봉사">
                <select
                  className={input}
                  value={form.serviceId || ""}
                  onChange={set("serviceId")}
                >
                  <option value="">전체</option>
                  {categories.data
                    .filter((a) => a.type === "SERVICE")
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="성별">
                <select
                  className={input}
                  value={form.gender || ""}
                  onChange={set("gender")}
                >
                  <option value="">전체</option>
                  <option value="MALE">남</option>
                  <option value="FEMALE">여</option>
                  <option value="OTHER">기타</option>
                </select>
              </Field>
              <Field label="최소 나이">
                <input
                  type="number"
                  min="0"
                  max="150"
                  className={input}
                  value={form.minAge || ""}
                  onChange={set("minAge")}
                />
              </Field>
              <Field label="최대 나이">
                <input
                  type="number"
                  min="0"
                  max="150"
                  className={input}
                  value={form.maxAge || ""}
                  onChange={set("maxAge")}
                />
              </Field>
              <Field label="정렬">
                <select
                  className={input}
                  value={form.sort || "registeredAt"}
                  onChange={set("sort")}
                >
                  <option value="registeredAt">등록일순</option>
                  <option value="name">이름순</option>
                </select>
              </Field>
            </div>
          )}
        </form>
      </div>
      {action.error && <Message error>{action.error}</Message>}
      <Loaded request={request}>
        {!request.data.content.length ? (
          <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
            조건에 맞는 교인이 없습니다.
          </div>
        ) : (
          <>
            {/* 모바일: 카드 목록 */}
            <div className="md:hidden flex flex-col gap-2.5">
              {request.data.content.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-xl border border-grey-2 p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`${m.name} 선택`}
                        checked={selected.includes(m.id)}
                        onChange={(e) =>
                          setSelected((ids) =>
                            e.target.checked
                              ? [...ids, m.id]
                              : ids.filter((id) => id !== m.id),
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setViewing(m.id)}
                        className="truncate text-body-5 md:text-body-3 font-semibold text-grey-10 hover:text-primary transition-colors text-left"
                      >
                        {m.name}
                      </button>
                      {m.profileIncomplete && (
                        <span className="shrink-0 text-body-6 font-medium text-point-7 bg-point-1 rounded-full px-2 py-0.5 whitespace-nowrap">
                          교적 정보 미입력
                        </span>
                      )}
                    </div>
                    {m.status && (
                      <span className="shrink-0 text-body-6 text-grey-5">
                        {statusLabels[m.status] || m.status}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5 text-body-5 text-grey-6">
                    <span>
                      {[m.role, m.region, m.department]
                        .filter(Boolean)
                        .join(" / ") || "소속 없음"}
                    </span>
                    <span className="font-mono">
                      {formatPhone(m.phone) || "미등록"}
                    </span>
                  </div>
                  <div className="flex gap-1.5 mt-3">
                    <button
                      type="button"
                      onClick={() => setEditing(m.id)}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                    >
                      수정
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 데스크톱: 표 */}
            <div className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2">
                      <th className="text-center px-4 py-3 w-12">
                        <input
                          type="checkbox"
                          aria-label="전체 선택"
                          checked={allSelected}
                          onChange={(e) => toggleSelectAll(e.target.checked)}
                        />
                      </th>
                      <th className="text-center px-4 py-3">이름</th>
                      <th className="text-center px-4 py-3">직분</th>
                      <th className="text-center px-4 py-3">구역</th>
                      <th className="text-center px-4 py-3">부서</th>
                      <th className="text-center px-4 py-3">봉사</th>
                      <th className="text-center px-4 py-3">연락처</th>
                      <th className="text-center px-4 py-3">상태</th>
                      <th className="text-center px-4 py-3 w-32">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {request.data.content.map((m, i) => (
                      <tr
                        key={m.id}
                        className={`hover:bg-grey-1 transition-colors ${i < request.data.content.length - 1 ? "border-b border-grey-2" : ""}`}
                      >
                        <td className="text-center px-4 py-3.5">
                          <input
                            type="checkbox"
                            aria-label={`${m.name} 선택`}
                            checked={selected.includes(m.id)}
                            onChange={(e) =>
                              setSelected((ids) =>
                                e.target.checked
                                  ? [...ids, m.id]
                                  : ids.filter((id) => id !== m.id),
                              )
                            }
                          />
                        </td>
                        <td className="text-center text-body-5 md:text-body-4 font-semibold text-grey-10 px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setViewing(m.id)}
                            className="hover:text-primary transition-colors"
                          >
                            {m.name}
                          </button>
                          {m.profileIncomplete && (
                            <span className="block mt-1 text-body-6 font-medium text-point-7 bg-point-1 rounded-full px-2 py-0.5 whitespace-nowrap">
                              교적 정보 미입력
                            </span>
                          )}
                        </td>
                        <td className="text-center text-body-5 text-grey-7 px-4 py-3.5">
                          {m.role || "-"}
                        </td>
                        <td className="text-center text-body-5 text-grey-7 px-4 py-3.5">
                          {m.region || "-"}
                        </td>
                        <td className="text-center text-body-5 text-grey-7 px-4 py-3.5">
                          {m.department || "-"}
                        </td>
                        <td className="text-center text-body-5 text-grey-7 px-4 py-3.5">
                          {m.smallGroup || "-"}
                        </td>
                        <td className="text-center text-body-5 text-grey-6 font-mono px-4 py-3.5">
                          <a href={`tel:${m.phone}`}>{formatPhone(m.phone)}</a>
                        </td>
                        <td className="text-center text-body-5 text-grey-6 px-4 py-3.5">
                          {statusLabels[m.status] || m.status}
                        </td>
                        <td className="text-center px-4 py-3.5">
                          <button
                            onClick={() => setEditing(m.id)}
                            className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                          >
                            수정
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
        <NumberedPagination
          total={request.data.pageInfo.totalElements ?? 0}
          perPage={MEMBERS_PAGE_SIZE}
          current={page + 1}
          onChange={(p) => setPage(p - 1)}
        />
      </Loaded>
    </div>
  );
}

const emptyMember = {
  name: "",
  phone: "",
  birthDate: "",
  role: "",
  region: "",
  department: "",
  smallGroup: "",
  email: "",
  address: "",
  baptismDate: "",
  note: "",
  gender: "",
  photoUrl: "",
  baptismType: "",
  baptismOfficiant: "",
  vehicleNumbers: [],
  maritalStatus: "",
  registrationDate: "",
  registrationType: "REGULAR",
  status: "ACTIVE",
};
function MemberEditor({ id, onBack, readOnly = false, onEdit }) {
  const { church } = useChurch();
  const [hydrated, setHydrated] = useState(null);
  const [form, setForm] = useState(emptyMember),
    [newFamilyRows, setNewFamilyRows] = useState([
      { member: null, relationship: "" },
    ]),
    [memberships, setMemberships] = useState([]),
    [reason, setReason] = useState(""),
    [addressPicker, setAddressPicker] = useState(false);
  function updateNewFamilyRow(index, patch) {
    setNewFamilyRows((rows) =>
      rows.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    );
  }
  function addNewFamilyRow() {
    setNewFamilyRows((rows) => [...rows, { member: null, relationship: "" }]);
  }
  function removeNewFamilyRow(index) {
    setNewFamilyRows((rows) => rows.filter((_, i) => i !== index));
  }
  const request = useFetch(
    () =>
      Promise.all([
        id ? api.member(id) : Promise.resolve(emptyMember),
        api.families(),
        api.affiliations(),
        api.statuses(),
        id ? api.history(id) : Promise.resolve([]),
      ]),
    [id],
    null,
  );
  const action = useAction();
  const statusLabels = Object.fromEntries(
    (request.data?.[3] ?? []).map((s) => [s.code, s.name]),
  );
  const currentFamily = (request.data?.[1] ?? []).find(
    (f) => f.id === request.data?.[0]?.family?.id,
  );
  useEffect(() => {
    if (request.data) {
      const m = request.data[0];
      setForm({
        ...emptyMember,
        ...m,
        vehicleText: (m.vehicleNumbers || []).join(", "),
      });
      setMemberships((m.affiliations || []).map((a) => a.affiliationId));
      setHydrated(request.data);
    }
  }, [request.data]);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const fields = [
    ["role", "직분", "text"],
    ["region", "구역", "text"],
    ["department", "부서", "text"],
    ["smallGroup", "봉사", "text"],
    ["baptismDate", "세례/입교일", "date"],
    ["baptismOfficiant", "집례자", "text"],
    ["registrationDate", "교회 등록일", "date"],
    ["vehicleText", "차량번호(쉼표로 구분)", "text"],
  ];
  async function save(e) {
    e.preventDefault();
    await action.run(async () => {
      const profile = {
        gender: form.gender || null,
        photoUrl: form.photoUrl || null,
        baptismType: form.baptismType || null,
        baptismOfficiant: form.baptismOfficiant || null,
        vehicleNumbers: (form.vehicleText || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        maritalStatus: form.maritalStatus || null,
        registrationDate: form.registrationDate || null,
        registrationType: form.registrationType,
        status: form.status,
      };
      await api.saveMember(id, {
        name: form.name,
        phone: form.phone.replace(/[^0-9]/g, ""),
        birthDate: form.birthDate || null,
        newcomer: form.newcomer ?? false,
        role: form.role || null,
        region: form.region || null,
        department: form.department || null,
        smallGroup: form.smallGroup || null,
        email: form.email || null,
        address: form.address || null,
        baptismDate: form.baptismDate || null,
        note: form.note || null,
        profile,
      });
      onBack();
    });
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="relative flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="text-body-5 text-grey-5 hover:text-grey-8 transition-colors"
        >
          ← 교인 목록으로
        </button>
        <h2 className="absolute left-1/2 -translate-x-1/2 text-sub-tit-4 md:text-headline-5 font-bold text-grey-10">
          {readOnly ? "교인 정보" : id ? "교인 수정" : "교인 등록"}
        </h2>
        {readOnly && (
          <button type="button" onClick={onEdit} className={smallSecondary}>
            수정
          </button>
        )}
      </div>
      {readOnly && form.profileIncomplete && (
        <p className="text-center text-body-5 font-medium text-point-7 bg-point-1 rounded-xl py-2.5">
          교적 정보 미입력 — 가입 승인 메일의 완결 링크로 아직 상세정보를 입력하지 않았습니다.
        </p>
      )}
      <Loaded request={request}>
        {request.data && hydrated === request.data && (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-2xl border border-grey-2 p-6">
              <form
                onSubmit={save}
                className="grid grid-cols-1 lg:grid-cols-2 gap-4"
              >
                <div className="lg:col-span-2 flex flex-col lg:flex-row gap-4">
                  {readOnly ? (
                    <div className="flex-1">
                      <label className="block text-body-5 md:text-body-4 font-semibold text-grey-7 mb-2">
                        교인 사진
                      </label>
                      <div
                        className="w-full max-w-[40%] rounded-xl border border-grey-3 bg-grey-1 overflow-hidden"
                        style={{ aspectRatio: 3 / 4 }}
                      >
                        {form.photoUrl && (
                          <img
                            src={form.photoUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1">
                      <ImageUploadField
                        id="member-photo"
                        label="교인 사진"
                        value={form.photoUrl}
                        onChange={(url) =>
                          setForm((f) => ({ ...f, photoUrl: url }))
                        }
                        aspect={3 / 4}
                        maxWidthClass="max-w-[40%]"
                      />
                    </div>
                  )}
                  <div className="flex-1 flex flex-col gap-4">
                    <Field label="이름">
                      <input
                        className={input}
                        type="text"
                        required
                        value={form.name || ""}
                        onChange={set("name")}
                        disabled={readOnly}
                      />
                    </Field>
                    <Field label="연락처">
                      <input
                        className={input}
                        type="tel"
                        required
                        value={form.phone || ""}
                        onChange={set("phone")}
                        disabled={readOnly}
                      />
                    </Field>
                    <Field label="생년월일">
                      <input
                        className={input}
                        type="date"
                        value={form.birthDate || ""}
                        onChange={set("birthDate")}
                        disabled={readOnly}
                      />
                    </Field>
                    <Field label="이메일">
                      <input
                        className={input}
                        type="email"
                        value={form.email || ""}
                        onChange={set("email")}
                        disabled={readOnly}
                      />
                    </Field>
                  </div>
                </div>
                <Field label="거주지 주소">
                  <div className="relative">
                    <input
                      className={`${input} pr-10`}
                      type="text"
                      value={form.address || ""}
                      onChange={set("address")}
                      disabled={readOnly}
                    />
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => setAddressPicker(true)}
                        aria-label="거주지 주소 검색"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-grey-5 hover:text-primary transition-colors"
                      >
                        <PinSearchIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </Field>
                {fields.map(([key, label, type]) => (
                  <Field key={key} label={label}>
                    <input
                      className={input}
                      type={type}
                      value={form[key] || ""}
                      onChange={set(key)}
                      disabled={readOnly}
                    />
                  </Field>
                ))}
                <Field label="성별">
                  <select
                    className={input}
                    value={form.gender || ""}
                    onChange={set("gender")}
                    disabled={readOnly}
                  >
                    <option value="">미입력</option>
                    <option value="MALE">남</option>
                    <option value="FEMALE">여</option>
                    <option value="OTHER">기타</option>
                  </select>
                </Field>
                <Field label="세례 구분">
                  <select
                    className={input}
                    value={form.baptismType || ""}
                    onChange={set("baptismType")}
                    disabled={readOnly}
                  >
                    <option value="">미입력</option>
                    <option value="BAPTISM">세례</option>
                    <option value="CONFIRMATION">입교</option>
                  </select>
                </Field>
                <Field label="결혼 여부">
                  <select
                    className={input}
                    value={form.maritalStatus || ""}
                    onChange={set("maritalStatus")}
                    disabled={readOnly}
                  >
                    <option value="">미입력</option>
                    <option value="SINGLE">미혼</option>
                    <option value="MARRIED">기혼</option>
                    <option value="OTHER">기타</option>
                  </select>
                </Field>
                <Field label="등록 유형">
                  <select
                    className={input}
                    value={form.registrationType}
                    onChange={set("registrationType")}
                    disabled={readOnly}
                  >
                    <option value="REGULAR">일반</option>
                    <option value="TRANSFER_IN">전입</option>
                  </select>
                </Field>
                <Field label="교인 상태">
                  <select
                    className={input}
                    value={form.status}
                    onChange={set("status")}
                    disabled={readOnly}
                  >
                    {request.data[3]
                      .filter((s) => s.active || s.code === form.status)
                      .map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field label="관리자 메모">
                  <textarea
                    className={input}
                    value={form.note || ""}
                    onChange={set("note")}
                    disabled={readOnly}
                  />
                </Field>
                {!readOnly && (
                  <div className="lg:col-span-2 flex justify-end pt-4">
                    <button className={button} disabled={action.busy}>
                      저장
                    </button>
                  </div>
                )}
              </form>
            </div>
            {id && (
              <>
                <div className="bg-white rounded-2xl border border-grey-2 p-6 space-y-3">
                  <h3 className="text-body-3 font-bold text-grey-10">
                    가족 관계
                  </h3>
                  {currentFamily?.members?.filter((m) => m.memberId !== id)
                    .length > 0 ? (
                    <ul className="space-y-2">
                      {currentFamily.members
                        .filter((m) => m.memberId !== id)
                        .map((m) => (
                          <li
                            key={m.memberId}
                            className="flex items-center gap-3"
                          >
                            <MemberNameLink
                              memberId={m.memberId}
                              name={m.name}
                              className="text-primary underline"
                            />
                            <span className="text-grey-6">
                              {m.relationship || "관계 미입력"}
                            </span>
                            {!readOnly && (
                              <button
                                className={secondary}
                                disabled={action.busy}
                                onClick={() =>
                                  action.run(async () => {
                                    await api.removeFamilyMember(
                                      currentFamily.id,
                                      m.memberId,
                                    );
                                    await request.refetch();
                                  })
                                }
                              >
                                분리
                              </button>
                            )}
                          </li>
                        ))}
                    </ul>
                  ) : (
                    readOnly && (
                      <p className="text-body-5 text-grey-6">
                        연결된 가족이 없습니다.
                      </p>
                    )
                  )}
                  {!readOnly && (
                    <>
                      <div className="flex flex-col gap-4">
                        {newFamilyRows.map((row, i) => (
                          <div
                            key={i}
                            className="flex flex-col lg:flex-row lg:items-end gap-4"
                          >
                            <div className="lg:flex-1">
                              <MemberPicker
                                churchId={church.id}
                                label="가족으로 추가할 교인"
                                value={row.member?.name || ""}
                                onChange={(name, pickedId) =>
                                  updateNewFamilyRow(i, {
                                    member: pickedId
                                      ? { name, id: pickedId }
                                      : null,
                                  })
                                }
                              />
                            </div>
                            <Field
                              label="추가할 교인과의 관계"
                              className="lg:w-40"
                            >
                              <select
                                className={input}
                                value={row.relationship}
                                onChange={(e) =>
                                  updateNewFamilyRow(i, {
                                    relationship: e.target.value,
                                  })
                                }
                              >
                                <option value="">선택</option>
                                {FAMILY_RELATIONSHIPS.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            </Field>
                            {newFamilyRows.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeNewFamilyRow(i)}
                                className="shrink-0 self-end lg:self-auto text-body-5 text-grey-5 hover:text-red-500 transition-colors"
                              >
                                삭제
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addNewFamilyRow}
                          className="text-body-5 text-primary font-semibold hover:underline w-fit"
                        >
                          + 가족 구성원 추가
                        </button>
                      </div>
                      <div className="flex justify-end">
                        <button
                          className={secondary}
                          disabled={
                            !newFamilyRows.some((r) => r.member) || action.busy
                          }
                          onClick={() =>
                            action.run(async () => {
                              const toAdd = newFamilyRows.filter(
                                (r) => r.member,
                              );
                              let familyId = request.data[0].family?.id;
                              if (!familyId) {
                                const created = await api.saveFamily(
                                  null,
                                  `${form.name} 가족`,
                                );
                                familyId = created.id;
                                await api.addFamilyMember(familyId, id, "");
                              }
                              for (const row of toAdd) {
                                await api.addFamilyMember(
                                  familyId,
                                  row.member.id,
                                  row.relationship,
                                );
                              }
                              setNewFamilyRows([
                                { member: null, relationship: "" },
                              ]);
                              await request.refetch();
                            })
                          }
                        >
                          가족 구성원 저장
                        </button>
                      </div>
                    </>
                  )}
                </div>
                {readOnly ? (
                  <div className="bg-white rounded-2xl border border-grey-2 p-6 space-y-4">
                    <h3 className="text-body-3 font-bold text-grey-10">소속</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                      {Object.entries(types).map(([type, label]) => {
                        const assigned = (
                          request.data[0].affiliations || []
                        ).filter((a) => a.type === type);
                        return (
                          <div
                            key={type}
                            className="border border-grey-2 rounded-xl p-4"
                          >
                            <p className="text-body-5 font-bold text-grey-8 mb-2">
                              {label}
                            </p>
                            {assigned.length ? (
                              <ul className="space-y-1">
                                {assigned.map((a) => (
                                  <li
                                    key={a.id}
                                    className="text-body-5 text-grey-10"
                                  >
                                    {a.name}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-body-5 text-grey-5">없음</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-grey-2 p-6 space-y-4">
                    <div>
                      <h3 className="text-body-3 font-bold text-grey-10">
                        소속 지정
                      </h3>
                      <p className="text-body-5 text-grey-6 mt-1">
                        직분·구역·부서는 단일 선택, 봉사는 다중 선택할 수
                        있습니다.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                      {Object.entries(types).map(([type, label]) => {
                        const multi = type === "SERVICE";
                        const options = request.data[2].filter(
                          (a) =>
                            a.type === type &&
                            (a.active || memberships.includes(a.id)),
                        );
                        const otherIds = options.map((a) => a.id);
                        return (
                          <fieldset
                            key={type}
                            className="border border-grey-2 rounded-xl p-4"
                          >
                            <legend className="text-body-5 font-bold text-grey-8 mb-2 px-1">
                              {label}
                            </legend>
                            <div className="flex flex-col gap-2">
                              {!multi && (
                                <label className="flex items-center gap-2 text-body-5 text-grey-6">
                                  <input
                                    type="radio"
                                    name={`affiliation-${type}`}
                                    className="w-4 h-4 accent-primary"
                                    checked={
                                      !options.some((a) =>
                                        memberships.includes(a.id),
                                      )
                                    }
                                    onChange={() =>
                                      setMemberships((ids) =>
                                        ids.filter(
                                          (v) => !otherIds.includes(v),
                                        ),
                                      )
                                    }
                                  />
                                  없음
                                </label>
                              )}
                              {options.map((a) => (
                                <label
                                  key={a.id}
                                  className="flex items-center gap-2 text-body-5 text-grey-8"
                                >
                                  <input
                                    type={multi ? "checkbox" : "radio"}
                                    name={
                                      multi ? undefined : `affiliation-${type}`
                                    }
                                    className="w-4 h-4 accent-primary"
                                    checked={memberships.includes(a.id)}
                                    disabled={
                                      !a.active && !memberships.includes(a.id)
                                    }
                                    onChange={(e) =>
                                      setMemberships((ids) =>
                                        multi
                                          ? e.target.checked
                                            ? [...ids, a.id]
                                            : ids.filter((v) => v !== a.id)
                                          : [
                                              ...ids.filter(
                                                (v) => !otherIds.includes(v),
                                              ),
                                              a.id,
                                            ],
                                      )
                                    }
                                  />
                                  {a.name}
                                  {!a.active && " (사용 중지)"}
                                </label>
                              ))}
                            </div>
                          </fieldset>
                        );
                      })}
                    </div>
                    <Field label="소속 변경 사유">
                      <input
                        className={input}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                      />
                    </Field>
                    <div className="flex justify-end">
                      <button
                        className={secondary}
                        disabled={!reason.trim() || action.busy}
                        onClick={() =>
                          action.run(async () => {
                            await api.assign(id, memberships, reason);
                            await request.refetch();
                          })
                        }
                      >
                        소속 저장
                      </button>
                    </div>
                  </div>
                )}
                <div className="bg-white rounded-2xl border border-grey-2 p-6">
                  <h3 className="text-body-3 font-bold text-grey-10 mb-2">
                    변경 이력
                  </h3>
                  {request.data[4].length ? (
                    <ul>
                      {request.data[4].map((a, i) => (
                        <li className="relative pl-7 pb-5 last:pb-0" key={a.id}>
                          {i < request.data[4].length - 1 && (
                            <span
                              aria-hidden
                              className="absolute left-[5px] top-[18px] bottom-0 w-px bg-grey-3"
                            />
                          )}
                          <span
                            aria-hidden
                            className="absolute left-0 top-1 w-[11px] h-[11px] rounded-full bg-primary ring-4 ring-blue-1"
                          />
                          <div className="bg-white border border-grey-2 rounded-xl p-4">
                            <p className="text-body-5 font-semibold text-grey-9">{a.reason}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-body-6 text-grey-5">
                              <time>{new Date(a.createdAt).toLocaleString("ko-KR")}</time>
                              <span>·</span>
                              <span>
                                처리자{" "}
                                <MemberNameLink
                                  memberId={a.actorMemberId}
                                  name={a.actorName || "관리자"}
                                  className="text-primary underline"
                                />
                              </span>
                            </div>
                            <Disclosure
                              className="mt-2"
                              buttonClassName="text-body-5 text-primary"
                              summary="변경 이력 확인"
                            >
                              <HistoryDifference
                                before={a.before}
                                after={a.after}
                                statusLabels={statusLabels}
                              />
                            </Disclosure>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Message>변경 이력이 없습니다.</Message>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
      {addressPicker && (
        <KakaoAddressSearchModal
          title="거주지 주소 검색"
          onCancel={() => setAddressPicker(false)}
          onConfirm={({ label }) => {
            setForm((f) => ({ ...f, address: label }));
            setAddressPicker(false);
          }}
        />
      )}
    </div>
  );
}

const emptyAffiliation = {
  type: "POSITION",
  name: "",
  parentId: "",
  leaderMemberId: null,
  sortOrder: 0,
  active: true,
};

/** 소속 등록/수정 팝업 — 목록의 "수정"을 누르면 그 소속으로, "소속 추가"를 누르면
 * 빈 값으로 연다. */
function AffiliationModal({
  affiliation,
  allAffiliations,
  churchId,
  onClose,
  onSave,
}) {
  const pushToast = useToast();
  const isEdit = !!affiliation;
  const [form, setForm] = useState(affiliation ?? emptyAffiliation);
  // 소속 목록 응답에는 담당자 이름이 없어(leaderMemberId만 있음), 수정 시에도 빈 값으로
  // 시작한다 — 기존 담당자를 유지하려면 다시 선택하지 않고 그대로 저장하면 된다.
  const [leaderName, setLeaderName] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) =>
    setForm((f) => ({
      ...f,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      pushToast("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl p-8 md:w-[var(--size-480)] md:max-h-[85vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center gap-1 mb-6">
          <ModalBackButton onClick={onClose} />
          <h3 className="flex-1 text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 text-center md:text-left">
            {isEdit ? "소속 수정" : "소속 추가"}
          </h3>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label="소속 구분">
            <select
              className={input}
              disabled={isEdit}
              value={form.type}
              onChange={set("type")}
            >
              {Object.entries(types).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="소속 이름">
            <input
              required
              maxLength={100}
              className={input}
              value={form.name}
              onChange={set("name")}
            />
          </Field>
          <Field label="상위 소속">
            <select
              className={input}
              value={form.parentId || ""}
              onChange={set("parentId")}
            >
              <option value="">없음</option>
              {allAffiliations
                .filter((a) => a.type === form.type && a.id !== affiliation?.id)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="정렬 순서">
            <input
              type="number"
              className={input}
              value={form.sortOrder}
              onChange={set("sortOrder")}
            />
          </Field>
          <MemberPicker
            churchId={churchId}
            label="담당 교인"
            value={leaderName}
            onChange={(name, id) => {
              setLeaderName(name);
              setForm((f) => ({ ...f, leaderMemberId: id }));
            }}
          />
          <Field label="사용 여부">
            <input
              type="checkbox"
              checked={form.active}
              onChange={set("active")}
              className="w-4 h-4 md:w-5 md:h-5 accent-primary"
            />
          </Field>
          <div className="flex justify-end gap-2 mt-2">
            <button type="button" className={secondary} onClick={onClose}>
              취소
            </button>
            <button className={button} disabled={saving}>
              {saving ? "저장 중..." : "저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function Affiliations() {
  const { church } = useChurch();
  const request = useFetch(api.affiliations, [], []);
  const action = useAction();
  const [editingAffiliation, setEditingAffiliation] = useState(null); // null=닫힘, emptyAffiliation=추가, item=수정

  async function saveAffiliation(form) {
    await api.saveAffiliation(form.id ?? null, {
      ...form,
      parentId: form.parentId || null,
      sortOrder: Number(form.sortOrder),
    });
    await request.refetch();
  }

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <div className="flex items-center justify-end">
        <button
          type="button"
          className={button}
          onClick={() => setEditingAffiliation(emptyAffiliation)}
        >
          소속 추가
        </button>
      </div>
      <Loaded request={request}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Object.entries(types).map(([type, label]) => {
            const items = request.data.filter((a) => a.type === type);
            return (
              <div
                key={type}
                className="bg-white rounded-2xl border border-grey-2 p-6"
              >
                <h3 className="text-body-3 font-bold text-grey-10 mb-3">
                  {label}
                  <span className="ml-2 text-grey-5 font-semibold">
                    {items.length}
                  </span>
                </h3>
                {items.length === 0 ? (
                  <p className="text-body-5 text-grey-5">
                    등록된 {label}
                    {josaI(label)} 없습니다.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {items.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-grey-2 p-3 flex flex-wrap items-center gap-2"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-body-4 font-semibold text-grey-8 truncate">
                            {a.name}
                            <span className="text-body-5 ml-2 text-grey-5 font-normal">
                              {a.memberCount}명
                            </span>
                          </p>
                          {a.leaderMemberId && (
                            <p className="text-caption text-grey-5">
                              <MemberNameLink
                                memberId={a.leaderMemberId}
                                name="담당 교적 보기"
                                className="text-primary underline"
                              />
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            className={smallSecondary}
                            onClick={() => setEditingAffiliation(a)}
                          >
                            수정
                          </button>
                          <button
                            className={smallSecondary}
                            disabled={action.busy}
                            onClick={() =>
                              action.run(async () => {
                                if (a.active) {
                                  await api.deactivateAffiliation(a.id);
                                } else {
                                  await api.saveAffiliation(a.id, {
                                    ...a,
                                    parentId: a.parentId || null,
                                    sortOrder: Number(a.sortOrder),
                                    active: true,
                                  });
                                }
                                await request.refetch();
                              })
                            }
                          >
                            {a.active ? "사용 중지" : "사용 중지 해제"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
      {editingAffiliation && (
        <AffiliationModal
          affiliation={editingAffiliation.id ? editingAffiliation : null}
          allAffiliations={request.data}
          churchId={church.id}
          onClose={() => setEditingAffiliation(null)}
          onSave={saveAffiliation}
        />
      )}
    </div>
  );
}

const fieldNames = {
  phone: "연락처",
  address: "주소",
  photoUrl: "사진",
  vehicleNumbers: "차량번호",
  maritalStatus: "결혼 여부",
  region: "구역",
  department: "부서",
  smallGroup: "봉사",
};
const CHANGE_REQUEST_STATUS_LABELS = {
  PENDING: "승인 대기",
  APPROVED: "승인",
  REJECTED: "반려",
  "": "전체",
};
const CHANGES_PAGE_SIZE = 10;

/** 표의 "변경 전/후 내용" 한 칸 — 사진은 작은 썸네일(누르면 큰 비교 팝업), 그 외는
 * 텍스트(변경 전은 회색, 변경 후는 진한 색)로 보여준다. */
function ChangeValueCell({ label, value, tone, onViewPhoto }) {
  if (label === fieldNames.photoUrl) {
    return value ? (
      <button
        type="button"
        onClick={onViewPhoto}
        aria-label={`${tone === "before" ? "변경 전" : "변경 후"} 사진 크게 보기`}
      >
        <img
          src={value}
          alt={tone === "before" ? "변경 전 사진" : "변경 후 사진"}
          className={`w-9 h-9 rounded-lg object-cover border ${tone === "before" ? "border-grey-3" : "border-primary"}`}
        />
      </button>
    ) : (
      <span className="text-grey-5">미입력</span>
    );
  }
  return (
    <span
      className={
        tone === "before" ? "text-grey-6" : "text-grey-10 font-semibold"
      }
    >
      {value || "미입력"}
    </span>
  );
}

/** 변경 요청 처리(승인/반려) 버튼 — 반려 사유는 프로필 수정/부서·직책 변경 모두 필수. */
function ChangeDecisionButtons({
  reason,
  onReasonChange,
  busy,
  onApprove,
  onReject,
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        aria-label="반려 사유"
        className="w-full border border-grey-3 rounded-lg px-3.5 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary transition-colors"
        placeholder="반려 사유"
        value={reason || ""}
        onChange={(e) => onReasonChange(e.target.value)}
      />
      <button
        className="shrink-0 whitespace-nowrap px-3.5 py-2 text-body-5 rounded-lg border border-grey-3 text-grey-7 font-semibold hover:border-red-400 hover:text-red-500 disabled:opacity-50 transition-colors"
        disabled={busy || !reason?.trim()}
        onClick={onReject}
      >
        반려
      </button>
      <button
        className="shrink-0 whitespace-nowrap px-3.5 py-2 text-body-5 rounded-lg bg-primary text-white font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
        disabled={busy}
        onClick={onApprove}
      >
        승인
      </button>
    </div>
  );
}

// 부서/직책(구역·부서·봉사) 변경 신청은 교적부 self-service API가 아니라 옛
// member-change-request 시스템을 그대로 쓴다(MyRegistryPanel.jsx의 "변경 신청하기"
// 참고) — 별도 섹션으로 두지 않고 프로필 수정 요청과 같은 목록에 합쳐서 보여준다.
// 다만 이 옛 시스템은 승인 대기 목록만 내려주고 승인/반려 이력 조회가 없어(백엔드
// listPending()만 존재), "승인 대기"/"전체" 조회일 때만 같이 섞인다.
export function Changes() {
  const currentUser = useAuth()?.currentUser;
  const [, setSearchParams] = useSearchParams();
  const [status, setStatus] = useState("PENDING"),
    [page, setPage] = useState(1),
    [reasons, setReasons] = useState({}),
    [viewing, setViewing] = useState(null);
  const profileRequest = useFetch(() => api.changes(status), [status], []);
  const includeDept = status === "PENDING" || status === "";
  const deptRequest = useFetch(
    () => (includeDept ? memberChangeRequestApi.list() : Promise.resolve([])),
    [status, includeDept],
    [],
  );
  const action = useAction();
  const loading = profileRequest.loading || deptRequest.loading;
  const error = profileRequest.error || deptRequest.error;
  const refetchAll = () =>
    Promise.all([profileRequest.refetch(), deptRequest.refetch()]);

  // 프로필 수정 요청과 부서/직책(구역·부서·봉사) 변경 신청을 종류로 나누지 않고
  // 날짜순 한 표에 합쳐서 보여준다 — kind는 승인/반려 API 호출을 구분할 때만 쓴다.
  const items = [
    ...profileRequest.data.map((r) => ({
      id: `profile-${r.id}`,
      rawId: r.id,
      kind: "profile",
      memberId: r.memberId,
      memberName: r.memberName,
      status: r.status,
      requestedAt: r.requestedAt,
      rejectReason: r.rejectReason,
      fields: Object.entries(r.changes).map(([key, value]) => ({
        label: fieldNames[key] || key,
        before: typeof r.before[key] === "object" ? null : r.before[key],
        after: typeof value === "object" ? null : value,
      })),
    })),
    ...deptRequest.data.map((r) => {
      const fields = [
        ["region", r.currentRegion, r.requestedRegion],
        ["department", r.currentDepartment, r.requestedDepartment],
        ["smallGroup", r.currentSmallGroup, r.requestedSmallGroup],
      ].filter(([, before, after]) => (before || "") !== (after || ""));
      return {
        id: `dept-${r.id}`,
        rawId: r.id,
        kind: "dept",
        memberId: r.memberId,
        memberName: r.memberName,
        status: "PENDING",
        requestedAt: r.requestedAt,
        // 셋 다 같아 필터로 다 빠지는 경우는 거의 없지만, 혹시 그렇더라도 행 자체가
        // 사라지지 않도록 원본 3개를 그대로 보여준다.
        fields: (fields.length
          ? fields
          : [
              ["region", r.currentRegion, r.requestedRegion],
              ["department", r.currentDepartment, r.requestedDepartment],
              ["smallGroup", r.currentSmallGroup, r.requestedSmallGroup],
            ]
        ).map(([key, before, after]) => ({
          label: fieldNames[key],
          before,
          after,
        })),
      };
    }),
  ].sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

  const totalPages = Math.max(1, Math.ceil(items.length / CHANGES_PAGE_SIZE));
  const pageItems = items.slice(
    (page - 1) * CHANGES_PAGE_SIZE,
    page * CHANGES_PAGE_SIZE,
  );
  // 엑셀처럼 요청 하나당 변경 항목 수만큼 행을 펼친다 — 이름/날짜/처리는 rowSpan으로 합친다.
  const rows = pageItems.flatMap((r) =>
    r.fields.map((f, i) => ({ r, f, first: i === 0 })),
  );

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  function approve(r) {
    void action.run(async () => {
      if (r.kind === "dept")
        await memberChangeRequestApi.approve(
          r.rawId,
          currentUser?.name || "관리자",
        );
      else await api.approve(r.rawId);
      await refetchAll();
    });
  }
  function reject(r) {
    void action.run(async () => {
      if (r.kind === "dept") {
        await memberChangeRequestApi.reject(
          r.rawId,
          reasons[r.id],
          currentUser?.name || "관리자",
        );
      } else {
        await api.reject(r.rawId, reasons[r.id]);
      }
      await refetchAll();
    });
  }

  return (
    <div>
      <div className="max-w-xs mb-4">
        <select
          className={input}
          value={status}
          onChange={(e) => changeStatus(e.target.value)}
        >
          <option value="PENDING">승인 대기</option>
          <option value="APPROVED">승인</option>
          <option value="REJECTED">반려</option>
          <option value="">전체</option>
        </select>
      </div>
      <Loaded request={{ loading, error, refetch: refetchAll }}>
        {items.length ? (
          <>
            {/* 모바일: 카드 목록 — 표의 rowSpan 구조(이름/날짜/처리를 여러 변경 항목 행에 걸쳐 합침)가
                좁은 화면에서는 읽기 어려워, 요청 1건당 카드 1개로 바꿔 변경 항목을 안에 나열한다. */}
            <div className="md:hidden flex flex-col gap-2.5">
              {pageItems.map((r) => (
                <div
                  key={r.id}
                  className="bg-white rounded-xl border border-grey-2 p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSearchParams({
                          tab: "교인 목록",
                          memberId: r.memberId,
                        })
                      }
                      className="text-body-5 font-semibold text-grey-10 hover:text-primary hover:underline transition-colors"
                    >
                      {r.memberName}
                    </button>
                    <span className="shrink-0 text-body-6 text-grey-5">
                      {new Date(r.requestedAt).toLocaleDateString("ko-KR")}
                    </span>
                  </div>
                  <div className="flex flex-col gap-3 mb-3">
                    {r.fields.map((f) => (
                      <div key={f.label}>
                        <span className="block text-body-6 text-grey-5 mb-1">
                          {f.label}
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg border border-grey-3 bg-grey-1 px-3 py-2 text-body-5">
                            <p className="text-body-6 text-grey-5 mb-0.5">
                              변경 전
                            </p>
                            <ChangeValueCell
                              label={f.label}
                              value={f.before}
                              tone="before"
                              onViewPhoto={() =>
                                setViewing({
                                  memberName: r.memberName,
                                  before: f.before,
                                  after: f.after,
                                })
                              }
                            />
                          </div>
                          <div className="rounded-lg border border-primary bg-blue-1 px-3 py-2 text-body-5">
                            <p className="text-body-6 text-primary mb-0.5">
                              변경 후
                            </p>
                            <ChangeValueCell
                              label={f.label}
                              value={f.after}
                              tone="after"
                              onViewPhoto={() =>
                                setViewing({
                                  memberName: r.memberName,
                                  before: f.before,
                                  after: f.after,
                                })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {r.status === "PENDING" ? (
                    <ChangeDecisionButtons
                      reason={reasons[r.id]}
                      onReasonChange={(v) =>
                        setReasons((f2) => ({ ...f2, [r.id]: v }))
                      }
                      busy={action.busy}
                      onApprove={() => approve(r)}
                      onReject={() => reject(r)}
                    />
                  ) : (
                    <span className="text-body-5 text-grey-6">
                      {r.rejectReason || "승인 완료"}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* 데스크톱: 표 */}
            <div className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden overflow-x-auto">
              <table className="w-full border-collapse text-left text-body-5 md:text-body-4">
                <thead>
                  <tr className="text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2">
                    <th className="px-4 py-3">이름</th>
                    <th className="px-4 py-3">변경 항목</th>
                    <th className="px-4 py-3">변경 전 내용</th>
                    <th className="px-4 py-3">변경 후 내용</th>
                    <th className="px-4 py-3">날짜</th>
                    <th className="px-4 py-3">처리</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ r, f, first }, i) => (
                    <tr
                      key={`${r.id}-${f.label}`}
                      className={
                        i < rows.length - 1 ? "border-b border-grey-2" : ""
                      }
                    >
                      {first && (
                        <td
                          className="px-4 py-3.5 align-middle whitespace-nowrap"
                          rowSpan={r.fields.length}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSearchParams({
                                tab: "교인 목록",
                                memberId: r.memberId,
                              })
                            }
                            className="font-semibold text-grey-10 hover:text-primary hover:underline transition-colors"
                          >
                            {r.memberName}
                          </button>
                        </td>
                      )}
                      <td className="px-4 py-3.5 align-middle text-grey-7 whitespace-nowrap">
                        {f.label}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <ChangeValueCell
                          label={f.label}
                          value={f.before}
                          tone="before"
                          onViewPhoto={() =>
                            setViewing({
                              memberName: r.memberName,
                              before: f.before,
                              after: f.after,
                            })
                          }
                        />
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <ChangeValueCell
                          label={f.label}
                          value={f.after}
                          tone="after"
                          onViewPhoto={() =>
                            setViewing({
                              memberName: r.memberName,
                              before: f.before,
                              after: f.after,
                            })
                          }
                        />
                      </td>
                      {first && (
                        <td
                          className="px-4 py-3.5 align-middle text-grey-6 whitespace-nowrap"
                          rowSpan={r.fields.length}
                        >
                          {new Date(r.requestedAt).toLocaleDateString("ko-KR")}
                        </td>
                      )}
                      {first && (
                        <td
                          className="px-4 py-3.5 align-middle"
                          rowSpan={r.fields.length}
                        >
                          {r.status === "PENDING" ? (
                            <ChangeDecisionButtons
                              reason={reasons[r.id]}
                              onReasonChange={(v) =>
                                setReasons((f2) => ({ ...f2, [r.id]: v }))
                              }
                              busy={action.busy}
                              onApprove={() => approve(r)}
                              onReject={() => reject(r)}
                            />
                          ) : (
                            <span className="text-grey-6">
                              {r.rejectReason || "승인 완료"}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <NumberedPagination
              total={items.length}
              perPage={CHANGES_PAGE_SIZE}
              current={Math.min(page, totalPages)}
              onChange={setPage}
            />
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
            {CHANGE_REQUEST_STATUS_LABELS[status] ?? status} 상태의 수정 요청이
            없습니다.
          </div>
        )}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,.45)" }}
        >
          <div className="relative bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl p-8 md:w-[var(--size-480)] md:max-h-[85vh] overflow-y-auto shadow-2xl">
            <button
              type="button"
              onClick={() => setViewing(null)}
              aria-label="닫기"
              className="absolute top-4 right-4 text-grey-5 hover:text-grey-8 transition-colors"
            >
              <img src={IcoClose} className="w-4 h-4" alt="" />
            </button>
            <h3 className="text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 mb-6">
              {viewing.memberName} 프로필 사진
            </h3>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-body-5 text-grey-6 mb-2">변경 전</p>
                {viewing.before ? (
                  <img
                    src={viewing.before}
                    alt="변경 전 사진"
                    className="w-full aspect-square rounded-xl object-cover border border-grey-3"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-xl bg-grey-1 flex items-center justify-center text-body-5 text-grey-5">
                    미입력
                  </div>
                )}
              </div>
              <div>
                <p className="text-body-5 text-primary font-semibold mb-2">
                  변경 후
                </p>
                {viewing.after ? (
                  <img
                    src={viewing.after}
                    alt="변경 후 사진"
                    className="w-full aspect-square rounded-xl object-cover border border-primary"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-xl bg-grey-1 flex items-center justify-center text-body-5 text-grey-5">
                    미입력
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                className={button}
                onClick={() => setViewing(null)}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const emptyStatus = {
  code: "",
  name: "",
  directoryVisible: false,
  active: true,
};

/** 교인 상태 등록/수정 팝업 — 목록의 "수정"을 누르면 그 상태로, "상태 추가"를 누르면
 * 빈 값으로 연다. */
function StatusModal({ status, onClose, onSave }) {
  const pushToast = useToast();
  const [form, setForm] = useState(status ?? emptyStatus);
  const [saving, setSaving] = useState(false);
  const isEdit = !!status;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      pushToast("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl p-8 md:w-[var(--size-420)] md:max-h-[85vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center gap-1 mb-6">
          <ModalBackButton onClick={onClose} />
          <h3 className="flex-1 text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 text-center md:text-left">
            {isEdit ? "상태 수정" : "상태 추가"}
          </h3>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label="상태 이름">
            <input
              required
              className={input}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </Field>
          <div className="flex items-center gap-6">
            <Field label="교적부 표시 여부">
              <input
                type="checkbox"
                checked={form.directoryVisible}
                onChange={(e) =>
                  setForm((f) => ({ ...f, directoryVisible: e.target.checked }))
                }
                className="w-4 h-4 md:w-5 md:h-5 accent-primary"
              />
            </Field>
            <Field label="사용 여부">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) =>
                  setForm((f) => ({ ...f, active: e.target.checked }))
                }
                className="w-4 h-4 md:w-5 md:h-5 accent-primary"
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <button type="button" className={secondary} onClick={onClose}>
              취소
            </button>
            <button className={button} disabled={saving}>
              {saving ? "저장 중..." : "저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function Settings({ onPolicyChanged }) {
  const request = useFetch(
    () => Promise.all([api.settings(), api.statuses()]),
    [],
    null,
  );
  const action = useAction();
  const [settings, setSettings] = useState({});
  const [editingStatus, setEditingStatus] = useState(null); // null=닫힘, {}=새 상태, status=수정
  useEffect(() => {
    if (request.data) setSettings(request.data[0]);
  }, [request.data]);

  async function saveStatus(form) {
    await api.saveStatus({
      ...form,
      code:
        form.code ||
        `CUSTOM_${crypto.randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase()}`,
    });
    await request.refetch();
  }

  return (
    <div className="flex flex-col gap-6">
      <Loaded request={request}>
        {request.data && (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-2xl border border-grey-2 p-6">
              <h3 className="text-body-3 font-bold text-grey-10 mb-2">
                교적부 공개 기본값
              </h3>
              <p className="mb-3 text-body-5 text-grey-6">
                개인이 따로 선택한 공개 설정을 우선 적용합니다.
              </p>
              <div className="flex flex-wrap gap-6 mb-4">
                {[
                  ["phonePublicDefault", "연락처"],
                  ["addressPublicDefault", "주소(동·읍·면)"],
                  ["photoPublicDefault", "사진"],
                ].map(([key, label]) => (
                  <Field label={`${label} 공개 여부`} key={key}>
                    <input
                      type="checkbox"
                      checked={!!settings[key]}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, [key]: e.target.checked }))
                      }
                      className="w-4 h-4 md:w-5 md:h-5 accent-primary"
                    />
                  </Field>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  className={button}
                  disabled={action.busy}
                  onClick={() =>
                    action.run(async () => {
                      await api.saveSettings(settings);
                      await request.refetch();
                      onPolicyChanged();
                    })
                  }
                >
                  기본값 저장
                </button>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-grey-2 p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-body-3 font-bold text-grey-10">
                  교인 상태 설정
                </h3>
                <button
                  type="button"
                  className="text-body-5 text-primary font-semibold hover:underline"
                  onClick={() => setEditingStatus(emptyStatus)}
                >
                  + 상태 추가
                </button>
              </div>
              {request.data[1].length === 0 ? (
                <p className="text-body-5 text-grey-5">
                  등록된 상태가 없습니다.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                  {request.data[1].map((s) => (
                    <div
                      key={s.code}
                      className="rounded-xl border border-grey-2 p-3 flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-body-4 font-semibold text-grey-8 truncate">
                          {s.name}
                          <span className="text-body-5 ml-2 text-caption font-normal text-grey-5">
                            {s.directoryVisible ? "교적부 표시" : "교적부 숨김"}
                          </span>
                        </p>
                      </div>
                      <button
                        className={smallSecondary}
                        onClick={() => setEditingStatus(s)}
                      >
                        수정
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
      {editingStatus && (
        <StatusModal
          status={editingStatus.code ? editingStatus : null}
          onClose={() => setEditingStatus(null)}
          onSave={saveStatus}
        />
      )}
    </div>
  );
}
