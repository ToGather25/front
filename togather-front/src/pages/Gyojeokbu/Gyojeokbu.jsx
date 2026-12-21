import { useState, useMemo } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/contexts/auth";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { getMemberDirectory } from "@/services/memberService";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import NumberedPagination from "@/components/common/NumberedPagination";
import BubbleLoader from "@/components/common/BubbleLoader";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import IcoPhone from "@/assets/web-icon/main-phone.svg";
import SearchInput from "@/components/common/SearchInput";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Avatar, RoleChip } from "./shared";

const PAGE_SIZE = 8;

/** 이름 첫 글자의 한글 초성(자음)을 뽑는다 — 모바일 명부 목록을 초성별로 묶어 보여줄 때 쓴다. */
const HANGUL_INITIALS = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];
function getInitialConsonant(name) {
  const code = name?.charCodeAt(0);
  if (!code || code < 0xac00 || code > 0xd7a3) return "#";
  return HANGUL_INITIALS[Math.floor((code - 0xac00) / 588)];
}

/* ── Mobile card row ── */
function MemberCard({ m, searchQ, onClick }) {
  const highlight = (text) => {
    if (!searchQ || !text || !text.includes(searchQ)) return text;
    const i = text.indexOf(searchQ);
    return (
      <>
        {text.slice(0, i)}
        <span className="text-blue-6 font-bold">{searchQ}</span>
        {text.slice(i + searchQ.length)}
      </>
    );
  };

  return (
    <div className="w-full flex items-center gap-3 px-4 py-3.5 mb-2.5 rounded-xl bg-white shadow-[var(--shadow-card-xs)] transition-colors">
      <button
        onClick={onClick}
        className="flex-1 min-w-0 flex items-center gap-3 text-left active:opacity-70"
      >
        <Avatar name={m.name} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-body-4 font-bold text-grey-12 truncate">
              {highlight(m.name)}
            </span>
            <RoleChip role={m.role} compact />
          </div>
          <div className="flex items-center gap-1 text-caption text-grey-5 truncate">
            <span className="truncate">
              {[m.region, m.department, m.smallGroup].filter(Boolean).join(" · ")}
              {m.phone ? `${m.phone}` : ""}
            </span>
          </div>
        </div>
      </button>
      {/* 명부 목록에서 바로 전화 연결 — 모바일은 tel: 링크(기획서 4-1(5)) */}
      {m.phone && (
        <a
          href={`tel:${m.phone.replace(/[^0-9+]/g, "")}`}
          onClick={(e) => e.stopPropagation()}
          aria-label={`${m.name}에게 전화 걸기`}
          className="shrink-0 w-9 h-9 rounded-full bg-blue-1 flex items-center justify-center active:bg-blue-2 transition-colors"
        >
          <img src={IcoPhone} className="w-4 h-4" alt="" />
        </a>
      )}
      <svg
        className="w-4 h-4 text-grey-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path d="M9 6l6 6-6 6" />
      </svg>
    </div>
  );
}

/* ── Table row ── */
function MemberRow({ m, isAlt, isLast, searchQ, onClick }) {
  const pushToast = useToast();

  // 명부 테이블에서 바로 전화 연결 — PC는 번호 복사를 지원한다(기획서 4-1(5)).
  // 행 자체도 클릭 시 상세로 이동하므로 복사 버튼 클릭은 전파를 막는다.
  async function handleCopyPhone(e) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(m.phone);
      pushToast("전화번호가 복사되었습니다");
    } catch {
      // 클립보드 API 미지원 환경 — 조용히 무시(번호는 여전히 화면에 보임)
    }
  }

  const highlight = (text) => {
    if (!searchQ || !text || !text.includes(searchQ)) return text;
    const i = text.indexOf(searchQ);
    return (
      <>
        {text.slice(0, i)}
        <span className="text-blue-6 font-bold">{searchQ}</span>
        {text.slice(i + searchQ.length)}
      </>
    );
  };

  const rowBg = isAlt ? "bg-bluegrey-2" : "bg-white";

  return (
    <tr
      onClick={onClick}
      className={`h-16 cursor-pointer transition-colors [&>td]:align-middle ${rowBg} hover:bg-blue-1 ${isLast ? "" : "border-b border-bluegrey-3"}`}
    >
      <td className="pl-10 pr-4 text-center text-body-4 font-semibold whitespace-nowrap text-grey-12">
        {highlight(m.name)}
      </td>
      <td className="px-4 whitespace-nowrap text-center">
        <RoleChip role={m.role} />
      </td>
      <td className="px-4 whitespace-nowrap text-center text-body-4 font-semibold text-grey-9">
        {highlight(m.region) || "-"}
      </td>
      <td className="px-4 whitespace-nowrap text-center text-body-4 font-semibold text-grey-9">
        {m.department || "-"}
      </td>
      <td className="pl-4 whitespace-nowrap text-center text-body-4 font-semibold text-grey-9">
        {highlight(m.smallGroup) || "-"}
      </td>
      <td className="pl-4 pr-10 whitespace-nowrap text-center text-body-5 font-semibold text-grey-9">
        {m.phone ? (
          <button
            onClick={handleCopyPhone}
            title="전화번호 복사"
            className="inline-flex items-center gap-1.5 hover:text-blue-7 transition-colors"
          >
            {highlight(m.phone)}
          </button>
        ) : (
          "-"
        )}
      </td>
    </tr>
  );
}

/* ── Main component ── */
const ROLE_FILTER_DEFS = [
  { k: "전체", match: () => true },
  { k: "장로/권사", match: (m) => /장로|권사/.test(m.role) },
  { k: "안수집사", match: (m) => /안수집사/.test(m.role) },
  { k: "집사", match: (m) => /집사/.test(m.role) && !/안수집사/.test(m.role) },
  { k: "청년", match: (m) => /청년/.test(m.role) },
];

export default function Gyojeokbu({ onOpenMember }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { church } = useChurch();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("전체");
  const [page, setPage] = useState(1);
  const [searchFocused, setSearchFocused] = useState(false);

  const {
    data: members,
    loading,
    error,
  } = useFetch(() => getMemberDirectory(), [church.id], []);

  // 구역은 교회마다 이름이 다르고 관리자가 직접 만들고 지우므로(기획서 2-2), 하드코딩된
  // 구역명 대신 실제로 불러온 명부에 있는 구역만 필터 칩으로 보여준다.
  const filterDefs = useMemo(() => {
    const regions = [...new Set(members.map((m) => m.region).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "ko"),
    );
    return [...ROLE_FILTER_DEFS, ...regions.map((r) => ({ k: r, match: (m) => m.region === r }))];
  }, [members]);

  // 독립된 /교적부 라우트에서는 상세 페이지로 이동하고, 임베드된 맥락(onOpenMember가
  // 주어지는 경우)에서는 같은 패널 안에서 화면만 바꾼다.
  const openMember = onOpenMember ?? ((id) => navigate(`/교적부/${id}`));

  const matches = useMemo(() => {
    const f = filterDefs.find((x) => x.k === filter);
    return members.filter((m) => {
      if (f && !f.match(m)) return false;
      if (!q) return true;
      if (m.name.includes(q)) return true;
      if (m.region?.includes(q)) return true;
      if (m.department?.includes(q)) return true;
      if (m.smallGroup?.includes(q)) return true;
      return false;
    });
  }, [members, filterDefs, q, filter]);

  const pageItems = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // 검색어를 입력했다가 0건이 나온 것과, 그냥 분류/구역 칩만 눌렀는데 해당 교인이 아예
  // 없는 것은 원인이 다르므로 문구를 구분한다 — 전자는 "검색 결과 없음"(오타·철자 확인
  // 유도), 후자는 "해당 분류 교인 없음"(검색한 적이 없으니 검색 안내 문구가 나오면 안 됨).
  const emptyTitle = q
    ? "검색 결과가 없습니다."
    : filter === "전체"
      ? "등록된 교인이 없습니다."
      : `등록된 ${filter} 교인이 없습니다.`;
  const emptyDesc = q ? "이름, 구역, 부서, 소그룹명을 다시 확인해 주세요." : null;

  // 모바일: 페이지 분할 없이 전체 목록을 초성별로 묶어서 보여준다(이름 가나다순).
  const groupedByConsonant = useMemo(() => {
    const sorted = [...matches].sort((a, b) => a.name.localeCompare(b.name, "ko"));
    const groups = [];
    for (const m of sorted) {
      const key = getInitialConsonant(m.name);
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.items.push(m);
      else groups.push({ key, items: [m] });
    }
    return groups;
  }, [matches]);

  if (!currentUser) {
    return (
      <LoginRequiredModal
        message="교적부를 이용하려면 로그인해 주세요."
        onCancel={() => navigate("/")}
      />
    );
  }

  return (
    <div className="bg-white">
      <MobilePageHeader title="교적부" className="md:hidden" />
      <div className="max-w-[var(--size-1400)] mx-auto px-4 md:pt-14 md:px-8 md:pb-28">
        {/* Page title (desktop) */}
        <h1 className="hidden md:block text-[length:var(--size-36)] font-semibold tracking-[var(--size-neg-0-72)] text-black mb-10">
          교적부
        </h1>

        <div className="bg-bluegrey-2 md:bg-transparent -mx-4 md:mx-0 px-4 md:px-0 pb-10 md:pb-0">
        {/* Search + Filter — 모바일: 검색이 위, 필터가 아래로 쌓임 / 데스크톱: 필터+검색 한 줄 */}
        <div className="md:hidden flex flex-col gap-3 pt-5 pb-5">
          <SearchInput
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            onClear={() => {
              setQ("");
              setPage(1);
            }}
            placeholder="이름 또는 휴대폰 번호로 검색하세요."
          />
          <div className="flex gap-1.5 flex-wrap">
            {filterDefs.map((f) => (
              <button
                key={f.k}
                onClick={() => {
                  setFilter(f.k);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-body-5 font-semibold whitespace-nowrap transition-colors border border-bluegrey-4 ${
                  filter === f.k
                    ? "bg-primary text-white"
                    : "bg-bluegrey-2 text-bluegrey-9"
                }`}
              >
                {f.k === "전체" ? `전체 ${members.length}` : f.k}
              </button>
            ))}
          </div>
        </div>

        <div className="hidden md:flex md:items-center md:justify-between gap-4 mb-8">
          <div className="flex gap-2.5 flex-wrap">
            {filterDefs.map((f) => (
              <button
                key={f.k}
                onClick={() => {
                  setFilter(f.k);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full text-body-4 font-semibold whitespace-nowrap transition-colors ${
                  filter === f.k
                    ? "bg-primary text-white"
                    : "bg-bluegrey-2 text-bluegrey-9 hover:bg-blue-1 hover:text-blue-6"
                }`}
              >
                {f.k}
              </button>
            ))}
          </div>

          <div
            className={`flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-bluegrey-2 border w-[var(--size-300)] shrink-0 transition-colors ${
              searchFocused ? "border-blue-6" : "border-transparent"
            }`}
          >
            <img src={IcoSearch} className="w-5 h-5 shrink-0" alt="" />
            <input
              type="text"
              placeholder="이름, 구역 등으로 검색"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className="flex-1 min-w-0 bg-transparent border-0 outline-none text-body-4 text-grey-11 placeholder:text-bluegrey-9"
            />
            {q && (
              <button
                onClick={() => {
                  setQ("");
                  setPage(1);
                }}
                aria-label="검색어 지우기"
                className="w-5 h-5 rounded-full bg-bluegrey-7 text-white text-body-5 flex items-center justify-center shrink-0"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Table (desktop) / Card list (mobile) */}
        <div>
          {loading ? (
            <div className="flex justify-center py-24">
              <BubbleLoader size="sm" />
            </div>
          ) : error ? (
            <EmptyState message="교적부를 불러오지 못했습니다." className="min-h-60 md:min-h-[var(--size-260)]" />
          ) : matches.length === 0 ? (
            <>
              <div className="md:hidden">
                <EmptyState message={emptyTitle} className="min-h-60" />
              </div>
              <div className="hidden md:block rounded-2xl border border-bluegrey-3 py-24 text-center">
                <div className="text-body-4 text-grey-5 mb-2">{emptyTitle}</div>
                {emptyDesc && <div className="text-body-4 text-grey-5">{emptyDesc}</div>}
              </div>
            </>
          ) : (
            <>
              {/* 모바일: 이름 초성별로 묶은 전체 목록 — 컬럼이 많은 테이블은 좁은 화면에서
                  텍스트가 세로로 깨져 읽을 수 없어 카드 리스트로 대체한다 */}
              <div className="md:hidden">
                {groupedByConsonant.map((group) => (
                  <div key={group.key}>
                    <div className="flex items-center gap-2 py-2">
                      <span className="text-caption font-bold text-grey-6">{group.key}</span>
                      <span className="flex-1 h-px bg-bluegrey-4" />
                      <span className="text-caption font-semibold text-blue">{group.items.length}</span>
                    </div>
                    {group.items.map((m) => (
                      <MemberCard key={m.id} m={m} searchQ={q} onClick={() => openMember(m.id)} />
                    ))}
                  </div>
                ))}
              </div>

              {/* 데스크탑: 테이블 */}
              <div className="hidden md:block rounded-2xl border border-bluegrey-3 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-bluegrey-1">
                        {["이름", "직분", "구역", "부서", "소그룹", "전화번호"].map((h, i, arr) => (
                          <th
                            key={h}
                            className={`text-center text-body-5 font-semibold text-bluegrey-8 py-4 whitespace-nowrap ${
                              i === 0 ? "pl-10 pr-4" : i === arr.length - 1 ? "pl-4 pr-10" : "px-4"
                            }`}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pageItems.map((m, i) => (
                        <MemberRow
                          key={m.id}
                          m={m}
                          isAlt={i % 2 === 1}
                          isLast={i === pageItems.length - 1}
                          searchQ={q}
                          onClick={() => openMember(m.id)}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Pagination — 모바일은 초성별 전체 목록이라 페이지 분할이 없다 */}
        {matches.length > PAGE_SIZE && (
          <div className="hidden md:block">
            <NumberedPagination
              total={matches.length}
              perPage={PAGE_SIZE}
              current={page}
              onChange={setPage}
            />
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
