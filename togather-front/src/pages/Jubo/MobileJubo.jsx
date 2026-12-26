import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import EmptyState from "@/components/common/EmptyState";
import { useFetch } from "@/hooks/useFetch";
import { useToast } from "@/contexts/ToastContext";
import MemberNameLink from "@/components/common/MemberNameLink";
import { getJuboIssues } from "@/services/juboService";
import { lookupVerseText, parseScriptureRef } from "@/utils/bibleVerse";
import { parseLocalDate } from "@/utils/date";
import CopyIcon from "@/assets/mob-icon/copy-02.svg";

const TABS = ["예배", "소식", "봉사", "예물", "후원"];

function Icon({ d, size = 20, strokeWidth = 1.8, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

function BackButton({ onClick, label = "뒤로" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="w-9 h-9 -ml-2 flex items-center justify-center text-grey-9"
    >
      <Icon d="M15 18l-6-6 6-6" size={22} strokeWidth={2} />
    </button>
  );
}

function cleanRole(role) {
  return (role ?? "").replace(/\s/g, "");
}
function findRoleEntry(order, name) {
  return order?.find((r) => cleanRole(r.role) === name);
}
function shortDateLabel(dateLabel) {
  return (dateLabel ?? "").replace(/^\d+년\s*/, "");
}

/** 주보 week-nav: 날짜 버튼(연/월/주차 선택 시트) + 공유 + PDF 다운로드 */
function WeekNav({ issue, onOpenWeeks, onCopied, onDownloadPdf, isDownloadingPdf }) {
  async function handleShare() {
    const shareData = {
      title: "스마트 주보",
      text: [issue?.issueNo, issue?.dateLabel].filter(Boolean).join(" · "),
      url: window.location.href,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(shareData.url);
        onCopied("링크가 복사되었습니다");
      }
    } catch {
      // 사용자가 공유를 취소했거나 클립보드 미지원 — 조용히 무시
    }
  }

  return (
    <div className="flex items-center justify-between px-5 py-2">
      <button
        type="button"
        onClick={onOpenWeeks}
        className="flex items-center gap-1 px-1.5 py-1 rounded-lg"
      >
        <span className="text-body-3 font-bold text-grey-11">
          {shortDateLabel(issue?.dateLabel)}
        </span>
        <Icon d="M6 9l6 6 6-6" size={18} strokeWidth={2} />
      </button>
      <div className="flex items-center">
        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isDownloadingPdf || !issue}
          aria-label={isDownloadingPdf ? "PDF 생성 중" : "PDF 다운로드"}
          aria-busy={isDownloadingPdf}
          className="w-8 h-8 flex items-center justify-center text-grey-8 disabled:opacity-50"
        >
          {isDownloadingPdf ? (
            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
              />
            </svg>
          ) : (
            <Icon d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 12l4.5 4.5m0 0l4.5-4.5m-4.5 4.5V3" size={18} strokeWidth={1.8} />
          )}
        </button>
        <button
          type="button"
          onClick={handleShare}
          aria-label="공유"
          className="w-9 h-9 flex items-center justify-center text-grey-8"
        >
          <Icon d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7" size={21} />
        </button>
      </div>
    </div>
  );
}

// 교회소개(MobileChurch)/예배·방송(WordTabBar)과 같은 앵커탑 탭 UI — 다만 여기서는 탭마다
// 화면을 바꾸는 대신, 같은 페이지 안에서 해당 섹션으로 스크롤만 이동한다.
function TabBar({ active, onSelect, tabBarRef }) {
  return (
    // 이 화면은 항상 모바일 너비에서만 렌더된다(Jubo.jsx가 md:hidden으로 감쌈) — 모바일
    // 루트 헤더는 더 이상 떠 있지 않으므로(RootLayout의 MobileHeader) top-0로 그냥
    // 고정한다(애니메이션 없음).
    <div
      ref={tabBarRef}
      className="flex px-5 overflow-x-auto touch-pan-x border-b border-bluegrey-2 bg-white sticky top-0 z-40"
    >
      {TABS.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onSelect(t)}
          className={`px-3.5 pb-2 pt-4 text-body-5 whitespace-nowrap border-b-2 transition-colors font-medium ${
            t === active
              ? "border-blue-8 text-blue-8 font-semibold"
              : "border-transparent text-bluegrey-6 hover:text-bluegrey-10"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

function SectionHeading({ children }) {
  return <h2 className="px-5 pt-6 pb-1 text-sub-tit-4 font-bold text-grey-11">{children}</h2>;
}

function Box({ title, note, children }) {
  return (
    <section className="rounded-2xl bg-white shadow-[var(--shadow-card-sm)] overflow-hidden">
      {title && (
        <div className="px-4.5 pt-4.5 pb-3">
          <h3 className="text-sub-tit-5 font-bold text-grey-11">{title}</h3>
          {note && <p className="text-caption text-grey-6 mt-0.5">{note}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/** 예배 순서 role/name 행 목록 — "사회"는 특정 시점에 일어나는 절차가 아니라 예배
 * 전체에 부여된 역할이라 순서 목록에는 보이지 않는다(위 요약 박스에서만 보여준다). */
function OrderRows({ order, sermon, onOpenVerse }) {
  const steps = order.filter((r) => cleanRole(r.role) !== "사회");
  if (steps.length === 0) {
    return <EmptyState message="등록된 예배 순서가 없습니다." />;
  }
  return (
    <dl className="mx-4.5 mb-2.5">
      {steps.map((r, i) => {
        const isScripture = cleanRole(r.role).includes("봉독");
        const isSermon = cleanRole(r.role) === "설교" || cleanRole(r.role) === "말씀";
        return (
          <div
            key={i}
            className="grid grid-cols-[var(--grid-jubo-mobile-row)] gap-3 py-3 border-t border-bluegrey-1 first:border-t-0 text-body-5"
          >
            <dt className="font-semibold text-grey-11">{r.role}</dt>
            <dd className="text-grey-8">
              {isScripture ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenVerse({ scripture: sermon.scripture || r.name, title: sermon.title })
                  }
                  className="inline-flex items-center gap-1 text-primary font-semibold underline"
                >
                  {sermon.scripture || r.name}
                  <Icon d="M9 6l6 6-6 6" size={16} strokeWidth={2} />
                </button>
              ) : isSermon ? (
                r.sermonTitle || sermon.title || r.name
              ) : (
                <MemberNameLink
                  memberId={r.memberId}
                  name={r.name}
                  className="hover:text-primary transition-colors"
                />
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** 수요예배/금요기도회/새벽기도회처럼 요일이 박힌 이름은 "주일예배" 묶음에서 뺀다 —
 * 이런 건 평일 예배라 1부/2부/오후예배와 같은 select에 묶이면 안 된다. */
const WEEKDAY_SERVICE_KEYWORDS = ["수요", "금요", "토요", "새벽"];
function isWeekdayService(label) {
  return WEEKDAY_SERVICE_KEYWORDS.some((kw) => (label ?? "").includes(kw));
}

/** 평일 예배 등 — 기본은 접힌 상태, 누르면 해당 예배 순서를 보여준다. */
function OtherServiceCard({ service, order, sermon, onOpenVerse, open, onToggle }) {
  // 아래 요약은 접이식 카드의 토글 버튼 안에 들어가므로(링크를 버튼 안에 중첩할 수 없어)
  // 이름만 평문으로 보여준다 — 교적부 링크는 펼쳤을 때 보이는 OrderRows 쪽에서 제공한다.
  const leader = findRoleEntry(order, "사회")?.name ?? "-";
  const preacher = findRoleEntry(order, "설교")?.name ?? findRoleEntry(order, "말씀")?.name ?? "-";

  return (
    <section className="rounded-2xl overflow-hidden bg-white shadow-[var(--shadow-card-sm)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 px-4.5 py-3.5 text-left ${open ? "border-b border-bluegrey-2" : ""}`}
      >
        <span>
          <span className="block text-body-4 font-bold text-grey-11">{service.label}</span>
          <span className="text-caption text-grey-6">
            사회 {leader} · 설교 {preacher}
          </span>
        </span>
        <Icon d="M6 9l6 6 6-6" size={20} strokeWidth={2} className={open ? "" : "-rotate-90"} />
      </button>
      {open && <OrderRows order={order} sermon={sermon} onOpenVerse={onOpenVerse} />}
    </section>
  );
}

/** ────────── 예배 탭 ────────── 주일예배(1부/2부/오후예배 등)는 select로 묶어 위에 크게,
 * 그 외 평일 예배(수요/금요/새벽 등)는 접이식 카드로 아래에 따로 보여준다. */
function WorshipPane({ issue, onOpenVerse }) {
  const services = issue.sections.worshipServices;
  const mainServices = services.filter((s) => !isWeekdayService(s.label));
  const weekdayServices = services.filter((s) => isWeekdayService(s.label));

  const [selected, setSelected] = useState(mainServices[0]?.label ?? "");
  // useState의 초깃값은 최초 마운트 시점에만 평가된다 — issue가 이후(예: church.id가
  // placeholder에서 실제 값으로 바뀌며 재조회되는 과정 등)에 다른 내용으로 갱신돼도
  // selected는 그대로 멈춰 있어, 처음 골랐던 라벨이 새 worshipOrder 맵에 없으면 순서가
  // 계속 비어 보인다(수동으로 다른 예배를 눌렀다 돌아오면 그제서야 다시 고르며 고쳐짐).
  // issue가 바뀔 때마다 현재 selected가 여전히 유효한 라벨인지 확인해, 아니면 첫 번째
  // 예배로 다시 맞춘다.
  useEffect(() => {
    if (mainServices.length > 0 && !mainServices.some((s) => s.label === selected)) {
      setSelected(mainServices[0].label);
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [issue]);
  const order = issue.sections.worshipOrder[selected] ?? [];
  const sermon = issue.sections.sermonNote?.title
    ? issue.sections.sermonNote
    : { title: issue.sermonTitle, scripture: issue.verse };

  const [openOther, setOpenOther] = useState(null);

  if (services.length === 0) {
    return (
      <div className="px-5 py-3.5">
        <EmptyState message="등록된 예배 순서가 없습니다." />
      </div>
    );
  }

  const highlightRoles = [
    ["사회", findRoleEntry(order, "사회")],
    ["대표기도", findRoleEntry(order, "대표기도")],
    ["설교", findRoleEntry(order, "설교") ?? findRoleEntry(order, "말씀")],
  ];

  return (
    <div className="px-5 py-3.5 flex flex-col gap-3">
      {mainServices.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sub-tit-5 font-semibold text-grey-11">주일 예배</h3>
            {mainServices.length > 1 && (
              <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
                className="h-9 px-3 rounded-lg border border-bluegrey-3 text-body-5 font-bold text-primary bg-white shrink-0"
              >
                {mainServices.map((s) => (
                  <option key={s.label} value={s.label}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div
            className="grid gap-px my-3 border border-bluegrey-2 rounded-lg overflow-hidden"
            style={{ gridTemplateColumns: `repeat(${highlightRoles.length}, 1fr)` }}
          >
            {highlightRoles.map(([role, entry]) => (
              <div key={role} className="px-2 py-3 text-center bg-bluegrey-1">
                <span className="block text-caption text-grey-6">{role}</span>
                <MemberNameLink
                  memberId={entry?.memberId}
                  name={entry?.name ?? "-"}
                  className="block text-body-4 font-bold text-grey-11 mt-0.5 hover:text-primary transition-colors"
                />
              </div>
            ))}
          </div>

          <OrderRows order={order} sermon={sermon} onOpenVerse={onOpenVerse} />
        </div>
      )}

      {weekdayServices.map((s) => {
        const o = issue.sections.worshipOrder[s.label] ?? [];
        return (
          <OtherServiceCard
            key={s.label}
            service={s}
            order={o}
            sermon={sermon}
            onOpenVerse={onOpenVerse}
            open={openOther === s.label}
            onToggle={() => setOpenOther((v) => (v === s.label ? null : s.label))}
          />
        );
      })}
    </div>
  );
}

/** 소식 항목은 "제목: 내용" 한 문자열로 저장돼 있다 — 첫 번째 콜론만 기준으로 나눠
 * 제목/내용 두 줄로 보여준다(콜론이 없으면 제목 없이 내용 한 줄만). */
function splitNewsItem(item) {
  const idx = item.indexOf(":");
  if (idx === -1) return { title: null, body: item };
  return { title: item.slice(0, idx).trim(), body: item.slice(idx + 1).trim() };
}

/** 번호(01, 02 ...) + 제목 + 열고닫기 헤더 — 소식/봉사/예물/후원 탭이 공유하는
 * 아코디언 카드 하나. 열림 여부와 토글은 부모가 들고 있는다(네 탭 전부 기본 전부
 * 열린 채 각자 따로 닫을 수 있다). */
function NumberedAccordionItem({ index, title, open, onToggle, children }) {
  return (
    <section className="rounded-2xl overflow-hidden bg-white shadow-[var(--shadow-card-sm)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-4 py-3.5"
      >
        <span className="text-body-4 font-bold text-grey-11">
          <span className="text-primary mr-1.5">{String(index + 1).padStart(2, "0")}</span>
          {title}
        </span>
        <Icon d="M6 9l6 6 6-6" size={20} strokeWidth={2} className={open ? "" : "-rotate-90"} />
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </section>
  );
}

/** 봉사/예물/후원처럼 "기본 전부 열림, 각자 따로 닫기"만 필요한 패널이 공유하는 상태 —
 * 닫힌 인덱스만 Set으로 들고 있으면 기본값(빈 Set = 전부 열림)과 토글이 둘 다 간단하다. */
function useAllOpenAccordion() {
  const [closed, setClosed] = useState(() => new Set());
  function toggle(i) {
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }
  return { isOpen: (i) => !closed.has(i), toggle };
}

/** ────────── 소식 탭 ────────── */
function NewsPane({ news }) {
  const { isOpen, toggle } = useAllOpenAccordion();

  if (news.length === 0) {
    return (
      <div className="px-5 py-3.5">
        <EmptyState message="등록된 소식이 없습니다." />
      </div>
    );
  }

  return (
    <div className="px-5 py-3.5 flex flex-col gap-3">
      {news.map((group, i) => (
        <NumberedAccordionItem
          key={group.title}
          index={i}
          title={group.title}
          open={isOpen(i)}
          onToggle={() => toggle(i)}
        >
          <ul className="flex flex-col gap-3.5">
            {group.items.map((item, j) => {
              const { title, body } = splitNewsItem(item);
              return (
                <li key={j}>
                  {title && (
                    <div className="flex items-center gap-1.5">
                      <span className="w-1 h-4 rounded-full bg-blue-3 shrink-0" />
                      <span className="text-body-4 font-bold text-grey-10">{title}</span>
                    </div>
                  )}
                  <p
                    className={`text-body-5 text-grey-6 leading-relaxed ${title ? "mt-1 ml-2.5" : ""}`}
                  >
                    {title ? body : `※ ${body}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </NumberedAccordionItem>
      ))}
    </div>
  );
}

/** ────────── 봉사 탭 ────────── */
function ServePane({ issue }) {
  const volunteer = issue.sections.volunteer;
  const { isOpen, toggle } = useAllOpenAccordion();

  if (volunteer.length === 0) {
    return (
      <div className="px-5 py-3.5">
        <EmptyState message="등록된 봉사 안내가 없습니다." />
      </div>
    );
  }
  return (
    <div className="px-5 py-3.5 flex flex-col gap-3">
      <h3 className="text-body-3 font-semibold text-grey-11">다음주 예배위원</h3>
      <div className="flex flex-col gap-3">
        {volunteer.map((r, i) => (
          <NumberedAccordionItem
            key={r.role}
            index={i}
            title={r.role}
            open={isOpen(i)}
            onToggle={() => toggle(i)}
          >
            <div className="flex gap-4 text-body-5 text-grey-8">
              <span>
                <span className="text-grey-5">1부</span>{" "}
                <MemberNameLink
                  memberId={r.part1MemberId}
                  name={r.part1 || "-"}
                  className="hover:text-primary transition-colors"
                />
              </span>
              <span>
                <span className="text-grey-5">2부</span>{" "}
                <MemberNameLink
                  memberId={r.part2MemberId}
                  name={r.part2 || "-"}
                  className="hover:text-primary transition-colors"
                />
              </span>
            </div>
          </NumberedAccordionItem>
        ))}
      </div>
    </div>
  );
}

/** ────────── 예물 탭 ────────── */
function OfferPane({ church, offering, onCopied }) {
  const profile = church.profile;
  const { isOpen, toggle } = useAllOpenAccordion();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(profile.offeringAccountNumber);
      onCopied("계좌번호가 복사되었습니다");
    } catch {
      // 클립보드 미지원 환경 — 조용히 무시
    }
  }

  return (
    <div className="px-5 py-3.5 flex flex-col gap-3">
      <Box title="온라인 헌금 계좌" note="현금을 준비하지 못한 경우 계좌로 드릴 수 있습니다.">
        <div className="relative mx-4.5 mb-4 p-4 rounded-xl bg-bluegrey-1 flex flex-col gap-1.5">
          {profile?.offeringAccountNumber ? (
            <>
              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-primary underline underline-offset-2 decoration-primary/40"
                >
                  <span className="text-caption font-medium">{profile.offeringBankName}</span>{" "}
                  <span className="text-sub-tit-5 font-bold tabular-nums">
                    {profile.offeringAccountNumber}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="계좌번호 복사"
                  className="shrink-0 pl-2"
                >
                  <img src={CopyIcon} className="w-3 h-3 shrink-0" alt="" />
                </button>
              </div>
              <div className="text-body-5 text-grey-7">예금주: {profile.offeringAccountHolder}</div>
              {profile.offeringNote && (
                <p className="text-caption text-grey-6 mt-1">{profile.offeringNote}</p>
              )}
            </>
          ) : (
            <p className="text-body-5 text-grey-6">등록된 헌금 계좌 안내가 없습니다.</p>
          )}
        </div>
      </Box>

      {offering.map((group, i) => (
        <NumberedAccordionItem
          key={group.title}
          index={i}
          title={group.title}
          open={isOpen(i)}
          onToggle={() => toggle(i)}
        >
          <p className="text-body-5 text-grey-7 leading-relaxed">{group.items.join(", ")}</p>
        </NumberedAccordionItem>
      ))}
    </div>
  );
}

/** ────────── 후원 탭 ────────── */
function SupportPane({ support }) {
  const { isOpen, toggle } = useAllOpenAccordion();

  if (support.length === 0) {
    return (
      <div className="px-5 py-3.5">
        <EmptyState message="등록된 후원 기관이 없습니다." />
      </div>
    );
  }
  return (
    <div className="px-5 py-3.5 flex flex-col gap-3">
      {support.map((row, i) => (
        <NumberedAccordionItem
          key={i}
          index={i}
          title={row.organization}
          open={isOpen(i)}
          onToggle={() => toggle(i)}
        >
          <div className="flex flex-col gap-0.5 text-body-5 text-grey-7">
            {row.target && (
              <p>
                <span className="text-grey-5">대상</span> {row.target}
              </p>
            )}
            {row.region && (
              <p>
                <span className="text-grey-5">후원구역</span> {row.region}
              </p>
            )}
          </div>
        </NumberedAccordionItem>
      ))}
    </div>
  );
}

/** ────────── 성경 본문 서브스크린 ────────── */
function VerseScreen({ issue, override, onBack }) {
  const navigate = useNavigate();
  const [size, setSize] = useState("m");
  const sermon = issue.sections.sermonNote?.title
    ? issue.sections.sermonNote
    : { title: issue.sermonTitle, scripture: issue.verse };
  // 클릭한 "성경봉독" 행의 표기(worshipOrder)가 sermonNote보다 믿을 수 있는 출처다 —
  // sermonNote가 채워져 있어도 scripture 필드 자체는 비어 있을 수 있다.
  const scripture = override?.scripture || sermon.scripture;
  const title = override?.title || sermon.title;
  const text = lookupVerseText(scripture);
  const sizeClass = { s: "text-body-5", m: "text-body-3", l: "text-sub-tit-5" }[size];

  return (
    <div className="fixed inset-0 bg-white z-[60] flex flex-col">
      <header className="h-14 grid grid-cols-[var(--grid-mobile-header)] items-center px-2 shadow-sm shrink-0">
        <BackButton onClick={onBack} />
        <h2 className="text-center text-body-3 font-bold text-grey-11">성경 본문</h2>
        <span />
      </header>
      <div className="flex-1 overflow-y-auto">
        <div className="px-5 pt-4 flex flex-col gap-2">
          <span className="self-start px-2.5 py-1 rounded-md bg-bluegrey-1 text-primary text-caption font-semibold">
            이번 주 설교 본문
          </span>
          <h1 className="text-sub-tit-3 font-bold text-grey-11">{scripture}</h1>
          <p className="text-body-5 text-grey-6">{title}</p>
        </div>
        <div className="flex gap-2 px-5 py-3">
          {[
            ["s", "작게"],
            ["m", "보통"],
            ["l", "크게"],
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setSize(v)}
              className={`h-8.5 px-3.5 rounded-lg border text-body-5 ${
                v === size
                  ? "bg-bluegrey-1 border-primary text-primary font-semibold"
                  : "border-bluegrey-3 text-grey-6"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={`mx-5 p-5 rounded-2xl bg-bluegrey-1 leading-loose break-keep ${sizeClass}`}>
          {text ?? <span className="text-grey-5">본문을 찾을 수 없습니다.</span>}
        </div>
        <div className="px-5 pt-5">
          <button
            type="button"
            onClick={() =>
              navigate("/말씀/읽기", {
                state: { ...parseScriptureRef(scripture), skipChoose: true },
              })
            }
            className="w-full h-12 rounded-full bg-primary text-white text-body-4 font-bold"
          >
            성경 읽기로 이동
          </button>
        </div>
      </div>
    </div>
  );
}

/** ────────── 지난 주보 선택 시트 (연/월/주차) ────────── */
function weekOfMonth(day) {
  return Math.ceil(day / 7);
}

function JuboWeekSheet({ issues, currentId, onSelect, onClose }) {
  const parsed = issues
    .map((i) => ({ issue: i, date: parseLocalDate(i.date) }))
    .filter((x) => x.date);
  const current = parsed.find((x) => String(x.issue.id) === String(currentId));
  const [y, setY] = useState(current?.date.getFullYear() ?? new Date().getFullYear());
  const [m, setM] = useState(current?.date.getMonth() ?? new Date().getMonth());

  const monthsWithIssue = new Set(
    parsed.filter((x) => x.date.getFullYear() === y).map((x) => x.date.getMonth()),
  );

  const weeksInMonth = parsed
    .filter((x) => x.date.getFullYear() === y && x.date.getMonth() === m)
    .reduce((acc, x) => {
      acc[weekOfMonth(x.date.getDate())] = x.issue;
      return acc;
    }, {});

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-grey-12/45"
      />
      <div className="absolute left-0 right-0 bottom-0 max-h-[85vh] overflow-y-auto bg-white rounded-t-[var(--size-22)] pt-2.5 px-5 pb-6">
        <div className="w-10 h-1 rounded-full bg-bluegrey-3 mx-auto mb-3.5" />
        <h3 className="text-body-3 font-bold text-grey-11 mb-3">지난 주보</h3>

        <div className="flex items-center justify-center gap-6 pb-4">
          <button
            type="button"
            onClick={() => setY((v) => v - 1)}
            aria-label="이전 해"
            className="w-8 h-8 rounded-full border border-bluegrey-3 flex items-center justify-center"
          >
            <Icon d="M15 6l-6 6 6 6" size={16} />
          </button>
          <span className="text-sub-tit-4 font-bold text-grey-11">{y}년</span>
          <button
            type="button"
            onClick={() => setY((v) => v + 1)}
            aria-label="다음 해"
            className="w-8 h-8 rounded-full border border-bluegrey-3 flex items-center justify-center"
          >
            <Icon d="M9 6l6 6-6 6" size={16} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {Array.from({ length: 12 }, (_, i) => i).map((i) => {
            const has = monthsWithIssue.has(i);
            const on = i === m;
            return (
              <button
                key={i}
                type="button"
                disabled={!has}
                onClick={() => setM(i)}
                className={`h-13 rounded-lg border text-body-4 disabled:opacity-35 disabled:text-grey-4 ${
                  on
                    ? "bg-primary border-primary text-white font-bold"
                    : "border-bluegrey-3 text-grey-9"
                }`}
              >
                {i + 1}월
              </button>
            );
          })}
        </div>

        <p className="text-caption text-grey-6 mb-2">주차를 선택하세요.</p>
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((w) => {
            const matched = weeksInMonth[w];
            const active = matched && String(matched.id) === String(currentId);
            return (
              <button
                key={w}
                type="button"
                disabled={!matched}
                onClick={() => matched && onSelect(matched.id)}
                className={`h-11 rounded-lg border text-body-4 disabled:opacity-35 disabled:text-grey-4 ${
                  active
                    ? "bg-primary border-primary text-white font-bold"
                    : "border-bluegrey-3 text-grey-9"
                }`}
              >
                {w}주
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function MobileJubo({
  church,
  issue,
  loading,
  onSelectIssue,
  initialTab,
  onDownloadPdf,
  isDownloadingPdf,
}) {
  const [tab, setTab] = useState(TABS.includes(initialTab) ? initialTab : "예배");
  const tabBarRef = useRef(null);

  // 탭마다 화면을 바꾸지 않고, 같은 페이지 안에서 해당 섹션으로 스크롤만 이동한다.
  // 탭바가 헤더 바로 아래 sticky로 붙어 있어 scrollIntoView만 쓰면 섹션 제목이 탭바에
  // 가려지므로, 헤더+탭바 높이를 뺀 위치로 직접 스크롤한다.
  function scrollToSection(label, behavior = "smooth") {
    setTab(label);
    const el = document.getElementById(`jubo-section-${label}`);
    if (!el) return;
    const headerOffset =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-offset")) ||
      0;
    const tabBarHeight = tabBarRef.current?.offsetHeight ?? 0;
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset - tabBarHeight;
    window.scrollTo({ top, behavior });
  }

  // 검색 등 같은 /주보 경로의 다른 tab 쿼리로 이동하면 컴포넌트가 리마운트되지 않고
  // initialTab prop만 바뀐다 — 탭 활성 표시를 맞추고, 주보 데이터가 준비돼 있으면
  // 해당 섹션으로 스크롤한다(처음 진입 시에는 애니메이션 없이 바로 이동).
  useEffect(() => {
    if (!TABS.includes(initialTab)) return;
    setTab(initialTab);
    if (!issue) return;
    const raf = requestAnimationFrame(() => scrollToSection(initialTab, "auto"));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, issue]);

  // 탭 클릭으로 스크롤할 때만 setTab을 호출해서, 손으로 직접 스크롤(스와이프)할 땐 탭이
  // 그대로 멈춰 있던 문제 — 스크롤할 때마다 탭바 바로 아래 기준선을 넘어선 마지막 섹션을
  // 찾아 활성 탭을 맞춘다(섹션 순서 = TABS 순서라 마지막으로 통과한 섹션이 곧 현재 보고
  // 있는 섹션).
  useEffect(() => {
    let ticking = false;
    function syncActiveTab() {
      const headerOffset =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--header-offset"),
        ) || 0;
      const tabBarHeight = tabBarRef.current?.offsetHeight ?? 0;
      const line = headerOffset + tabBarHeight + 1;
      let current = TABS[0];
      for (const label of TABS) {
        const el = document.getElementById(`jubo-section-${label}`);
        if (el && el.getBoundingClientRect().top <= line) current = label;
      }
      setTab((prev) => (prev === current ? prev : current));
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        syncActiveTab();
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [subScreen, setSubScreen] = useState(null); // null | "verse" | "weeks"
  const [verseOverride, setVerseOverride] = useState(null);
  const pushToast = useToast();

  const { data: issues = [] } = useFetch(() => getJuboIssues(church.id), [church.id], []);

  // issue가 한 번 세팅된 뒤에도(예: church.id가 placeholder에서 실제 값으로 바뀌며
  // 다시 조회되는 등) loading이 다시 true가 될 수 있다 — 그때도 이전 issue를 그대로
  // 보여주면 교체되는 순간까지 내용이 비거나 섞여 보일 수 있어, loading 중에는 항상
  // 로더만 보여주고 issue가 준비된 뒤에만 본문을 그린다.
  if (!issue || loading) {
    return (
      <div className="relative w-full min-h-[var(--h-dvh-minus-header-nav)]">
        <MobilePageHeader title="스마트 주보" />
        <div className="px-5 py-3.5">
          <EmptyState
            message={loading ? "주보를 불러오는 중입니다." : "발행된 주보가 없습니다."}
            className="min-h-[50vh]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-[var(--h-dvh-minus-header-nav)]">
      <MobilePageHeader title="스마트 주보" />
      <WeekNav
        issue={issue}
        onOpenWeeks={() => setSubScreen("weeks")}
        onCopied={pushToast}
        onDownloadPdf={onDownloadPdf}
        isDownloadingPdf={isDownloadingPdf}
      />
      <TabBar active={tab} onSelect={scrollToSection} tabBarRef={tabBarRef} />

      <section id="jubo-section-예배">
        <SectionHeading>예배</SectionHeading>
        <WorshipPane
          issue={issue}
          onOpenVerse={(v) => {
            setVerseOverride(v);
            setSubScreen("verse");
          }}
        />
      </section>
      <section id="jubo-section-소식">
        <SectionHeading>소식</SectionHeading>
        <NewsPane news={issue.sections.news} />
      </section>
      <section id="jubo-section-봉사">
        <SectionHeading>봉사</SectionHeading>
        <ServePane issue={issue} />
      </section>
      <section id="jubo-section-예물">
        <SectionHeading>예물</SectionHeading>
        <OfferPane church={church} offering={issue.sections.offering} onCopied={pushToast} />
      </section>
      <section id="jubo-section-후원">
        <SectionHeading>후원</SectionHeading>
        <SupportPane support={issue.sections.support} />
      </section>

      {subScreen === "verse" && (
        <VerseScreen issue={issue} override={verseOverride} onBack={() => setSubScreen(null)} />
      )}
      {subScreen === "weeks" && (
        <JuboWeekSheet
          issues={issues}
          currentId={issue.id}
          onSelect={(id) => {
            onSelectIssue(id);
            setSubScreen(null);
          }}
          onClose={() => setSubScreen(null)}
        />
      )}
    </div>
  );
}
