import { useChurch } from "@/contexts/ChurchContext";
import { useNavigate } from "react-router";
import { splitWorshipByDay } from "@/utils/worshipSchedule";
import EmptyState from "@/components/common/EmptyState";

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

/** 주일학교는 부서가 여러 개라 세로 리스트보다 2열 카드가 한눈에 보기 좋다. */
function DepartmentGrid({ title, items, onSelect }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-body-3 font-bold text-grey-11 mb-3">{title}</h3>
      <div className="grid grid-cols-2 gap-3">
        {items.map((w) => (
          <button
            key={w.name}
            type="button"
            onClick={() => onSelect(w.name)}
            className="flex flex-col items-start p-4 rounded-xl bg-bluegrey-1 text-left"
          >
            <span className="text-body-4 font-bold text-grey-11">{w.name}</span>
            <span className="text-caption font-semibold text-primary mt-1">{w.time}</span>
            {w.location && <span className="text-caption text-grey-6 mt-0.5">{w.location}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

function ScheduleGroup({ title, items, onSelect }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-body-3 font-bold text-grey-11 mb-3">{title}</h3>
      <ul className="relative flex flex-col gap-3">
        {/* 카드들을 잇는 연속된 선 — 각 점은 카드 세로 중앙에 오므로, 선이 리스트의
         * 첫/마지막 카드 범위를 살짝 벗어나는 것은 의도된 모양이다. */}
        {items.length > 1 && (
          <div className="absolute left-[var(--size-2-5)] top-0 bottom-0 w-px bg-bluegrey-2" />
        )}
        {items.map((w) => (
          <li key={w.name} className="relative flex items-center gap-3">
            <span className="w-1.5 h-1.5 rounded-full bg-grey-5 shrink-0" />
            <button
              type="button"
              onClick={() => onSelect(w.name)}
              className="flex-1 flex items-center justify-between p-4 rounded-xl border border-bluegrey-2 shadow-[var(--shadow-card-sm)] text-left"
            >
              <p className="text-body-5 text-grey-8">
                <span className="text-body-4 font-bold text-grey-11 mr-2">{w.name}</span>
                <span className="font-semibold">{w.time}</span>
                {w.location && (
                  <span className="block text-caption text-grey-6 mt-0.5">장소: {w.location}</span>
                )}
              </p>
              <Icon d="M9 6l6 6-6 6" size={18} className="shrink-0 text-grey-5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MobileWorshipInfo() {
  const { church } = useChurch();
  const navigate = useNavigate();
  const { regular, departments } = church.worshipSchedule;

  // WorshipInfo.jsx(데스크톱)와 같은 분류 기준(splitWorshipByDay) 공유.
  const { sundayWorship, weekdayWorship } = splitWorshipByDay(regular);

  // 예배 카드를 누르면 새 화면을 띄우는 대신, 실제 "예배 목록" 탭으로 이동해 해당
  // 예배가 위로 정렬되어 보이게 한다(같은 라우트라 WordSermon이 state 변화를 감지해 반영).
  function handleSelect(worshipType) {
    void navigate("/말씀?tab=WORSHIP_VIDEO", { state: { worshipType } });
  }

  // worshipSchedule.departments와 sundaySchool은 부서명을 다르게 쓰는 경우가 있다
  // (예: "중등부" vs "중·고등부") — SundaySchool.jsx의 GALLERY_COMMUNITY_MAP과 같은 자리.
  const SUNDAY_SCHOOL_KEY_MAP = { 중등부: "중·고등부" };

  // 주일학교 카드는 예배 목록이 아니라 각 부서 소개 페이지로 보낸다.
  function handleSelectDepartment(name) {
    void navigate(`/주일학교?tab=${encodeURIComponent(SUNDAY_SCHOOL_KEY_MAP[name] ?? name)}`);
  }

  if (sundayWorship.length === 0 && weekdayWorship.length === 0 && departments.length === 0) {
    return (
      <div className="px-5 py-4">
        <EmptyState message="등록된 예배 안내가 없습니다." />
      </div>
    );
  }

  return (
    <div className="px-5 py-4 flex flex-col gap-6">
      <ScheduleGroup title="주일 예배" items={sundayWorship} onSelect={handleSelect} />
      <ScheduleGroup title="평일 예배 및 기도회" items={weekdayWorship} onSelect={handleSelect} />
      <DepartmentGrid title="주일 학교" items={departments} onSelect={handleSelectDepartment} />
    </div>
  );
}
