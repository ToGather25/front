import { useSearchParams } from "react-router";
import { useNavTabs } from "@/hooks/useEnabledTabs";
import Greeting from "@/components/church/Greeting";
import Vision from "@/components/church/Vision";
import Staff from "@/components/church/Staff";
import History from "@/components/church/History";
import FloorGuide from "@/components/church/FloorGuide";
import Direction from "@/components/church/Direction";
import TransportGuide from "@/components/church/TransportGuide";
import MobileChurch from "./MobileChurch";

// 탭 라벨 문자열과 순서는 교회마다 메뉴 관리에서 다르게 들어있을 수 있다(순서는 바꿀 수
// 있고, "노출" 체크를 끄면 그 탭이 통째로 빠지면서 뒤 탭들의 인덱스가 당겨진다) — 그래서
// 인덱스가 아니라 각 탭의 고정 식별자(code)로 어떤 콘텐츠를 보여줄지 정한다(useNavTabs
// 참고). 라벨은 church.nav가 주는 그대로 화면에 보여주기만 한다.
const ALL_TABS = [
  { code: "INTRO_GREETING", label: "인사말" },
  { code: "INTRO_VISION", label: "교회 비전" },
  { code: "INTRO_HISTORY", label: "교회 연혁" },
  { code: "INTRO_STAFF", label: "섬기는 사람들" },
  { code: "INTRO_FLOOR", label: "층별 안내" },
  { code: "INTRO_DIRECTION", label: "오시는 길" },
  { code: "INTRO_SHUTTLE", label: "차량운행 안내" },
];

const TAB_CONTENT = {
  INTRO_GREETING: <Greeting key="greeting" />,
  INTRO_VISION: <Vision key="vision" />,
  INTRO_HISTORY: <History key="history" />,
  INTRO_STAFF: <Staff key="staff" />,
  INTRO_FLOOR: <FloorGuide key="floor-guide" />,
  INTRO_DIRECTION: <Direction key="direction" />,
  INTRO_SHUTTLE: <TransportGuide key="transport-guide" />,
};

export default function Church() {
  const [searchParams, setSearchParams] = useSearchParams();
  const TABS = useNavTabs("교회소개", ALL_TABS);
  const tabKeys = TABS.map((t) => t.key);
  const activeTab = tabKeys.includes(searchParams.get("tab")) ? searchParams.get("tab") : tabKeys[0];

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
                  key={tab.key}
                  onClick={() => selectTab(tab.key)}
                  className={`px-5 py-5 text-body-2 whitespace-nowrap border-b-2 transition-colors font-medium ${
                    activeTab === tab.key
                      ? "border-blue-8 text-blue-8 font-semibold"
                      : "border-transparent text-bluegrey-6 hover:text-bluegrey-10"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-[var(--size-1400)] mx-auto px-4 pt-5 pb-15 md:px-8 md:pt-10 md:pb-25">
          {TAB_CONTENT[activeTab] ?? TAB_CONTENT.INTRO_GREETING}
        </div>
      </div>
    </>
  );
}
