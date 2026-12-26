import { useState, useEffect } from "react";
import { getMembers, getMemberDetail } from "@/services/memberService";
import { useToast } from "@/contexts/ToastContext";
import { formatDotDate } from "@/utils/date";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import IcoClose from "@/assets/web-icon/popup-close.svg";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "text-body-5 font-semibold text-grey-7";
const toggleCls = "text-body-5 text-grey-5 underline shrink-0";

/** 검색 결과 목록에는 직분/사진이 없어(getMembers는 이름/생년월일/연락처만 준다),
 * 고른 사람의 직분·사진까지 같이 채워주려면 상세 조회가 한 번 더 필요하다 — 실패해도
 * 선택 자체는 막지 않고 목록에 있던 연락처만이라도 들고 돌아간다. */
async function fetchMemberExtras(churchId, member) {
  try {
    const detail = await getMemberDetail(churchId, member.id);
    return {
      role: detail.role ?? "",
      phone: detail.phone ?? member.phone ?? "",
      photoUrl: detail.photoUrl ?? "",
    };
  } catch {
    return { role: "", phone: member.phone ?? "", photoUrl: "" };
  }
}

/** 교적부 검색 팝업 — 이름으로 검색해 결과를 고르면 상세(직분/연락처)까지 조회해서
 * onSelect(member, extras)로 올린다. ESC 또는 바깥 클릭으로 닫을 수 있다. */
function MemberSearchModal({ churchId, initialKeyword, onSelect, onClose }) {
  const pushToast = useToast();
  const [keyword, setKeyword] = useState(initialKeyword || "");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [selectingId, setSelectingId] = useState(null);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSearch() {
    if (!keyword.trim()) return;
    setSearching(true);
    try {
      const { members } = await getMembers(churchId, { keyword, size: 10 });
      setResults(members);
      if (members.length === 0) pushToast("검색 결과가 없습니다.", "info");
    } catch {
      pushToast("교인을 불러오지 못했습니다.", "error");
    } finally {
      setSearching(false);
    }
  }

  async function handleSelect(member) {
    setSelectingId(member.id);
    const extras = await fetchMemberExtras(churchId, member);
    onSelect(member, extras);
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-6 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[100vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <MobilePageHeader
          title="교적부 검색"
          onBack={onClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <div className="hidden md:flex items-center gap-1 mb-4">
          <h3 className="flex-1 text-body-3 font-bold text-grey-11">
            교적부 검색
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
          >
            <img src={IcoClose} className="w-4 h-4" alt="" />
          </button>
        </div>
        <div className="px-5 pb-5 md:p-0 flex-1 flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-3">
            <input
              autoFocus
              className={`${inputCls} flex-1`}
              placeholder="이름으로 교적부 검색"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && (e.preventDefault(), handleSearch())
              }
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
          {results && results.length === 0 && (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-body-5 text-grey-5 text-center">
                검색 결과가 없습니다.
              </p>
            </div>
          )}
          {results && results.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {results.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={selectingId != null}
                  onClick={() => handleSelect(m)}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-grey-2 hover:border-primary text-body-5 text-grey-9 transition-colors disabled:opacity-50"
                >
                  {selectingId === m.id ? (
                    "불러오는 중..."
                  ) : (
                    <>
                      <span className="font-semibold">{m.name}</span>
                      {m.birthDate && (
                        <span className="text-grey-5">
                          {formatDotDate(m.birthDate)}
                        </span>
                      )}
                    </>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 사람 이름 입력 공통 컴포넌트 — 기본은 입력칸을 눌러도 타이핑이 안 되고(교적부에
 * 없는 사람과 헷갈리지 않게) 팝업을 열어 교적부에서 검색해 고르게 한다. "직접 입력"을
 * 누르면 자유 텍스트로 전환되어 그때만 직접 타이핑할 수 있다(교적부에 없는 외부
 * 강사 등).
 * 교적부에서 고르면 `onChange(name, memberId, { role, phone, photoUrl })`로
 * 직분/연락처/사진까지 같이 올려준다(상세 조회 포함) — 호출부에서 그런 입력칸이 있으면
 * 그대로 받아 채우면 된다. 직접 입력이면 `onChange(name, null, null)`로 셋째 인자 없이
 * 돌려준다. */
export default function MemberPicker({ churchId, label, value, onChange }) {
  const [mode, setMode] = useState("search"); // "search" | "manual"
  const [modalOpen, setModalOpen] = useState(false);

  if (mode === "manual") {
    return (
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={labelCls}>{label}</label>
          <button
            type="button"
            onClick={() => setMode("search")}
            className={toggleCls}
          >
            교적부 검색
          </button>
        </div>
        <input
          className={inputCls}
          placeholder={`${label} 이름 직접 입력 (교적부에 없는 사람)`}
          value={value}
          onChange={(e) => onChange(e.target.value, null, null)}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className={labelCls}>{label}</label>
        <button
          type="button"
          onClick={() => setMode("manual")}
          className={toggleCls}
        >
          직접 입력
        </button>
      </div>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className={`${inputCls} text-left ${value ? "text-grey-10" : "text-grey-5"}`}
      >
        {value || "교적부에서 검색"}
      </button>
      {modalOpen && (
        <MemberSearchModal
          churchId={churchId}
          initialKeyword={value}
          onClose={() => setModalOpen(false)}
          onSelect={(member, extras) => {
            onChange(member.name, member.id, extras);
            setModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
