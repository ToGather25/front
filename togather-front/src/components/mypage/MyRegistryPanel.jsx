import { useEffect, useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { registryApi as api } from "@/services/registryService";
import MemberNameLink from "@/components/common/MemberNameLink";

const input = "w-full border border-grey-3 rounded-lg px-3 py-2";
const labels = {
  phone: "연락처",
  address: "주소",
  photoUrl: "사진 주소",
  vehicleNumbers: "차량번호",
  maritalStatus: "결혼 여부",
};
export default function MyRegistryPanel() {
  const request = useFetch(() => Promise.all([api.me(), api.myChanges()]), [], null);
  const [form, setForm] = useState({}),
    [visibility, setVisibility] = useState({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [hydrated,setHydrated]=useState(null);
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
  if (request.loading || (request.data && hydrated !== request.data)) return <p role="status">교적 정보를 불러오는 중입니다.</p>;
  if (request.error || !request.data)
    return (
      <section className="border rounded-xl p-4 mb-4">
        <p role="alert">교적 정보를 불러오지 못했습니다. 교적 연결 상태를 교회에 확인해 주세요.</p>
        <button onClick={request.refetch}>다시 시도</button>
      </section>
    );
  const me = request.data[0],
    changes = request.data[1],
    pending = changes.some((r) => r.status === "PENDING");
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
    <section className="border rounded-xl p-4 md:p-6 mb-5 space-y-6 bg-white">
      <div>
        <h2 className="font-bold text-body-2">내 교적</h2>
        <p>
          {me.name} · {me.role || "직분 미입력"} · {me.region || "구역 미입력"} ·{" "}
          {me.department || "부서 미입력"}
        </p>
        <p>
          생년월일 {me.birthDate || "미입력"} · 세례·입교일 {me.baptismDate || "미입력"}
        </p>
        <p className="text-grey-6">이름·생년월일·직분·세례 정보는 교회 관리자가 변경합니다.</p>
      </div>
      <section>
        <h3 className="font-bold mb-2">가족 정보</h3>
        {me.family ? (
          <ul>
            {me.family.members.map((m) => (
              <li key={m.memberId}>
                <MemberNameLink
                  memberId={m.memberId}
                  name={m.name}
                  className="text-blue-7 underline"
                />{" "}
                · {m.relationship}
              </li>
            ))}
          </ul>
        ) : (
          <p>연결된 가족이 없습니다. 교회 관리자에게 문의해 주세요.</p>
        )}
      </section>
      <form onSubmit={submit} className="space-y-3">
        <h3 className="font-bold">교적 수정 요청</h3>
        {pending && (
          <p role="status">검토 중인 요청이 있습니다. 처리 후 새 요청을 제출할 수 있습니다.</p>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            ["phone", "연락처"],
            ["address", "주소"],
            ["vehicleNumbers", "차량번호(쉼표로 구분)"],
          ].map(([key, label]) => (
            <label key={key} className="space-y-1">
              {label}
              <input
                className={input}
                value={form[key] || ""}
                disabled={pending}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
            </label>
          ))}
          <label>
            결혼 여부
            <select
              className={input}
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
        <p className="text-grey-6">사진 변경은 아래 프로필 사진에서 신청할 수 있습니다.</p>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-blue-7 text-white disabled:opacity-50"
          disabled={busy || pending}
        >
          수정 요청 제출
        </button>
      </form>
      <section>
        <h3 className="font-bold mb-2">교적부 공개 설정</h3>
        <p className="text-grey-6 mb-2">로그인한 같은 교회 교인에게 공개할 항목을 선택합니다.</p>
        <div className="flex flex-wrap gap-4">
          {[
            ["phonePublic", "연락처"],
          ["addressPublic", "주소(동·읍·면)"],
            ["photoPublic", "사진"],
          ].map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={!!visibility[key]}
                onChange={(e) => setVisibility((v) => ({ ...v, [key]: e.target.checked }))}
              />{" "}
              {label}
            </label>
          ))}
        </div>
        <button
          type="button"
          className="mt-3 px-4 py-2 border rounded-lg"
          disabled={busy}
          onClick={() => run(() => api.visibility(visibility), "공개 설정을 저장했습니다.")}
        >
          공개 설정 저장
        </button>
      </section>
      <section>
        <h3 className="font-bold mb-2">수정 요청 내역</h3>
        {changes.length ? (
          <ul>
            {changes.map((r) => (
              <li key={r.id} className="border-b py-2">
                <p>
                  {new Date(r.requestedAt).toLocaleString("ko-KR")} ·{" "}
                  {{ PENDING: "승인 대기", APPROVED: "승인", REJECTED: "반려" }[r.status]}
                </p>
                <p>
                  {Object.keys(r.changes)
                    .map((k) => labels[k] || k)
                    .join(", ")}
                </p>
                {r.rejectReason && <p>반려 사유: {r.rejectReason}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p>수정 요청 내역이 없습니다.</p>
        )}
      </section>
      {error && (
        <p role="alert" className="text-red-7">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
