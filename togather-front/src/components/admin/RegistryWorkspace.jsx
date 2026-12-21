import { useEffect, useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { useChurch } from "@/contexts/ChurchContext";
import MemberNameLink from "@/components/common/MemberNameLink";
import MemberPicker from "@/components/admin/common/MemberPicker";
import { registryApi as api, downloadRegistryFile } from "@/services/registryService";
import RegistryImports from "./RegistryImports";
import { uploadImage } from "@/services/uploadService";

const input =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const button =
  "rounded-xl bg-primary text-white px-4 py-2 md:px-5 md:py-2.5 text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors";
const secondary =
  "rounded-xl border border-grey-3 text-grey-7 px-3 py-2 md:px-4 md:py-2 text-body-5 md:text-body-4 font-medium hover:border-primary hover:text-primary disabled:opacity-50 transition-colors";
const types = { POSITION: "직분", DISTRICT: "구역", DEPARTMENT: "부서", SERVICE: "봉사" };
const errorText = (error) =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.message ||
  "처리하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.";
function Field({ label, children, className = "" }) {
  return (
    <label
      className={`flex flex-col gap-1.5 text-body-5 md:text-body-4 font-semibold text-grey-7 ${className}`}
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
  if (request.loading) return <Message>불러오는 중입니다.</Message>;
  if (request.error)
    return (
      <>
        <Message error>정보를 불러오지 못했습니다.</Message>
        <button className={secondary} onClick={request.refetch}>
          다시 시도
        </button>
      </>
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
    ["address", "주소"],
    ["birthDate", "생년월일"],
    ["role", "직분"],
    ["region", "구역"],
    ["department", "부서"],
    ["smallGroup", "소그룹"],
    ["email", "이메일"],
    ["baptismDate", "세례·입교일"],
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
function HistoryDifference({ before = {}, after = {} }) {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) =>
      !key.toLowerCase().endsWith("id") &&
      JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
  const display = (value) => {
    if (value == null || value === "") return "미입력";
    if (typeof value === "boolean") return value ? "공개" : "비공개";
    if (Array.isArray(value)) return value.map(display).join(", ");
    if (typeof value === "object") return value.name || value.relationship || "변경됨";
    return (
      {
        ACTIVE: "활동교인",
        ABSENT: "장기결석",
        DECEASED: "별세",
        TRANSFERRED: "이명",
        REMOVED: "제적",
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
    <dl className="space-y-2 text-body-5">
      {keys.map((key) => (
        <div key={key} className="grid grid-cols-3 gap-2 border-b py-2">
          <dt>{historyLabels[key] || "변경 항목"}</dt>
          <dd className="break-words">
            <span className="sr-only">변경 전 </span>
            {display(before[key])}
          </dd>
          <dd className="break-words">
            <span className="sr-only">변경 후 </span>
            {display(after[key])}
          </dd>
        </div>
      ))}
    </dl>
  ) : (
    <Message>변경 내용이 기록되었습니다.</Message>
  );
}

export default function RegistryWorkspace({ onBack }) {
  const [tab, setTab] = useState("교인"),
    [refresh, setRefresh] = useState(0);
  const tabs = ["교인", "가족", "소속", "정보 수정 요청", "엑셀 이관", "요람·상태 설정"];
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">온라인 교적부</h2>
        <button type="button" className={secondary} onClick={onBack}>
          가입 승인·기존 목록으로
        </button>
      </div>
      <nav aria-label="교적부 관리" className="flex flex-wrap gap-2">
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            aria-pressed={name === tab}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-body-5 font-semibold transition-colors ${
              name === tab ? "bg-primary text-white" : "border border-grey-3 text-grey-7 bg-white"
            }`}
          >
            {name}
          </button>
        ))}
      </nav>
      {tab === "교인" && <Members key={refresh} />}
      {tab === "가족" && <Families />}
      {tab === "소속" && <Affiliations />}
      {tab === "정보 수정 요청" && <Changes />}
      {tab === "요람·상태 설정" && <Settings onPolicyChanged={() => setRefresh((r) => r + 1)} />}
      {tab === "엑셀 이관" && <RegistryImports />}
    </section>
  );
}

function Members() {
  const categories = useFetch(api.affiliations, [], []);
  const statuses = useFetch(api.statuses, [], []);
  const [form, setForm] = useState({}),
    [query, setQuery] = useState({}),
    [page, setPage] = useState(0),
    [editing, setEditing] = useState(null),
    [selected, setSelected] = useState([]);
  const request = useFetch(() => api.members({ ...query, page, size: 20 }), [query, page], {
    content: [],
    pageInfo: {},
  });
  const action = useAction();
  const set = (key) => (event) =>
    setForm((f) => ({ ...f, [key]: event.target.value || undefined }));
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
  return (
    <div className="space-y-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(0);
          setSelected([]);
          setQuery(form);
        }}
        className="grid grid-cols-1 lg:grid-cols-5 gap-3"
      >
        <Field label="이름·연락처·차량번호">
          <input className={input} value={form.keyword || ""} onChange={set("keyword")} />
        </Field>
        {[
          ["role", "직분"],
          ["region", "구역"],
          ["department", "부서"],
        ].map(([key, label]) => (
          <Field label={label} key={key}>
            <input className={input} value={form[key] || ""} onChange={set(key)} />
          </Field>
        ))}
        <Field label="교인 상태">
          <select className={input} value={form.status || ""} onChange={set("status")}>
            <option value="">전체</option>
            {statuses.data.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="봉사">
          <select className={input} value={form.serviceId || ""} onChange={set("serviceId")}>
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
          <select className={input} value={form.gender || ""} onChange={set("gender")}>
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
          <select className={input} value={form.sort || "registeredAt"} onChange={set("sort")}>
            <option value="registeredAt">등록일순</option>
            <option value="name">이름순</option>
          </select>
        </Field>
        <button className={button}>검색</button>
      </form>
      <div className="flex flex-wrap gap-2">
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
          {selected.length ? `선택 ${selected.length}명 다운로드` : "현재 필터 다운로드"}
        </button>
      </div>
      {action.error && <Message error>{action.error}</Message>}
      <Loaded request={request}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-5 md:text-body-4">
            <thead>
              <tr>
                {["선택", "이름", "직분 / 구역 / 부서", "연락처", "상태", "관리"].map((label) => (
                  <th key={label} className="p-3 border-b">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {request.data.content.map((m) => (
                <tr key={m.id} className="border-b">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`${m.name} 선택`}
                      checked={selected.includes(m.id)}
                      onChange={(e) =>
                        setSelected((ids) =>
                          e.target.checked ? [...ids, m.id] : ids.filter((id) => id !== m.id),
                        )
                      }
                    />
                  </td>
                  <td className="p-3">
                    <MemberNameLink
                      memberId={m.id}
                      name={m.name}
                      className="text-primary underline"
                    />
                  </td>
                  <td className="p-3">
                    {[m.role, m.region, m.department].filter(Boolean).join(" / ") || "-"}
                  </td>
                  <td className="p-3">
                    <a href={`tel:${m.phone}`}>{m.phone}</a>
                    <button
                      type="button"
                      aria-label={`${m.name} 연락처 복사`}
                      className="ml-2"
                      onClick={() => action.run(() => navigator.clipboard.writeText(m.phone))}
                    >
                      복사
                    </button>
                  </td>
                  <td className="p-3">{m.status}</td>
                  <td className="p-3">
                    <button className={secondary} onClick={() => setEditing(m.id)}>
                      상세·수정
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!request.data.content.length && <Message>조건에 맞는 교인이 없습니다.</Message>}
        <div className="flex items-center gap-4">
          <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className={secondary}>
            이전
          </button>
          <span>
            {page + 1} / {request.data.pageInfo.totalPages || 1}
          </span>
          <button
            disabled={!request.data.pageInfo.hasNext}
            onClick={() => setPage((p) => p + 1)}
            className={secondary}
          >
            다음
          </button>
        </div>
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
function MemberEditor({ id, onBack }) {
  const [hydrated, setHydrated] = useState(null);
  const [form, setForm] = useState(emptyMember),
    [family, setFamily] = useState(""),
    [relationship, setRelationship] = useState("세대주"),
    [memberships, setMemberships] = useState([]),
    [reason, setReason] = useState("");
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
  useEffect(() => {
    if (request.data) {
      const m = request.data[0];
      setForm({ ...emptyMember, ...m, vehicleText: (m.vehicleNumbers || []).join(", ") });
      setFamily(m.family?.id || "");
      setMemberships((m.affiliations || []).map((a) => a.affiliationId));
      setHydrated(request.data);
    }
  }, [request.data]);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const fields = [
    ["name", "이름", "text"],
    ["phone", "연락처", "tel"],
    ["birthDate", "생년월일", "date"],
    ["email", "이메일", "email"],
    ["address", "주소", "text"],
    ["role", "직분", "text"],
    ["region", "구역", "text"],
    ["department", "부서", "text"],
    ["smallGroup", "소그룹", "text"],
    ["baptismDate", "세례·입교일", "date"],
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
    <div className="space-y-5">
      <button className={secondary} onClick={onBack}>
        교인 목록으로
      </button>
      <Loaded request={request}>
        {request.data && hydrated === request.data && (
          <>
            <form onSubmit={save} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {fields.map(([key, label, type]) => (
                <Field key={key} label={label}>
                  <input
                    className={input}
                    type={type}
                    required={key === "name" || key === "phone"}
                    value={form[key] || ""}
                    onChange={set(key)}
                  />
                </Field>
              ))}
              <Field label="교인 사진">
                <input
                  type="file"
                  accept="image/*"
                  disabled={action.busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file)
                      action.run(async () => {
                        const url = await uploadImage(file);
                        setForm((f) => ({ ...f, photoUrl: url }));
                      });
                  }}
                />
                {form.photoUrl && (
                  <img
                    src={form.photoUrl}
                    alt="교인 사진 미리보기"
                    className="w-24 h-28 object-cover rounded-lg"
                  />
                )}
                <button type="button" onClick={() => setForm((f) => ({ ...f, photoUrl: null }))}>
                  사진 제거
                </button>
              </Field>
              <Field label="성별">
                <select className={input} value={form.gender || ""} onChange={set("gender")}>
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
                >
                  <option value="REGULAR">일반</option>
                  <option value="TRANSFER_IN">전입</option>
                </select>
              </Field>
              <Field label="교인 상태">
                <select className={input} value={form.status} onChange={set("status")}>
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
                <textarea className={input} value={form.note || ""} onChange={set("note")} />
              </Field>
              <button className={button} disabled={action.busy}>
                기본정보 저장
              </button>
            </form>
            {id && (
              <>
                <section className="border-t pt-4 space-y-3">
                  <h3 className="text-body-3 font-bold text-grey-10">가족 관계</h3>
                  <Field label="가족">
                    <select
                      className={input}
                      value={family}
                      onChange={(e) => setFamily(e.target.value)}
                    >
                      <option value="">가족 선택</option>
                      {request.data[1].map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="가족 내 관계">
                    <input
                      className={input}
                      value={relationship}
                      onChange={(e) => setRelationship(e.target.value)}
                    />
                  </Field>
                  <button
                    className={secondary}
                    disabled={!family || action.busy}
                    onClick={() =>
                      action.run(async () => {
                        await api.addFamilyMember(family, id, relationship);
                        await request.refetch();
                      })
                    }
                  >
                    가족 지정
                  </button>
                  {request.data[0].family && (
                    <button
                      className={`${secondary} ml-2`}
                      disabled={action.busy}
                      onClick={() =>
                        action.run(async () => {
                          await api.removeFamilyMember(request.data[0].family.id, id);
                          await request.refetch();
                        })
                      }
                    >
                      현재 가족에서 분리
                    </button>
                  )}
                </section>
                <section className="border-t pt-4 space-y-3">
                  <h3 className="text-body-3 font-bold text-grey-10">소속 지정</h3>
                  <p>구역·부서는 각각 1개, 봉사는 여러 개 선택할 수 있습니다.</p>
                  {Object.entries(types).map(([type, label]) => (
                    <fieldset key={type}>
                      <legend className="font-semibold">{label}</legend>
                      <div className="flex flex-wrap gap-4">
                        {request.data[2]
                          .filter(
                            (a) => a.type === type && (a.active || memberships.includes(a.id)),
                          )
                          .map((a) => (
                            <label key={a.id}>
                              <input
                                type="checkbox"
                                checked={memberships.includes(a.id)}
                                disabled={!a.active && !memberships.includes(a.id)}
                                onChange={(e) =>
                                  setMemberships((ids) =>
                                    e.target.checked
                                      ? [...ids, a.id]
                                      : ids.filter((v) => v !== a.id),
                                  )
                                }
                              />{" "}
                              {a.name}
                              {!a.active && " (사용 중지)"}
                            </label>
                          ))}
                      </div>
                    </fieldset>
                  ))}
                  <Field label="소속 변경 사유">
                    <input
                      className={input}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </Field>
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
                </section>
                <section className="border-t pt-4">
                  <h3 className="text-body-3 font-bold text-grey-10">변경 이력</h3>
                  {request.data[4].length ? (
                    <ul>
                      {request.data[4].map((a) => (
                        <li className="py-2 border-b" key={a.id}>
                          <time>{new Date(a.createdAt).toLocaleString("ko-KR")}</time> · {a.reason}
                          <span className="ml-2">
                            처리자{" "}
                            <MemberNameLink
                              memberId={a.actorMemberId}
                              name={a.actorName || "관리자"}
                            />
                          </span>
                          <details>
                            <summary>변경 전·후 확인</summary>
                            <HistoryDifference before={a.before} after={a.after} />
                          </details>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Message>변경 이력이 없습니다.</Message>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
    </div>
  );
}

function Families() {
  const { church } = useChurch();
  const request = useFetch(api.families, [], []);
  const action = useAction();
  const [name, setName] = useState(""),
    [rename, setRename] = useState(""),
    [selected, setSelected] = useState(""),
    [member, setMember] = useState(null),
    [relationship, setRelationship] = useState("세대주"),
    [target, setTarget] = useState("");
  const current = request.data.find((f) => f.id === selected);
  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action.run(async () => {
            const f = await api.saveFamily(null, name);
            setName("");
            await request.refetch();
            setSelected(f.id);
          });
        }}
        className="flex flex-col lg:flex-row lg:items-end gap-2"
      >
        <Field label="새 가족 이름" className="lg:flex-1">
          <input
            className={input}
            value={name}
            required
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <button className={button} disabled={action.busy}>
          가족 만들기
        </button>
      </form>
      <Loaded request={request}>
        <Field label="관리할 가족">
          <select
            className={input}
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value);
              setRename(request.data.find((f) => f.id === e.target.value)?.name || "");
            }}
          >
            <option value="">선택</option>
            {request.data.map((f) => (
              <option value={f.id} key={f.id}>
                {f.name} ({f.members.length}명)
              </option>
            ))}
          </select>
        </Field>
        {!request.data.length && <Message>등록된 가족이 없습니다.</Message>}
        {current && (
          <div className="space-y-4">
            <form
              className="flex flex-col lg:flex-row lg:items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                action.run(async () => {
                  await api.saveFamily(current.id, rename);
                  await request.refetch();
                });
              }}
            >
              <Field label="가족 이름 수정" className="lg:flex-1">
                <input
                  className={input}
                  value={rename}
                  required
                  maxLength={100}
                  onChange={(e) => setRename(e.target.value)}
                />
              </Field>
              <button className={secondary} disabled={action.busy || !rename.trim()}>
                가족 이름 저장
              </button>
            </form>
            <ul>
              {current.members.map((m) => (
                <li key={m.memberId} className="flex items-center gap-3 py-2">
                  <MemberNameLink
                    memberId={m.memberId}
                    name={m.name}
                    className="text-primary underline"
                  />
                  <span>{m.relationship}</span>
                  <button
                    className={secondary}
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        await api.removeFamilyMember(current.id, m.memberId);
                        await request.refetch();
                      })
                    }
                  >
                    분리
                  </button>
                </li>
              ))}
            </ul>
            <MemberPicker
              churchId={church.id}
              label="가족에 추가할 교인"
              value={member?.name || ""}
              onChange={(name, id) => setMember(id ? { name, id } : null)}
            />
            <Field label="가족 내 관계">
              <input
                className={input}
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
              />
            </Field>
            <button
              className={button}
              disabled={!member || action.busy}
              onClick={() =>
                action.run(async () => {
                  await api.addFamilyMember(current.id, member.id, relationship);
                  setMember(null);
                  await request.refetch();
                })
              }
            >
              구성원 추가
            </button>
            <div className="border-t pt-4">
              <Field label="현재 가족을 합칠 대상">
                <select
                  className={input}
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  <option value="">대상 가족 선택</option>
                  {request.data
                    .filter((f) => f.id !== current.id)
                    .map((f) => (
                      <option value={f.id} key={f.id}>
                        {f.name}
                      </option>
                    ))}
                </select>
              </Field>
              <button
                className={`${secondary} mt-2`}
                disabled={!target || action.busy}
                onClick={() =>
                  action.run(async () => {
                    await api.mergeFamily(current.id, target);
                    setSelected(target);
                    setTarget("");
                    await request.refetch();
                  })
                }
              >
                선택한 가족으로 병합
              </button>
            </div>
          </div>
        )}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
    </div>
  );
}

function Affiliations() {
  const { church } = useChurch();
  const request = useFetch(api.affiliations, [], []);
  const action = useAction();
  const empty = {
    type: "POSITION",
    name: "",
    parentId: "",
    leaderMemberId: null,
    sortOrder: 0,
    active: true,
  };
  const [form, setForm] = useState(empty),
    [editing, setEditing] = useState(null),
    [leaderName, setLeaderName] = useState("");
  const set = (key) => (e) =>
    setForm((f) => ({
      ...f,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));
  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action.run(async () => {
            await api.saveAffiliation(editing, {
              ...form,
              parentId: form.parentId || null,
              sortOrder: Number(form.sortOrder),
            });
            setEditing(null);
            setForm(empty);
            setLeaderName("");
            await request.refetch();
          });
        }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-3"
      >
        <Field label="소속 구분">
          <select className={input} disabled={!!editing} value={form.type} onChange={set("type")}>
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
          <select className={input} value={form.parentId || ""} onChange={set("parentId")}>
            <option value="">없음</option>
            {request.data
              .filter((a) => a.type === form.type && a.id !== editing)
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
          churchId={church.id}
          label="담당 교인"
          value={leaderName}
          onChange={(name, id) => {
            setLeaderName(name);
            setForm((f) => ({ ...f, leaderMemberId: id }));
          }}
        />
        <label>
          <input type="checkbox" checked={form.active} onChange={set("active")} /> 사용
        </label>
        <button className={button} disabled={action.busy}>
          {editing ? "소속 수정" : "소속 만들기"}
        </button>
        {editing && (
          <button
            type="button"
            className={secondary}
            onClick={() => {
              setEditing(null);
              setForm(empty);
            }}
          >
            새 소속 입력
          </button>
        )}
      </form>
      <Loaded request={request}>
        {Object.entries(types).map(([type, label]) => (
          <section key={type}>
            <h3 className="text-body-3 font-bold text-grey-10">{label}</h3>
            <ul>
              {request.data
                .filter((a) => a.type === type)
                .map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 py-2 border-b">
                    <span>
                      {a.name} · {a.memberCount}명{!a.active && " · 사용 중지"}
                    </span>
                    {a.leaderMemberId && (
                      <MemberNameLink
                        memberId={a.leaderMemberId}
                        name="담당 교적 보기"
                        className="text-primary underline"
                      />
                    )}
                    <button
                      className={secondary}
                      onClick={() => {
                        setEditing(a.id);
                        setForm(a);
                        setLeaderName("");
                      }}
                    >
                      수정
                    </button>
                    {a.active && (
                      <button
                        className={secondary}
                        disabled={action.busy}
                        onClick={() =>
                          action.run(async () => {
                            await api.deactivateAffiliation(a.id);
                            await request.refetch();
                          })
                        }
                      >
                        사용 중지
                      </button>
                    )}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
    </div>
  );
}

const fieldNames = {
  phone: "연락처",
  address: "주소",
  photoUrl: "사진",
  vehicleNumbers: "차량번호",
  maritalStatus: "결혼 여부",
};
function Changes() {
  const [status, setStatus] = useState("PENDING"),
    [reasons, setReasons] = useState({});
  const request = useFetch(() => api.changes(status), [status], []);
  const action = useAction();
  return (
    <div className="space-y-4">
      <Field label="요청 상태">
        <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="PENDING">승인 대기</option>
          <option value="APPROVED">승인</option>
          <option value="REJECTED">반려</option>
          <option value="">전체</option>
        </select>
      </Field>
      <Loaded request={request}>
        {request.data.length ? (
          request.data.map((r) => (
            <article key={r.id} className="border rounded-xl p-4 space-y-3">
              <MemberNameLink
                memberId={r.memberId}
                name={r.memberName}
                className="font-bold text-primary underline"
              />
              <p>
                {new Date(r.requestedAt).toLocaleString("ko-KR")} · {r.status}
              </p>
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th>항목</th>
                    <th>변경 전</th>
                    <th>요청 값</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(r.changes).map(([key, value]) => (
                    <tr key={key}>
                      <td>{fieldNames[key] || key}</td>
                      <td>
                        <JsonValue value={r.before[key]} />
                      </td>
                      <td>
                        <JsonValue value={value} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {r.status === "PENDING" ? (
                <>
                  <Field label="반려 사유">
                    <input
                      className={input}
                      value={reasons[r.id] || ""}
                      onChange={(e) => setReasons((f) => ({ ...f, [r.id]: e.target.value }))}
                    />
                  </Field>
                  <div className="flex gap-2">
                    <button
                      className={button}
                      disabled={action.busy}
                      onClick={() =>
                        action.run(async () => {
                          await api.approve(r.id);
                          await request.refetch();
                        })
                      }
                    >
                      승인
                    </button>
                    <button
                      className={secondary}
                      disabled={action.busy || !reasons[r.id]?.trim()}
                      onClick={() =>
                        action.run(async () => {
                          await api.reject(r.id, reasons[r.id]);
                          await request.refetch();
                        })
                      }
                    >
                      반려
                    </button>
                  </div>
                </>
              ) : (
                <p>{r.rejectReason || "승인되어 교적에 반영되었습니다."}</p>
              )}
            </article>
          ))
        ) : (
          <Message>해당 상태의 수정 요청이 없습니다.</Message>
        )}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
    </div>
  );
}

function Settings({ onPolicyChanged }) {
  const request = useFetch(() => Promise.all([api.settings(), api.statuses()]), [], null);
  const action = useAction();
  const [settings, setSettings] = useState({}),
    [state, setState] = useState({ code: "", name: "", directoryVisible: false, active: true });
  useEffect(() => {
    if (request.data) setSettings(request.data[0]);
  }, [request.data]);
  return (
    <div className="space-y-6">
      <Loaded request={request}>
        {request.data && (
          <>
            <section>
              <h3 className="text-body-3 font-bold text-grey-10 mb-2">요람 공개 기본값</h3>
              <p className="mb-3 text-grey-6">개인이 따로 선택한 공개 설정을 우선 적용합니다.</p>
              {[
                ["phonePublicDefault", "연락처"],
                ["addressPublicDefault", "주소(동·읍·면)"],
                ["photoPublicDefault", "사진"],
              ].map(([key, label]) => (
                <label className="mr-4" key={key}>
                  <input
                    type="checkbox"
                    checked={!!settings[key]}
                    onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.checked }))}
                  />{" "}
                  {label} 공개
                </label>
              ))}
              <button
                className={`${button} block mt-3`}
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
            </section>
            <section className="border-t pt-4">
              <h3 className="text-body-3 font-bold text-grey-10 mb-3">교인 상태 설정</h3>
              <ul>
                {request.data[1].map((s) => (
                  <li key={s.code} className="flex gap-3 py-2">
                    <span>
                      {s.name} · {s.directoryVisible ? "요람 표시" : "요람 숨김"}
                      {!s.active && " · 사용 중지"}
                    </span>
                    <button className={secondary} onClick={() => setState(s)}>
                      수정
                    </button>
                  </li>
                ))}
              </ul>
              <form
                className="grid grid-cols-1 lg:grid-cols-2 gap-3 mt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  action.run(async () => {
                    await api.saveStatus({
                      ...state,
                      code:
                        state.code ||
                        `CUSTOM_${crypto.randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase()}`,
                    });
                    setState({ code: "", name: "", directoryVisible: false, active: true });
                    await request.refetch();
                  });
                }}
              >
                <Field label="상태 이름">
                  <input
                    required
                    className={input}
                    value={state.name}
                    onChange={(e) => setState((s) => ({ ...s, name: e.target.value }))}
                  />
                </Field>
                <label>
                  <input
                    type="checkbox"
                    checked={state.directoryVisible}
                    onChange={(e) =>
                      setState((s) => ({ ...s, directoryVisible: e.target.checked }))
                    }
                  />{" "}
                  요람 표시
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={state.active}
                    onChange={(e) => setState((s) => ({ ...s, active: e.target.checked }))}
                  />{" "}
                  사용
                </label>
                <button className={button} disabled={action.busy}>
                  상태 저장
                </button>
              </form>
            </section>
          </>
        )}
      </Loaded>
      {action.error && <Message error>{action.error}</Message>}
    </div>
  );
}
