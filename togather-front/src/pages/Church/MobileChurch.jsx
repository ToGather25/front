import MemberNameLink from "@/components/common/MemberNameLink";
import { useState, useEffect, useRef } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import TabBar from "@/components/common/TabBar";
import EmptyState from "@/components/common/EmptyState";
import KakaoMap from "@/components/common/KakaoMap";
import { useToast } from "@/contexts/ToastContext";
import { kakaoMapLink } from "@/utils/kakaoMapLink";
import { toTransitLegs } from "@/utils/transitLegs";
import { telHref } from "@/utils/contactLinks";
import SearchInput from "@/components/common/SearchInput";
import FallbackImage from "@/components/church/FallbackImage";
import AvatarIcon from "@/assets/web-icon/mypage-user-blue.svg";
import IcoLocation from "@/assets/web-icon/main-location.svg";
import IcoPhone from "@/assets/web-icon/main-phone.svg";
import Vision1 from "@/assets/web-icon/vision-1.png";
import Vision2 from "@/assets/web-icon/vision-2.png";
import Vision3 from "@/assets/web-icon/vision-3.png";
import Vision4 from "@/assets/web-icon/vision-4.png";

const VISION_ICONS = [Vision1, Vision2, Vision3, Vision4];

// 탭 식별자(code)는 기존대로 유지하고, 디자인에 맞춘 짧은 표시 라벨만 따로 둔다.
const TAB_LABELS = { INTRO_SHUTTLE: "차량 운행" };

function Icon({ d, size = 18, strokeWidth = 1.8, className = "" }) {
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

/** ────────── 인사말 ────────── */
export function GreetingTab({ church }) {
  const { title, paragraphs, signature } = church.greeting;
  const { image: pastorImage } = church.staff.headPastor;

  return (
    <div className="px-5 py-5 flex flex-col gap-5">
      <FallbackImage
        src={pastorImage}
        alt="담임목사 사진"
        className="w-full h-80 rounded-xl object-cover border border-bluegrey-2 shadow-[var(--shadow-card-sm)]"
        fallback={
          <div className="w-full h-80 bg-grey-3 rounded-xl flex items-center justify-center border border-bluegrey-2 shadow-[var(--shadow-card-sm)]">
            <img src={AvatarIcon} alt="" className="w-14 h-14 opacity-60" />
          </div>
        }
      />
      <div>
        <h2 className="text-sub-tit-3 font-bold text-grey-11 mb-1.5">{title}</h2>
        <p className="text-body-5 text-primary font-medium">
          {church.name} 홈페이지를 방문해주셔서 감사합니다.
        </p>
      </div>
      <div className="flex flex-col gap-3 text-body-5 text-grey-8 leading-relaxed">
        {paragraphs.map((text, i) => (
          <p key={i} className="whitespace-pre-line">
            {text}
          </p>
        ))}
      </div>
      <p className="text-body-5 text-grey-7 text-right">
        {signature.church} {signature.title}{" "}
        <span className="font-bold text-primary"><MemberNameLink memberId={signature.memberId} name={signature.name} /></span>
      </p>
    </div>
  );
}

/** ────────── 교회 비전 ────────── */
export function VisionTab({ church }) {
  const { mainTitle, mainVerse, items } = church.vision;
  const [openIndex, setOpenIndex] = useState(null);
  const displayItems = (items ?? []).filter((item) => item?.title && item?.desc).slice(0, 4);

  return (
    <div className="px-5 py-5 flex flex-col gap-5">
      <div className="rounded-xl bg-gradient-to-b from-bluegrey-2 to-white py-5 px-6">
        <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-1.5 whitespace-pre-line">
          {mainTitle}
        </h2>
        <p className="text-body-5 text-grey-7 whitespace-pre-line">{mainVerse}</p>
      </div>
      <div className="flex flex-col gap-3">
        {displayItems.map((item, i) => {
          const open = openIndex === i;
          const hasDetail =
            Array.isArray(item.detailedDescription) && item.detailedDescription.length > 0;
          return (
            <div
              key={item.title}
              className="border border-bluegrey-2 shadow-[var(--shadow-card-sm)] rounded-xl p-4"
            >
              <button
                type="button"
                onClick={() => hasDetail && setOpenIndex(open ? null : i)}
                className="w-full flex items-center gap-3 text-left"
              >
                <div className="w-12 h-12 rounded-full bg-blue-1 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={VISION_ICONS[i % VISION_ICONS.length]}
                    alt=""
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-body-4 font-bold text-grey-11">{item.title}</p>
                  <p className="text-caption text-grey-6 leading-relaxed">{item.desc}</p>
                </div>
                {hasDetail && (
                  <Icon
                    d="M6 9l6 6 6-6"
                    size={18}
                    strokeWidth={2}
                    className={`shrink-0 text-grey-5 transition-transform ${open ? "rotate-180" : ""}`}
                  />
                )}
              </button>
              {open && hasDetail && (
                <div className="mt-3 pt-3 border-t border-bluegrey-1 flex flex-col gap-2.5">
                  {item.detailedDescription.map((detail, j) => (
                    <div key={j} className="flex items-start gap-2.5">
                      <div
                        className={`w-1 h-3.5 mt-0.5 shrink-0 rounded-sm ${j === 0 ? "bg-primary" : "bg-bluegrey-2"}`}
                      />
                      <div>
                        <p className="text-caption font-bold text-grey-11">{detail.title}</p>
                        <p className="text-caption text-grey-6">{detail.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** ────────── 교회 연혁 ────────── 데스크톱(History.jsx)과 같은 "스크롤에 따라 점이
 * 타임라인을 따라 내려가는" 효과 — window 스크롤 기준으로 진행률을 계산해 점/채워진
 * 선의 위치를 갱신한다. */
export function HistoryTab({ church }) {
  const { description, foundedYear, items = [] } = church.history ?? {};
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    function handleScroll() {
      // 페이지 맨 위일 때는 점이 선 맨 위(진행률 0)에서 시작해야 한다 — 아래 비율
      // 계산은 뷰포트 중앙 기준이라 그 전에는 이미 진행률이 조금 앞서 있을 수 있다.
      if (window.scrollY <= 0) {
        setActiveIndex(0);
        setScrollProgress(0);
        return;
      }

      const children = Array.from(container.querySelectorAll("[data-history-item]"));
      const viewportCenter = window.innerHeight / 2;

      let closestIndex = 0;
      let closestDistance = Infinity;
      children.forEach((child, index) => {
        const rect = child.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - viewportCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      setActiveIndex(closestIndex);

      const containerRect = container.getBoundingClientRect();
      const progress = (viewportCenter - containerRect.top) / containerRect.height;
      setScrollProgress(Math.max(0, Math.min(1, progress)));
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [items.length]);

  return (
    <div className="px-5 py-5 flex flex-col gap-6">
      <div>
        {description && (
          <p className="text-body-5 text-grey-7 leading-relaxed whitespace-pre-line mb-3">
            {description}
          </p>
        )}
        {foundedYear && (
          <p className="text-sub-tit-1 font-bold text-blue-2 text-center">since {foundedYear}</p>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyState message="등록된 교회 연혁이 없습니다." />
      ) : (
        <div ref={containerRef} className="relative pl-6">
          <div className="absolute left-[var(--size-3)] top-0.5 bottom-0.5 w-0.5 bg-bluegrey-2" />
          <div
            className="absolute left-[var(--size-3)] top-0.5 w-0.5 bg-primary transition-[height] duration-150 ease-out"
            style={{ height: `calc(${scrollProgress * 100}% - var(--size-4))` }}
          />
          <div
            className="absolute left-0 w-2 h-2 rounded-full bg-primary shadow-[var(--shadow-focus-ring-md)] transition-[top] duration-150 ease-out"
            style={{ top: `calc(${scrollProgress * 100}% - var(--size-4))` }}
          />
          <div className="flex flex-col gap-6">
            {items.map((item, i) => (
              <div
                key={i}
                data-history-item
                className={`transition-opacity duration-300 ${Math.abs(i - activeIndex) <= 1 ? "opacity-100" : "opacity-40"}`}
              >
                <h3 className="text-body-3 font-bold text-grey-11 mb-1.5">{item.era}</h3>
                <div className="flex flex-col gap-1">
                  {item.events?.map((event, j) => (
                    <p key={j} className="text-caption text-grey-7">
                      <span className="font-medium text-grey-9">{event.date}</span> ·{" "}
                      {event.content}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** ────────── 섬기는 사람들 ────────── */
function StaffCardMobile({ person, highlight = false }) {
  return (
    <div
      className={`p-4 rounded-xl flex gap-3.5 ${
        highlight ? "shadow-[var(--shadow-card-sm)]" : "border border-bluegrey-2"
      }`}
    >
      <div
        className={`rounded-lg bg-bluegrey-1 shrink-0 overflow-hidden ${
          highlight ? "w-32 h-45" : "w-16 h-20"
        }`}
      >
        {person.image && <img src={person.image} alt="" className="w-full h-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-body-4 font-bold text-grey-11 truncate"><MemberNameLink memberId={person.memberId} name={person.name} /></p>
        {(person.tel || person.email) && (
          <p className="text-caption text-grey-6 mt-0.5">
            {person.tel}
            {person.tel && person.email && " · "}
            {person.email}
          </p>
        )}
        {person.role && (
          <p className="text-caption text-grey-7 mt-1 leading-relaxed">{person.role}</p>
        )}
        {person.education?.length > 0 && (
          <div className="mt-2">
            <p className="text-caption font-semibold text-grey-9">[학력]</p>
            {person.education.map((e, i) => (
              <p key={i} className="text-caption text-grey-6">
                {e}
              </p>
            ))}
          </div>
        )}
        {person.career?.length > 0 && (
          <div className="mt-2">
            <p className="text-caption font-semibold text-grey-9">[약력]</p>
            {person.career.map((c, i) => (
              <p key={i} className="text-caption text-grey-6">
                {c}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function StaffTab({ church }) {
  const {
    headPastor,
    clergy = [],
    elders = [],
    associateElders = [],
    retiredElders = [],
    missionaries = [],
  } = church.staff;
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = (name) => !q || name.toLowerCase().includes(q);

  const GROUPS = [
    ["담임목사", headPastor ? [headPastor] : []],
    ["교역자", clergy],
    ["시무장로", elders],
    ["협동・사역장로", associateElders],
    ["은퇴장로", retiredElders],
    ["파송선교사", missionaries],
  ].filter(([, list]) => list.length > 0);

  function scrollToGroup(label) {
    document
      .getElementById(`church-staff-${label}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const visibleGroups = GROUPS.map(([label, list]) => [label, list.filter((p) => matches(p.name))]);
  const isEmpty = visibleGroups.every(([, list]) => list.length === 0);

  return (
    <div className="px-5 py-4 flex flex-col gap-5">
      <div className="bg-bluegrey-2 -mx-5 -mt-4 px-5 py-4">
        <div className="pb-3">
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름으로 검색하세요."
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {GROUPS.map(([label]) => (
            <button
              key={label}
              type="button"
              onClick={() => scrollToGroup(label)}
              className="shrink-0 h-8 px-3.5 rounded-full border border-bluegrey-3 text-caption text-grey-7"
            >
              # {label}
            </button>
          ))}
        </div>
      </div>
      {isEmpty ? (
        <EmptyState message="해당하는 사람이 없습니다." />
      ) : (
        visibleGroups.map(
          ([label, list]) =>
            list.length > 0 && (
              <div key={label} id={`church-staff-${label}`}>
                <h3 className="text-body-3 font-bold text-grey-11 mb-3">{label}</h3>
                <div className="flex flex-col gap-3">
                  {list.map((p) => (
                    <StaffCardMobile key={p.name} person={p} highlight={label === "담임목사"} />
                  ))}
                </div>
              </div>
            ),
        )
      )}
    </div>
  );
}

/** 층 표기를 "4층"→"4F", "B1층"→"B1" 같은 짧은 탭 라벨로 변환 */
function floorButtonLabel(floor) {
  return floor.startsWith("B") ? floor.replace("층", "") : floor.replace("층", "F");
}

/** "전체"를 골랐을 때 보여줄 층별 시설 한눈에 보기 표 — 사진 없이 "몇 층에 뭐가 있는지"만. */
function FloorOverviewTable({ floors }) {
  return (
    <div className="border border-bluegrey-2 rounded-lg overflow-hidden">
      <div className="grid grid-cols-[4.5rem_1fr] bg-bluegrey-1 text-body-5 font-semibold text-grey-8">
        <div className="px-4 py-2 text-center">층</div>
        <div className="px-4 py-2">시설</div>
      </div>
      <div className="divide-y divide-bluegrey-2">
        {floors.map(({ floor, rooms }) => (
          <div key={floor} className="grid grid-cols-[4.5rem_1fr]">
            <div className="px-4 py-2.5 text-body-5 font-semibold text-grey-10 text-center">
              {floor}
            </div>
            <div className="px-4 py-2.5 text-body-5 text-grey-9">{rooms || "-"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** ────────── 층별 안내 ────────── */
export function FloorTab({ church }) {
  const floorGuide = church.floorGuide ?? [];
  const [selectedIdx, setSelectedIdx] = useState(0); // -1 = 전체
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const matches = (text) => !q || text.toLowerCase().includes(q);

  const matchedIdx = q
    ? floorGuide.findIndex(({ floor, rooms }) => matches(floor) || matches(rooms))
    : -1;
  // 검색어가 있으면 "전체"가 선택돼 있어도 전체에서 찾지 않고 매칭된 층 하나로 좁힌다.
  const displayIdx = q && matchedIdx !== -1 ? matchedIdx : selectedIdx;
  const isAllMode = displayIdx === -1;

  if (floorGuide.length === 0) {
    return (
      <div className="px-5 py-5">
        <EmptyState message="등록된 층별 안내가 없습니다." />
      </div>
    );
  }

  const currentFloor = floorGuide[displayIdx];
  const rooms = isAllMode
    ? []
    : (currentFloor.rooms ?? "")
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);

  return (
    <div className="px-5 py-5 flex flex-col gap-5">
      <SearchInput
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="시설명을 검색하세요."
      />

      <div className="flex gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedIdx(-1)}
          className={`shrink-0 h-8 px-5 rounded-lg text-body-5 font-bold transition-colors ${
            displayIdx === -1 ? "bg-primary border-primary text-white" : "bg-bluegrey-1 text-grey-7"
          }`}
        >
          전체
        </button>
        {floorGuide.map(({ floor }, idx) => (
          <button
            key={floor}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={`shrink-0 h-8 px-5 rounded-lg text-body-5 font-bold transition-colors ${
              idx === displayIdx
                ? "bg-primary border-primary text-white"
                : "bg-bluegrey-1 text-grey-7"
            }`}
          >
            {floorButtonLabel(floor)}
          </button>
        ))}
      </div>

      {isAllMode ? (
        <FloorOverviewTable floors={floorGuide} />
      ) : (
        <>
          <div className="rounded-xl border border-bluegrey-3 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-body-4 font-bold text-grey-11">{currentFloor.floor} 안내도</h3>
              {currentFloor.image && (
                <button
                  type="button"
                  onClick={() => window.open(currentFloor.image, "_blank", "noopener,noreferrer")}
                  className="text-body-5 text-grey-5"
                >
                  확대 +
                </button>
              )}
            </div>
            <div
              className="w-full rounded-lg bg-bluegrey-2 flex items-center justify-center"
              style={{ aspectRatio: "4/3" }}
            >
              {currentFloor.image ? (
                <img
                  src={currentFloor.image}
                  alt={currentFloor.floor}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <span className="text-body-5 text-grey-5">도면 준비중</span>
              )}
            </div>
          </div>

          {rooms.length > 0 && (
            <div>
              <h3 className="text-body-4 font-bold text-grey-11 mb-2">{currentFloor.floor} 시설</h3>
              <p className="py-3 px-4 border border-bluegrey-2 rounded-lg text-body-5 text-grey-10">
                {rooms.join(", ")}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** 주소 끝의 "(동)" 부분을 분리 — "...34 (옥길동)" → { main: "...34", paren: "(옥길동)" } */
function splitAddress(address) {
  const m = address?.match(/^(.*?)\s*(\([^)]+\))\s*$/);
  return m ? { main: m[1], paren: m[2] } : { main: address, paren: null };
}

/** "1호선 역곡역 1번출구" → 배지 번호/색상과 역 이름을 분리. 실제 노선색(1호선 남색·7호선 녹색)에
 * 맞춘 토큰만 매핑해두고, 그 외 번호는 회색 배지로 무난하게 표시한다. */
const LINE_BADGE_COLOR = { 1: "bg-primary", 7: "bg-green" };
function parseSubway(subway) {
  const m = subway?.match(/^(\d+)호선\s*(.*)$/);
  if (!m) return { number: null, label: subway, color: "bg-grey-6" };
  return { number: m[1], label: m[2], color: LINE_BADGE_COLOR[m[1]] ?? "bg-grey-6" };
}

/** ────────── 오시는 길 ────────── */
export function DirectionTab({ church }) {
  const lots = church.parking?.lots ?? [];
  const [selectedLot, setSelectedLot] = useState(0);
  const pushToast = useToast();
  const { main: mainAddress, paren: dong } = splitAddress(church.address);
  // 주소만 검색하면 같은 건물/주소에 등록된 다른 상호가 먼저 뜨는 경우가 있어
  // 교회 이름을 함께 붙여 검색한다(카카오맵이 교회 상호를 인식하면 그쪽을 우선 매칭).
  const kakaoMapUrl = `https://map.kakao.com/link/search/${encodeURIComponent(`${church.name} ${church.address}`)}`;

  async function handleCopyAddress() {
    try {
      await navigator.clipboard.writeText(church.address);
      pushToast("주소가 복사되었습니다");
    } catch {
      // 클립보드 미지원 환경 — 조용히 무시
    }
  }

  return (
    <div className="px-5 py-5 flex flex-col gap-6">
      <KakaoMap
        level={church.location.level}
        address={church.address}
        className="w-full h-48 rounded-xl overflow-hidden"
      />

      <div className="grid grid-cols-2 gap-3">
        <a
          href={kakaoMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center h-11 rounded-xl bg-primary text-body-4 font-bold text-white"
        >
          카카오맵
        </a>
        <button
          type="button"
          onClick={handleCopyAddress}
          className="flex items-center justify-center h-11 rounded-xl bg-bluegrey-2 text-body-4 font-bold text-grey-9"
        >
          주소 복사
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-start gap-2">
          <img src={IcoLocation} className="w-4 h-4 mt-0.5 shrink-0" alt="" />
          <div>
            <p className="text-body-4 font-bold text-grey-11">{mainAddress}</p>
            {dong && (
              <p className="text-caption text-grey-6 mt-0.5">
                {dong} {church.name}
              </p>
            )}
          </div>
        </div>
        {(church.tel || church.fax) && (
          <div className="flex items-center gap-2">
            <img src={IcoPhone} className="w-4 h-4 shrink-0" alt="" />
            <p className="text-caption text-grey-7">
              {church.tel && (
                <a href={telHref(church.tel)} className="hover:text-primary transition-colors">
                  TEL {church.tel}
                </a>
              )}
              {church.tel && church.fax && " · "}
              {church.fax && (
                <a href={telHref(church.fax)} className="hover:text-primary transition-colors">
                  FAX {church.fax}
                </a>
              )}
            </p>
          </div>
        )}
      </div>

      <div>
        <h3 className="text-body-3 font-bold text-grey-11 mb-3">대중교통</h3>
        {church.publicTransit?.length > 0 ? (
          <div className="flex flex-col gap-2">
            {church.publicTransit.map((route, i) => {
              const legs = toTransitLegs(route);
              const [firstLeg, ...restLegs] = legs;
              const lastLeg = legs[legs.length - 1];
              const { number, label, color } = parseSubway(firstLeg?.label);
              return (
                <a
                  key={i}
                  href={kakaoMapLink({
                    label: lastLeg?.label,
                    lat: lastLeg?.lat,
                    lng: lastLeg?.lng,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-white shadow-[var(--shadow-card-sm)]"
                >
                  <span
                    className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-body-5 font-bold text-white ${color}`}
                  >
                    {number ?? "·"}
                  </span>
                  <div className="min-w-0">
                    <p className="text-body-4 font-bold text-grey-11 truncate">{label}</p>
                    {restLegs.length > 0 && (
                      <p className="text-caption text-grey-6">
                        {restLegs.map((leg) => leg.label).join(" → ")}
                      </p>
                    )}
                  </div>
                </a>
              );
            })}
          </div>
        ) : (
          <EmptyState message="정보가 없습니다." />
        )}
      </div>

      {lots.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-body-3 font-bold text-grey-11">주차 안내</h3>
            {lots.length > 1 && (
              <select
                value={selectedLot}
                onChange={(e) => setSelectedLot(Number(e.target.value))}
                className="px-3 py-1.5 border border-bluegrey-3 rounded-lg text-caption text-grey-8 bg-white"
              >
                {lots.map((lot, i) => (
                  <option key={lot.name} value={i}>
                    {lot.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <dl className="flex flex-col gap-2">
            {lots[selectedLot].details.map(({ label, value }) => (
              <div key={label} className="flex gap-3 text-caption">
                <dt className="font-semibold text-grey-9 w-22 shrink-0">{label}</dt>
                <dd className="text-grey-6">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

/** ────────── 차량운행 안내 ────────── */
function ClockIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}

function BusIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8.5 19V21.2M19 19V21.2M3 12H21M3 5.5H21M6.5 15.5H8M16 15.5H17.5M7.8 19H16.2C17.8802 19 18.7202 19 19.362 18.673C19.9265 18.3854 20.3854 17.9265 20.673 17.362C21 16.7202 21 15.8802 21 14.2V6.8C21 5.11984 21 4.27976 20.673 3.63803C20.3854 3.07354 19.9265 2.6146 19.362 2.32698C18.7202 2 17.8802 2 16.2 2H7.8C6.11984 2 5.27976 2 4.63803 2.32698C4.07354 2.6146 3.6146 3.07354 3.32698 3.63803C3 4.27976 3 5.11984 3 6.8V14.2C3 15.8802 3 16.7202 3.32698 17.362C3.6146 17.9265 4.07354 18.3854 4.63803 18.673C5.27976 19 6.11984 19 7.8 19Z" />
    </svg>
  );
}

function RouteCard({ route, index, open, onToggle }) {
  const waypoints = route.waypoints ?? [];
  const destination = route.name.replace(/\s*라인\s*$/, "");

  return (
    <div className={`p-4 rounded-xl bg-white shadow-[var(--shadow-card-sm)]`}>
      <button type="button" onClick={onToggle} className="w-full flex items-center gap-3 text-left">
        <span className="shrink-0 w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white">
          <BusIcon className="w-5 h-5" />
        </span>
        <p className="flex-1 min-w-0">
          <span className="block text-body-4 font-bold text-grey-11">운행코스 {index + 1}</span>
          <span className="text-caption text-grey-6">{destination} 방면</span>
        </p>
        <Icon
          d="M6 9l6 6 6-6"
          size={18}
          strokeWidth={2}
          className={`shrink-0 text-grey-5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && waypoints.length > 0 && (
        <ul className="mt-3 pt-3 border-t border-bluegrey-3 flex flex-col gap-3">
          {waypoints.map((wp, i) => {
            const isEndpoint = i === 0 || i === waypoints.length - 1;
            return (
              <li key={i}>
                <a
                  href={kakaoMapLink({ label: wp.label, lat: wp.lat, lng: wp.lng })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5"
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${isEndpoint ? "border-2 border-primary" : "border-2 border-grey-4 bg-white"}`}
                  />
                  <span className="flex-1 min-w-0 text-body-5 text-grey-9 hover:underline">
                    {wp.label}
                  </span>
                  <span className="text-body-5 font-semibold text-primary">{wp.time}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function TransportTab({ church }) {
  const { routes = [], notes = [], contact } = church.transportGuide ?? {};
  const validRoutes = routes.filter((r) => r.waypoints?.length > 0);
  const [openIdx, setOpenIdx] = useState(0);
  const [banner, ...extraNotes] = notes;

  if (validRoutes.length === 0 && notes.length === 0) {
    return (
      <div className="px-5 py-5">
        <EmptyState message="등록된 차량운행 안내가 없습니다." />
      </div>
    );
  }

  return (
    <div className="px-5 py-5 flex flex-col gap-5">
      {banner && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-bluegrey-1">
          <ClockIcon className="w-4 h-4 mt-0.5 shrink-0 text-grey-6" />
          <p className="text-caption text-grey-7">{banner}</p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {validRoutes.map((route, idx) => (
          <RouteCard
            key={route.name}
            route={route}
            index={idx}
            open={openIdx === idx}
            onToggle={() => setOpenIdx((v) => (v === idx ? null : idx))}
          />
        ))}
      </div>

      {extraNotes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {extraNotes.map((note, i) => (
            <li key={i} className="flex gap-2 text-caption text-grey-7">
              <span className="shrink-0">•</span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
      )}

      {contact && (
        <div>
          <h3 className="text-body-3 font-bold text-grey-11 mb-3">문의</h3>
          <div className="flex items-center justify-between p-4 rounded-xl border border-bluegrey-2">
            <div>
              <p className="text-body-4 font-bold text-grey-11"><MemberNameLink memberId={contact.memberId} name={contact.name} /></p>
              <p className="text-caption text-grey-6 mt-0.5">{contact.phone}</p>
            </div>
            <a
              href={`tel:${contact.phone}`}
              className="shrink-0 w-10 h-10 rounded-full bg-bluegrey-1 flex items-center justify-center"
              aria-label={`${contact.name}에게 전화 걸기`}
            >
              <img src={IcoPhone} className="w-4 h-4" alt="" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

// TABS가 교회마다 다른 라벨/순서(church.nav)로 들어올 수 있고 탭을 숨기면 순서 자체가
// 당겨지므로, 인덱스가 아니라 각 탭의 고정 식별자(code)로 콘텐츠를 고른다(Church.jsx와
// 같은 패턴 — code는 Church.jsx의 ALL_TABS/TAB_CONTENT와 같아야 한다).
const TAB_CONTENT = {
  INTRO_GREETING: GreetingTab,
  INTRO_VISION: VisionTab,
  INTRO_HISTORY: HistoryTab,
  INTRO_STAFF: StaffTab,
  INTRO_FLOOR: FloorTab,
  INTRO_DIRECTION: DirectionTab,
  INTRO_SHUTTLE: TransportTab,
};

export default function MobileChurch({ activeTab, onSelectTab, TABS }) {
  const { church } = useChurch();
  // code가 알려진 7개 중 하나와 일치하지 않으면(church.nav가 이 프론트가 모르는 code를
  // 내려주는 경우 — 과거 데이터 등) 컴포넌트 자리에 undefined가 들어가 렌더가 그대로
  // 깨진다(React error #130) — 첫 탭 콘텐츠로 안전하게 대체한다.
  const ActiveContent = TAB_CONTENT[activeTab] ?? GreetingTab;

  return (
    <div className="w-full">
      <MobilePageHeader title="교회 소개" />
      <TabBar
        tabs={TABS.map((t) => ({ key: t.key, label: TAB_LABELS[t.key] ?? t.label }))}
        activeKey={activeTab}
        onSelect={onSelectTab}
        mobileOnly={false}
      />
      <ActiveContent church={church} />
    </div>
  );
}
