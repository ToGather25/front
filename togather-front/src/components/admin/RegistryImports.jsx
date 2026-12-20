import { useEffect, useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { registryImportApi as api, downloadRegistryFile } from "@/services/registryService";

export default function RegistryImports() {
  const { church } = useChurch();
  const key = `registry-import:${church.id}`;
  const fields = useFetch(api.fields, [], {});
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
  const input = "w-full border rounded-lg p-2",
    button = "px-4 py-2 border rounded-lg disabled:opacity-50";
  return (
    <section className="space-y-5">
      <h3 className="font-bold text-body-2">엑셀 교적 이관</h3>
      <p>
        첫 행에 항목 이름이 있는 엑셀 파일을 올려 주세요. 5MB·5,000명 이내이며, 미리보기만으로는
        교적에 반영되지 않습니다.
      </p>
      <button
        className={button}
        disabled={busy}
        onClick={() =>
          run(async () => downloadRegistryFile(await api.template(), "교적부-템플릿.xlsx"))
        }
      >
        표준 템플릿 다운로드
      </button>
      <label className="block">
        엑셀 파일
        <input
          className={input}
          type="file"
          accept=".xlsx,.xls"
          disabled={running}
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setJob(null);
            setMapping({});
            sessionStorage.removeItem(key);
          }}
        />
      </label>
      <button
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
        미리보기·다시 검증
      </button>
      {job && (
        <>
          <div role="status" className="rounded-lg bg-bluegrey-1 p-4">
            {
              {
                PREVIEW: "미리보기",
                QUEUED: "반영 대기",
                RUNNING: "반영 중",
                COMPLETED: "반영 완료",
                FAILED: "반영 실패",
              }[job.status]
            }{" "}
            · 전체 {job.total}명 / 정상 {job.valid}명 / 오류 {job.failed}명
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
            <p role="alert" className="text-red-7">
              {job.failure}
            </p>
          )}
          {job.status === "PREVIEW" && (
            <>
              <details>
                <summary className="cursor-pointer font-semibold">엑셀 항목 연결 확인·수정</summary>
                <div className="grid sm:grid-cols-2 gap-3 pt-3">
                  {Object.entries(fields.data).map(([field, label]) => (
                    <label key={field}>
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
                <p className="mt-2 text-grey-6">항목 연결을 바꾼 후 ‘다시 검증’을 눌러 주세요.</p>
              </details>
              <label className="block">
                <input
                  type="checkbox"
                  checked={onlyValid}
                  onChange={(e) => setOnlyValid(e.target.checked)}
                />{" "}
                오류 행을 제외하고 정상 행만 반영
              </label>
              <button
                className={`${button} bg-blue-7 text-white`}
                disabled={
                  busy ||
                  !job.valid ||
                  (job.failed > 0 && !onlyValid) ||
                  JSON.stringify(mapping) !== JSON.stringify(job.mapping)
                }
                onClick={() => run(async () => setJob(await api.commit(job.id, onlyValid)))}
              >
                검증한 교적 {onlyValid ? job.valid : job.total}명 반영
              </button>
            </>
          )}
          {job.failed > 0 && (
            <button
              className={button}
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
              className={`${button} ml-2`}
              disabled={busy}
              onClick={() => run(async () => setJob(await api.job(job.id)))}
            >
              진행 상황 다시 확인
            </button>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th>원본 행</th>
                  <th>이름</th>
                  <th>연락처</th>
                  <th>생년월일</th>
                  <th>검증 결과</th>
                </tr>
              </thead>
              <tbody>
                {job.rows.slice(0, 100).map((row) => (
                  <tr key={row.number} className="border-b">
                    <td className="p-2">{row.number}</td>
                    <td>{row.values.name}</td>
                    <td>{row.values.phone}</td>
                    <td>{row.values.birthDate}</td>
                    <td className={row.errors.length ? "text-red-7" : "text-grey-7"}>
                      {row.errors.join(" / ") || "정상"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {job.rows.length > 100 && (
            <p>
              미리보기는 처음 100행을 표시합니다. 전체 검증 건수와 오류 행 다운로드를 확인해 주세요.
            </p>
          )}
        </>
      )}
      {(error || fields.error) && (
        <p role="alert" className="text-red-7">
          {error || "항목 정보를 불러오지 못했습니다."}
        </p>
      )}
    </section>
  );
}
