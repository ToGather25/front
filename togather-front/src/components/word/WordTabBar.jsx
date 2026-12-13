import { useSearchParams } from "react-router";
import { useEnabledTabs } from "@/hooks/useEnabledTabs";

const ALL_TABS = ["예배 안내", "라이브 방송", "예배 영상", "스마트 주보"];

export default function WordTabBar() {
  const [searchParams, setSearchParams] = useSearchParams();
  const TABS = useEnabledTabs("예배·방송", ALL_TABS);
  // 기본 탭은 라이브 방송 상태를 가장 먼저 보여준다 — 없으면 기존처럼 예배 영상, 그마저
  // 없으면 첫 탭.
  const activeTab = TABS.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : (TABS.find((t) => t === "라이브 방송" || t === "예배 영상") ?? TABS[0]);

  return (
    <div
      className="border-b border-bluegrey-3 bg-white sticky z-40 transition-[top] duration-300 ease-in-out"
      style={{ top: "var(--header-offset)" }}
    >
      <div className="max-w-[var(--size-1400)] mx-auto px-4 md:px-8">
        <div className="flex overflow-x-auto touch-pan-x">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setSearchParams({ tab }, { replace: true })}
              className={`px-3.5 pb-2 pt-4 text-body-5 md:px-5 md:py-5 md:text-body-2 whitespace-nowrap border-b-2 transition-colors font-medium focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-6 ${
                activeTab === tab
                  ? "border-blue-8 text-blue-8 font-semibold"
                  : "border-transparent text-bluegrey-6 hover:text-bluegrey-10"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
