import { useState, useEffect } from "react";
import { Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { josaI } from "@/utils/korean";
import FallbackImage from "./FallbackImage";
import EmptyState from "@/components/common/EmptyState";
import AvatarIcon from "@/assets/web-icon/mypage-user-blue.svg";
import IcoSearch from "@/assets/web-icon/search-grey.svg";

function StaffAvatar({ image, name, className }) {
  return (
    <FallbackImage
      src={image}
      alt={name}
      className={`${className} object-cover shrink-0`}
      fallback={
        <div className={`${className} bg-grey-3 shrink-0 flex items-center justify-center`}>
          <img src={AvatarIcon} alt="" className="w-1/3 h-1/3 opacity-60" />
        </div>
      }
    />
  );
}

function StaffCard({ name, memberId, role, image, titleLabel, highlight, education, career }) {
  // memberId가 있으면 카드 전체를 교적부 상세 링크로 만든다(이름 글자만이 아니라 카드 아무
  // 곳에 올려도 손모양 커서 + 클릭이 되도록) — 없으면 그냥 정보 카드로 둔다.
  const Wrapper = memberId ? Link : "div";
  const wrapperProps = memberId ? { to: `/교적부/${memberId}` } : {};
  return (
    <Wrapper
      {...wrapperProps}
      className={`group border border-bluegrey-3 rounded-2xl p-5 md:p-6 flex gap-5 md:gap-6 transition-all ${
        memberId ? "hover:border-primary hover:bg-blue-1" : ""
      }`}
    >
      <StaffAvatar
        image={image}
        name={name}
        className="w-28 md:w-32 aspect-[3/4] rounded-xl shrink-0"
      />
      <div className="flex flex-col gap-3 py-1 min-w-0">
        <div>
          <p className={`text-body-3 font-bold mb-1 ${highlight ? "text-blue-12" : "text-blue-4"}`}>
            {titleLabel}
          </p>
          <p
            className={`text-sub-tit-3 font-bold text-grey-12 truncate ${memberId ? "group-hover:text-primary transition-colors" : ""}`}
          >
            {name}
          </p>
        </div>
        {role && <p className="text-body-4 text-grey-7 leading-relaxed">{role}</p>}
        {education?.length > 0 && (
          <div>
            <p className="text-body-5 font-semibold text-grey-9">[학력]</p>
            {education.map((e, i) => (
              <p key={i} className="text-body-5 text-grey-6">
                {e}
              </p>
            ))}
          </div>
        )}
        {career?.length > 0 && (
          <div>
            <p className="text-body-5 font-semibold text-grey-9">[약력]</p>
            {career.map((c, i) => (
              <p key={i} className="text-body-5 text-grey-6">
                {c}
              </p>
            ))}
          </div>
        )}
      </div>
    </Wrapper>
  );
}

export default function Staff() {
  const { church } = useChurch();
  const { headPastor, clergy, elders, associateElders, retiredElders, missionaries } = church.staff;

  const GROUPS = {
    교역자: clergy,
    시무장로: elders,
    협동·사역장로: associateElders,
    은퇴장로: retiredElders,
    파송선교사: missionaries,
  };
  // 교역자 탭은 담임목사도 같이 보여주므로 clergy가 비어 있어도 담임목사가 있으면 유지한다 —
  // 그 외 탭은 인원이 한 명도 없으면 눌러도 빈 상태만 뜨니 아예 목록에서 뺀다.
  const STAFF_CHIPS = Object.keys(GROUPS).filter((chip) =>
    chip === "교역자" ? GROUPS[chip].length > 0 || !!headPastor?.name : GROUPS[chip].length > 0,
  );

  const [activeChip, setActiveChip] = useState(() => STAFF_CHIPS[0] ?? "교역자");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const isSearching = q.length > 0;

  function matchesQuery(person) {
    return (
      person?.name?.toLowerCase().includes(q) ||
      person?.role?.toLowerCase().includes(q) ||
      person?.titleLabel?.toLowerCase().includes(q)
    );
  }

  // 검색어가 있으면 직분 탭과 무관하게 전체 인원(담임목사 포함)에서 찾는다 — 탭은
  // 검색어가 없을 때만 목록을 좁히는 용도로 쓴다.
  const allStaff = [
    ...(headPastor?.name ? [{ ...headPastor, titleLabel: "담임목사", highlight: true }] : []),
    ...Object.entries(GROUPS).flatMap(([label, members]) =>
      members.map((p) => ({ ...p, titleLabel: label })),
    ),
  ];

  const chipItems = [
    ...(activeChip === "교역자" && headPastor?.name
      ? [{ ...headPastor, titleLabel: "담임목사", highlight: true }]
      : []),
    ...(GROUPS[activeChip] ?? []).map((p) => ({ ...p, titleLabel: activeChip })),
  ];

  const displayedItems = isSearching ? allStaff.filter(matchesQuery) : chipItems;
  const isEmpty = displayedItems.length === 0;

  // 검색 결과가 현재 선택된 탭과 다른 직분에 있으면, 탭(메뉴) 쪽도 그 결과가 있는
  // 직분으로 따라 움직인다 — FloorGuide가 검색어에 맞는 층으로 자동 이동하는 것과
  // 같은 패턴. 담임목사는 전용 칩이 없으니 "교역자" 칩으로 옮긴다.
  useEffect(() => {
    if (!isSearching) return;
    const firstMatch = allStaff.find(matchesQuery);
    if (!firstMatch) return;
    const chip = firstMatch.titleLabel === "담임목사" ? "교역자" : firstMatch.titleLabel;
    if (STAFF_CHIPS.includes(chip)) setActiveChip(chip);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div>
      {/* 검색 */}
      <div className="relative max-w-[var(--size-300)] mb-6 group">
        <img src={IcoSearch} className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" alt="" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="이름 또는 직책으로 검색하세요."
          className="w-full pl-10 pr-4 py-2.5 border border-bluegrey-3 rounded-xl text-body-3 text-grey-9 placeholder:text-grey-5 focus:border-primary outline-none transition-all"
        />
      </div>

      <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
        {/* 필터 — 모바일: 가로 칩, 데스크톱: 세로 리스트 */}
        <div className="flex flex-wrap gap-2 md:hidden">
          {STAFF_CHIPS.map((chip) => (
            <button
              key={chip}
              onClick={() => setActiveChip(chip)}
              className={`px-5 py-2 rounded-full text-body-3 font-semibold transition-all ${
                activeChip === chip
                  ? "bg-primary text-white"
                  : "border border-bluegrey-3 text-grey-8 hover:border-blue-5 hover:text-primary"
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
        <div className="hidden md:flex md:flex-col md:w-[var(--size-300)] shrink-0 bg-white border border-bluegrey-3 rounded-[var(--size-20)] p-5">
          {STAFF_CHIPS.map((chip, idx) => (
            <div key={chip}>
              <button
                onClick={() => setActiveChip(chip)}
                className={`w-full px-4 py-2.5 rounded-xl text-body-3 font-semibold text-left transition-colors ${
                  activeChip === chip ? "bg-primary text-white" : "text-grey-9 hover:text-primary"
                }`}
              >
                {chip}
              </button>
              {idx !== STAFF_CHIPS.length - 1 && (
                <div className="bg-grey-2 mx-4" style={{ height: "var(--size-0-5)" }} />
              )}
            </div>
          ))}
        </div>

        {/* 콘텐츠 */}
        <div className="flex-1 w-full min-w-0">
          {isEmpty ? (
            <EmptyState
              message={
                isSearching
                  ? "검색 결과가 없습니다."
                  : `해당하는 ${activeChip}${josaI(activeChip)} 없습니다.`
              }
              className="border-none"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
              {displayedItems.map((p) => (
                <StaffCard key={`${p.titleLabel}-${p.name}`} {...p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
