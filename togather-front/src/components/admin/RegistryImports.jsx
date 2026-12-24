import { useEffect, useRef, useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { registryImportApi as api, downloadRegistryFile } from "@/services/registryService";
import Disclosure from "@/components/admin/common/Disclosure";

const stepLabel = "text-body-5 md:text-body-4 font-bold text-primary";

export default function RegistryImports() {
  const { church } = useChurch();
  const key = `registry-import:${church.id}`;
  const fields = useFetch(api.fields, [], {});
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null),
    [mapping, setMapping] = useState({}),
    [job, setJob] = useState(null),
    [onlyValid, setOnlyValid] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const id = sessionStorage.getItem(key);
    if (id)
      api
        .job(id)
        .then((result) => {
          setJob(result);
          setMapping(result.mapping);
        })
        .catch(() => sessionStorage.removeItem(key));
  }, [key]);
  const running = job && ["QUEUED", "RUNNING"].includes(job.status);
  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      api
        .job(job.id)
        .then((result) => {
          if (!cancelled) setJob(result);
        })
        .catch(() => {
          if (!cancelled) setError("진행 상황을 불러오지 못했습니다. 다시 확인해 주세요.");
        });
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job, running]);
  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "처리하지 못했습니다. 파일과 입력 내용을 확인해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  }
  const input =
      "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors",
    button =
      "rounded-xl bg-primary text-white px-4 py-2 md:px-5 md:py-2.5 text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors",
    secondary =
      "rounded-xl border border-grey-3 bg-white text-grey-7 px-4 py-2 md:px-5 md:py-2.5 text-body-5 md:text-body-4 font-medium hover:border-primary hover:text-primary disabled:opacity-50 transition-colors";
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6 space-y-6">
      <div>
        <h2 className="text-sub-tit-5 font-bold text-grey-10 mb-1">엑셀 교적 이관</h2>
        <p className="text-body-5 text-grey-5">
          첫 행에 항목 이름이 있는 엑셀 파일을 올려 주세요. 5MB·5,000명 이내이며, 미리보기만으로는
          교적에 반영되지 않습니다.
        </p>
      </div>

      <div className="space-y-2">
        <p className={stepLabel}>1. 표준 템플릿 다운로드</p>
        <button
          type="button"
          className={secondary}
          disabled={busy}
          onClick={() =>
            run(async () => downloadRegistryFile(await api.template(), "교적부-템플릿.xlsx"))
          }
        >
          표준 템플릿 다운로드
        </button>
      </div>

      <div className="space-y-2">
        <p className={stepLabel}>2. 엑셀 파일 업로드</p>
        <input
          ref={fileInputRef}
          className="sr-only"
          type="file"
          accept=".xlsx,.xls"
          aria-label="엑셀 파일"
          disabled={running}
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setJob(null);
            setMapping({});
            sessionStorage.removeItem(key);
          }}
        />
        <div className="flex items-center gap-3 p-3 border border-grey-2 rounded-2xl">
          <button
            type="button"
            className={secondary}
            disabled={running}
            onClick={() => fileInputRef.current?.click()}
          >
            파일 선택
          </button>
          <span
            className={
              file
                ? "text-body-5 md:text-body-4 font-semibold text-grey-10"
                : "text-body-5 md:text-body-4 text-grey-5"
            }
          >
            {file ? file.name : "선택된 파일 없음"}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className={stepLabel}>3. 미리보기 검증</p>
        <button
          type="button"
          className={button}
          disabled={!file || busy || running}
          onClick={() =>
            run(async () => {
              const result = await api.preview(file, mapping);
              setJob(result);
              setMapping(result.mapping);
              sessionStorage.setItem(key, result.id);
            })
          }
        >
          {job ? "다시 검증" : "미리보기 검증"}
        </button>
        <p className="text-body-5 text-grey-5">
          {job
            ? "항목 연결을 바꿨다면 다시 눌러 결과를 새로 확인하세요."
            : "파일을 올려 형식과 내용을 먼저 확인해요. 이 단계에서는 교적에 반영되지 않아요."}
        </p>
      </div>

      {job && (
        <div className="space-y-4">
          <p className={stepLabel}>4. 결과 확인 및 반영</p>
          <div
            role="status"
            className="rounded-xl bg-blue-1 p-4 text-body-5 md:text-body-4 text-grey-9"
          >
            {
              {
                PREVIEW: "결과 요약",
                QUEUED: "반영 대기",
                RUNNING: "반영 중",
                COMPLETED: "반영 완료",
                FAILED: "반영 실패",
              }[job.status]
            }{" "}
            : 전체 {job.total}명 / 정상 {job.valid}명 / 오류 {job.failed}명
            {job.status !== "PREVIEW" && ` / 처리 ${job.processed}명`}
          </div>
          {running && (
            <progress
              aria-label="교적 이관 진행률"
              max={job.valid || 1}
              value={job.processed}
              className="w-full"
            />
          )}
          {job.failure && (
            <p role="alert" className="text-body-5 text-red-7">
              {job.failure}
            </p>
          )}
          {job.status === "PREVIEW" && (
            <Disclosure
              className="border border-grey-2 rounded-xl p-3"
              buttonClassName="justify-between w-full text-body-5 md:text-body-4 font-semibold text-grey-8"
              summary="엑셀 항목 연결 확인 및 수정"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {Object.entries(fields.data).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex flex-col gap-1.5 text-body-5 md:text-body-4 font-semibold text-grey-7"
                  >
                    {label}
                    <select
                      className={input}
                      value={mapping[field] || ""}
                      disabled={!file}
                      onChange={(e) => setMapping((m) => ({ ...m, [field]: e.target.value }))}
                    >
                      <option value="">연결 안 함</option>
                      {job.headers.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-body-5 text-grey-6">
                항목 연결을 바꾼 후 ‘다시 검증’을 눌러 주세요.
              </p>
            </Disclosure>
          )}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            {job.status === "PREVIEW" && job.failed > 0 && (
              <label className="flex items-center gap-2 text-body-5 md:text-body-4 text-grey-8 md:mr-auto">
                <input
                  type="checkbox"
                  checked={onlyValid}
                  onChange={(e) => setOnlyValid(e.target.checked)}
                  className="w-4 h-4 accent-primary"
                />
                오류 행을 제외하고 정상 행만 반영
              </label>
            )}
            <div className="flex gap-2 md:flex-wrap md:justify-end">
              {job.status === "PREVIEW" && (
                <button
                  type="button"
                  className={`${button} flex-1 md:flex-none`}
                  disabled={
                    busy ||
                    !job.valid ||
                    (job.failed > 0 && !onlyValid) ||
                    JSON.stringify(mapping) !== JSON.stringify(job.mapping)
                  }
                  onClick={() => run(async () => setJob(await api.commit(job.id, onlyValid)))}
                >
                  검증 교인 {onlyValid ? job.valid : job.total}명 반영
                </button>
              )}
              {job.failed > 0 && (
                <button
                  type="button"
                  className={`${secondary} flex-1 md:flex-none`}
                  disabled={busy}
                  onClick={() =>
                    run(async () =>
                      downloadRegistryFile(await api.errors(job.id), "교적부-오류행.xlsx"),
                    )
                  }
                >
                  오류 행 다운로드
                </button>
              )}
              {job.status !== "PREVIEW" && (
                <button
                  type="button"
                  className={`${secondary} flex-1 md:flex-none`}
                  disabled={busy}
                  onClick={() => run(async () => setJob(await api.job(job.id)))}
                >
                  진행 상황 다시 확인
                </button>
              )}
            </div>
          </div>

          {/* 모바일: 카드 목록 */}
          <div className="md:hidden flex flex-col gap-2.5">
            {job.rows.slice(0, 100).map((row) => (
              <div
                key={row.number}
                className={`rounded-xl border p-4 ${
                  row.errors.length ? "border-red-300 bg-red-50" : "border-grey-2 bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-body-5 font-semibold text-grey-10">
                    {row.values.name || "(이름 없음)"}
                  </span>
                  <span className="text-body-6 text-grey-5">{row.number}행</span>
                </div>
                <div className="text-body-5 text-grey-6 font-mono mb-2">
                  {row.values.phone} · {row.values.birthDate}
                </div>
                <p className={`text-body-5 ${row.errors.length ? "text-red-7" : "text-grey-6"}`}>
                  {row.errors.join(" / ") || "정상"}
                </p>
              </div>
            ))}
          </div>

          {/* 데스크톱: 표 */}
          <div className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden overflow-x-auto">
            <table className="w-full border-collapse text-left text-body-5 md:text-body-4">
              <thead>
                <tr className="text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2">
                  <th className="px-4 py-3">원본 행</th>
                  <th className="px-4 py-3">이름</th>
                  <th className="px-4 py-3">연락처</th>
                  <th className="px-4 py-3">생년월일</th>
                  <th className="px-4 py-3">검증 결과</th>
                </tr>
              </thead>
              <tbody>
                {job.rows.slice(0, 100).map((row, i) => (
                  <tr
                    key={row.number}
                    className={i < job.rows.slice(0, 100).length - 1 ? "border-b border-grey-2" : ""}
                  >
                    <td className="px-4 py-3.5 text-grey-6">{row.number}</td>
                    <td className="px-4 py-3.5 text-grey-10 font-semibold">{row.values.name}</td>
                    <td className="px-4 py-3.5 text-grey-6 font-mono">{row.values.phone}</td>
                    <td className="px-4 py-3.5 text-grey-6 font-mono">{row.values.birthDate}</td>
                    <td className={`px-4 py-3.5 ${row.errors.length ? "text-red-7" : "text-grey-7"}`}>
                      {row.errors.join(" / ") || "정상"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {job.rows.length > 100 && (
            <p className="text-body-5 text-grey-5">
              미리보기는 처음 100행을 표시합니다. 전체 검증 건수와 오류 행 다운로드를 확인해 주세요.
            </p>
          )}
        </div>
      )}
      {(error || fields.error) && (
        <p role="alert" className="text-body-5 text-red-7">
          {error || "항목 정보를 불러오지 못했습니다."}
        </p>
      )}
    </div>
  );
}
