import MemberNameLink from "@/components/common/MemberNameLink";
import { Link, useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useEnabledTabs } from "@/hooks/useEnabledTabs";
import FallbackImage from "@/components/church/FallbackImage";
import EmptyState from "@/components/common/EmptyState";
import MobileSundaySchool from "./MobileSundaySchool";

// 주일학교 부서명 -> 갤러리 공동체명 (갤러리 쪽 명칭이 다른 경우만 매핑)
const GALLERY_COMMUNITY_MAP = {
  대학·청년부: "청년부",
};

function DeptContent({ dept }) {
  const hasWorship = dept.worship?.time || dept.worship?.location;
  const hasPastor = Boolean(dept.pastor?.name);
  const hasActivities = dept.activities?.length > 0;

  return (
    <div className="flex flex-col gap-8">
      {/* 소개 */}
      <div>
        {dept.ageRange && (
          <div className="inline-block px-3 py-1 bg-blue-1 text-blue-7 text-body-5 font-semibold rounded-full mb-4">
            {dept.ageRange}
          </div>
        )}
        <h2 className="text-sub-tit-2 font-bold text-grey-11 mb-2">{dept.key}</h2>
        {dept.vision && <p className="text-body-2 text-blue-6 font-medium mb-4">"{dept.vision}"</p>}
        {dept.description && (
          <div className="text-body-3 text-grey-7 whitespace-pre-line leading-relaxed max-w-2xl">
            {dept.description}
          </div>
        )}
      </div>

      {/* 카드 3열 — 데이터 없는 카드는 통째로 숨긴다 */}
      {(hasWorship || hasPastor || hasActivities) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {hasWorship && (
            <div className="border border-bluegrey-3 rounded-2xl p-6">
              <h3 className="text-sub-tit-5 font-semibold text-grey-10 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-blue-7 inline-block" />
                예배 안내
              </h3>
              <dl className="flex flex-col gap-2 text-body-4">
                {dept.worship.time && (
                  <div className="flex gap-2">
                    <dt className="text-grey-5 w-16 shrink-0">시간</dt>
                    <dd className="text-grey-9">{dept.worship.time}</dd>
                  </div>
                )}
                {dept.worship.location && (
                  <div className="flex gap-2">
                    <dt className="text-grey-5 w-16 shrink-0">장소</dt>
                    <dd className="text-grey-9">{dept.worship.location}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {hasPastor && (
            <div className="border border-bluegrey-3 rounded-2xl p-6">
              <h3 className="text-sub-tit-5 font-semibold text-grey-10 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-blue-7 inline-block" />
                담당 교역자
              </h3>
              <div className="flex gap-8">
                <FallbackImage
                  src={dept.pastor.image}
                  alt={dept.pastor.name}
                  className="w-25 h-30 rounded-lg object-cover shrink-0"
                  fallback={<div className="w-25 h-30 rounded-lg bg-grey-3 shrink-0" />}
                />
                <div>
                  <p className="text-body-3 font-semibold text-grey-11 py-2"><MemberNameLink memberId={dept.pastor.memberId} name={dept.pastor.name} /></p>
                  {dept.pastor.role && (
                    <p className="text-body-5 text-grey-6">{dept.pastor.role}</p>
                  )}
                  {dept.pastor.tel && <p className="text-body-5 text-grey-6">{dept.pastor.tel}</p>}
                </div>
              </div>
            </div>
          )}

          {hasActivities && (
            <div className="border border-bluegrey-3 rounded-2xl p-6">
              <h3 className="text-sub-tit-5 font-semibold text-grey-10 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-blue-7 inline-block" />
                주요 활동
              </h3>
              <ul className="flex flex-col gap-2">
                {dept.activities.map((act) => (
                  <li key={act} className="flex items-center gap-2 text-body-4 text-grey-8">
                    <span className="text-blue-5 text-body-5">-</span>
                    {act}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SundaySchool() {
  const { church } = useChurch();
  const allDepartments = church.sundaySchool ?? [];
  // 메뉴 관리에서 숨긴 주일학교 하위 메뉴는 공개 화면 탭에서도 함께 숨긴다 — 콘텐츠
  // 자체는 관리자 화면에서 보존되지만(SundaySchoolEditor 참고), 메뉴에서 빠진/숨긴
  // 부서는 이 페이지에 노출되지 않아야 한다.
  const enabledKeys = useEnabledTabs(
    "주일학교",
    allDepartments.map((d) => d.key),
  );
  const DEPARTMENTS = allDepartments.filter((d) => enabledKeys.includes(d.key));
  const [searchParams, setSearchParams] = useSearchParams();
  const deptNames = DEPARTMENTS.map((d) => d.key);
  const activeTab = deptNames.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : DEPARTMENTS[0]?.key;
  const dept = DEPARTMENTS.find((d) => d.key === activeTab);

  if (!dept) {
    return (
      <div className="px-4 py-10 md:max-w-[var(--size-1400)] md:mx-auto md:px-8">
        <EmptyState message="등록된 주일학교 부서가 없습니다." />
      </div>
    );
  }

  return (
    <div>
      <div className="md:hidden">
        <MobileSundaySchool
          departments={DEPARTMENTS}
          dept={dept}
          onSelect={(key) => setSearchParams({ tab: key }, { replace: true })}
          galleryName={GALLERY_COMMUNITY_MAP[dept.key] ?? dept.key}
        />
      </div>

      <div className="hidden md:block">
        <div
          className="relative h-[var(--size-250)] bg-blue-9 flex flex-col justify-end overflow-hidden"
          style={
            dept.bgImage
              ? {
                  // oxlint-disable-next-line typescript/restrict-template-expressions -- bgImage는 현재 목업 데이터가 모두 null이라 발생하는 오탐, 추후 이미지 연동 시 string이 됨
                  backgroundImage: `url(${dept.bgImage})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
          <div className="relative max-w-[var(--size-1400)] mx-auto px-4 md:px-8 pb-6 md:pb-8 lg:px-16 xl:px-20 w-full flex items-end justify-between gap-4">
            <div>
              <h1 className="text-headline-4 font-bold text-white">{dept.key}</h1>
            </div>
            <Link
              to={`/갤러리?community=${encodeURIComponent(GALLERY_COMMUNITY_MAP[dept.key] ?? dept.key)}`}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-body-4 font-medium transition-colors border border-white/30 backdrop-blur-sm"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              부서 사진 보러가기
            </Link>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        {/* top은 --header-height로 고정하고 transform만 애니메이션한다 — top 자체를
          transition시키면 sticky 위치 계산과 애니메이션이 간섭해 스크롤 중 탭바가 헤더에서
          떨어진 채로 붕 뜨는 프레임이 생긴다. */}
        <div
          className="border-b border-bluegrey-3 bg-white sticky z-40 transition-transform duration-300 ease-in-out"
          style={{
            top: "var(--header-height)",
            transform: "translateY(calc(var(--header-offset) - var(--header-height)))",
          }}
        >
          <div className="max-w-[var(--size-1400)] mx-auto px-4 md:px-8 lg:px-16 xl:px-20">
            <div className="flex overflow-x-auto">
              {DEPARTMENTS.map((d) => (
                <button
                  key={d.key}
                  onClick={() => setSearchParams({ tab: d.key }, { replace: true })}
                  className={`px-3.5 py-3 text-body-5 md:px-6 md:py-5 md:text-body-2 whitespace-nowrap border-b-2 transition-colors font-medium ${
                    activeTab === d.key
                      ? "border-blue-8 text-blue-8"
                      : "border-transparent text-bluegrey-6 hover:text-bluegrey-10"
                  }`}
                >
                  {d.key}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-[var(--size-1400)] mx-auto px-4 pt-10 pb-30 md:px-8 md:pt-15 md:pb-40 lg:px-16 xl:px-20">
          <DeptContent dept={dept} />
        </div>
      </div>
    </div>
  );
}
