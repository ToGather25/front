import { useState } from "react";
import { getMembers } from "@/services/memberService";
import { useToast } from "@/contexts/ToastContext";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "text-body-5 font-semibold text-grey-7";
const toggleCls = "text-body-5 text-grey-5 underline shrink-0";

/** 설교자 선택 — 교적부(교인) 검색으로 고르거나, 외부 강사를 위해 "직접 입력"으로 전환한다.
 * YoutubeImportPanel과 같은 패턴(버튼 트리거 검색, 클릭=즉시 선택). 현재 값은 별도 "선택됨"
 * 문구 없이 지금 보고 있는 모드의 입력창 자체(검색어 칸 또는 직접 입력 칸)에 그대로 보인다. */
export default function PreacherSearchPanel({ churchId, value, onChange }) {
  const pushToast = useToast();
  const [mode, setMode] = useState("search"); // "search" | "manual"
  const [keyword, setKeyword] = useState(value || "");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);

  async function handleSearch() {
    if (!keyword.trim()) return;
    setSearching(true);
    try {
      const { members } = await getMembers(churchId, { keyword, size: 10 });
      setResults(members);
    } catch {
      pushToast("교인을 불러오지 못했습니다.", "error");
    } finally {
      setSearching(false);
    }
  }

  if (mode === "manual") {
    return (
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={labelCls}>설교자</label>
          <button type="button" onClick={() => setMode("search")} className={toggleCls}>
            교적부 검색
          </button>
        </div>
        <input
          className={inputCls}
          placeholder="설교자 이름 (직접 입력, 예: 외부 강사)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className={labelCls}>설교자</label>
        <button type="button" onClick={() => setMode("manual")} className={toggleCls}>
          직접 입력 (외부 강사)
        </button>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <input
          className={`${inputCls} flex-1`}
          placeholder="이름으로 교적부 검색"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleSearch())}
        />
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="shrink-0 px-4 py-2.5 rounded-xl bg-primary text-white text-body-5 font-semibold hover:bg-blue-8 transition-colors disabled:opacity-50"
        >
          {searching ? "검색 중..." : "검색"}
        </button>
      </div>
      {results &&
        (results.length === 0 ? (
          <p className="text-body-5 text-grey-5 py-2">검색 결과가 없습니다.</p>
        ) : (
          <div className="max-h-36 overflow-y-auto flex flex-col gap-1.5">
            {results.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange(m.name);
                  setKeyword(m.name);
                  setResults(null);
                }}
                className="text-left px-3 py-2 rounded-lg border border-grey-2 hover:border-primary text-body-5 text-grey-9 transition-colors"
              >
                {m.name}
              </button>
            ))}
          </div>
        ))}
    </div>
  );
}
