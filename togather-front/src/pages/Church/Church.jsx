import { useSearchParams } from "react-router";
import Greeting from "@/components/church/Greeting";
import Vision from "@/components/church/Vision";
import Staff from "@/components/church/Staff";
import History from "@/components/church/History";
import FloorGuide from "@/components/church/FloorGuide";
import Direction from "@/components/church/Direction";
import TransportGuide from "@/components/church/TransportGuide";
import MobileChurch from "./MobileChurch";
import { useEnabledTabs } from "@/hooks/useEnabledTabs";

const ALL_TABS = [
  "인사말",
  "교회 비전",
  "교회 연혁",
  "섬기는 사람들",
  "층별 안내",
  "오시는 길",
  "차량운행 안내",
];

const TAB_CONTENT = {
  인사말: <Greeting />,
  "교회 비전": <Vision />,
  "교회 연혁": <History />,
  "섬기는 사람들": <Staff />,
  "층별 안내": <FloorGuide />,
  "오시는 길": <Direction />,
  "차량운행 안내": <TransportGuide />,
};

export default function Church() {
  const [searchParams, setSearchParams] = useSearchParams();
  const TABS = useEnabledTabs("교회소개", ALL_TABS);
  const activeTab = TABS.includes(searchParams.get("tab")) ? searchParams.get("tab") : TABS[0];

  // replace: true — 탭 전환은 히스토리에 쌓지 않는다. 쌓으면 뒤로가기를 탭 전환
  // 횟수만큼 눌러야 /교회소개에서 빠져나갈 수 있게 돼, 어떤 탭에 있었든 뒤로가기
  // 한 번이면 교회소개 진입 전 화면으로 바로 돌아가게 하기 위함.
  function selectTab(tab) {
    setSearchParams({ tab }, { replace: true });
  }

  return (
    <>
      <div className="md:hidden">
        <MobileChurch activeTab={activeTab} onSelectTab={selectTab} TABS={TABS} />
      </div>

      <div className="hidden md:block">
        <div className="relative h-[var(--size-150)] bg-blue-9 flex items-end overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
          <div className="relative max-w-[var(--size-1400)] mx-auto px-8 pb-8 w-full">
            <h1 className="text-headline-4 font-bold text-white">교회 소개</h1>
          </div>
        </div>

        {/* top은 --header-height로 고정하고 transform만 애니메이션한다 — top 자체를
            transition시키면 sticky 위치 계산과 애니메이션이 간섭해 스크롤 중 탭바가 헤더에서
            떨어진 채로 붕 뜨는 프레임이 생긴다(TabBar.jsx와 동일한 수정). */}
        <div
          className="border-b border-bluegrey-3 bg-white sticky z-40 transition-transform duration-300 ease-in-out"
          style={{
            top: "var(--header-height)",
            transform: "translateY(calc(var(--header-offset) - var(--header-height)))",
          }}
        >
          <div className="max-w-[var(--size-1400)] mx-auto px-8">
            <div className="flex overflow-x-auto">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => selectTab(tab)}
                  className={`px-5 py-5 text-body-2 whitespace-nowrap border-b-2 transition-colors font-medium ${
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

        <div className="max-w-[var(--size-1400)] mx-auto px-4 pt-5 pb-15 md:px-8 md:pt-10 md:pb-25">
          {TAB_CONTENT[activeTab]}
        </div>
      </div>
    </>
  );
}
