import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import IcoSearch from "@/assets/web-icon/search-grey.svg";

/** "전체"를 골랐을 때 보여줄 층별 시설 한눈에 보기 표 — 사진 없이 "몇 층에 뭐가 있는지"만. */
function FloorOverviewTable({ floors }) {
  return (
    <div className="border border-bluegrey-3 rounded-xl overflow-hidden">
      <div className="grid grid-cols-[8rem_1fr] bg-bluegrey-1 text-body-5 font-semibold text-grey-8">
        <div className="px-4 py-2.5 text-center">층</div>
        <div className="px-4 py-2.5">시설</div>
      </div>
      <div className="divide-y divide-bluegrey-2">
        {floors.map(({ floor, rooms }) => (
          <div key={floor} className="grid grid-cols-[8rem_1fr]">
            <div className="px-4 py-3 text-body-4 font-semibold text-grey-10 text-center">{floor}</div>
            <div className="px-4 py-3 text-body-4 text-grey-9">{rooms || "-"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FloorGuide() {
  const { church } = useChurch();
  const [selectedIdx, setSelectedIdx] = useState(0); // -1 = 전체
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const matchesQuery = (text) => !q || text.toLowerCase().includes(q);

  const matchedIdx = q
    ? church.floorGuide.findIndex(({ floor, rooms }) => matchesQuery(floor) || matchesQuery(rooms))
    : -1;
  // 검색어가 있으면 "전체"가 선택돼 있어도 전체에서 찾지 않고 매칭된 층 하나로 좁힌다.
  const displayIdx = q && matchedIdx !== -1 ? matchedIdx : selectedIdx;
  const isAllMode = displayIdx === -1;
  const currentFloor = church.floorGuide[displayIdx];

  return (
    <div className="flex flex-col gap-6">
      {/* 검색 */}
      <div className="relative max-w-[var(--size-300)] group">
        <img src={IcoSearch} className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" alt="" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="층 또는 시설명을 검색하세요."
          className="w-full pl-10 pr-4 py-2.5 border border-bluegrey-3 rounded-xl text-body-3 text-grey-9 placeholder:text-grey-5 focus:border-primary outline-none transition-all"
        />
      </div>

      {/* 층별 버튼과 사진 */}
      <div className="grid gap-12 items-start" style={{ gridTemplateColumns: "var(--grid-floor-guide)" }}>
        {/* 층별 버튼 그룹 */}
        <div className="flex flex-col w-[var(--size-300)] shrink-0 bg-white border border-bluegrey-3 rounded-[var(--size-20)] p-5">
          <button
            onClick={() => setSelectedIdx(-1)}
            className={`w-full px-4 py-2 rounded-xl text-body-3 font-semibold text-left transition-colors ${
              displayIdx === -1 ? "bg-primary text-white" : "text-grey-9 hover:text-primary"
            }`}
          >
            전체
          </button>
          <div className="bg-grey-2 mx-4" style={{ height: "var(--size-0-5)" }} />
          {church.floorGuide.map(({ floor, rooms }, idx) => {
            const matchesFloor = matchesQuery(floor) || matchesQuery(rooms);
            return (
              <div key={floor}>
                <button
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-full px-4 py-2 rounded-xl text-body-3 font-semibold text-left transition-colors ${
                    idx === displayIdx ? "bg-primary text-white" : "text-grey-9 hover:text-primary"
                  }`}
                >
                  {floor}
                </button>
                {matchesFloor && (
                  <div
                    className={`overflow-hidden transition-all duration-300 ease-in-out ${
                      idx === displayIdx ? "max-h-96 opacity-100 py-2" : "max-h-0 opacity-0"
                    }`}
                  >
                    <div className="pl-6 text-body-5 text-grey-7 whitespace-pre-line">{rooms}</div>
                  </div>
                )}
                {idx !== church.floorGuide.length - 1 && (
                  <div className="bg-grey-2 mx-4" style={{ height: "var(--size-0-5)" }} />
                )}
              </div>
            );
          })}
        </div>

        {/* 전체: 층별 시설 표 / 특정 층: 사진 */}
        {isAllMode ? (
          <FloorOverviewTable floors={church.floorGuide} />
        ) : (
          <div
            className="w-full overflow-hidden rounded-2xl border border-bluegrey-3 bg-bluegrey-2 shrink-0 flex items-center justify-center"
            style={{ aspectRatio: "4/3" }}
          >
            {currentFloor?.image ? (
              <img
                src={currentFloor.image}
                alt={currentFloor.floor}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-body-4 text-grey-5">도면 준비중</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
