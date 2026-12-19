import { useSearchParams } from "react-router";
import { useNavTabs } from "@/hooks/useEnabledTabs";
import TabBar from "@/components/common/TabBar";

// 탭 라벨 문자열과 순서는 교회마다 메뉴 관리에서 다르게 들어있을 수 있다 — 그래서
// 인덱스가 아니라 각 탭의 고정 식별자(code)로 매칭한다(useNavTabs 참고, WordSermon.jsx와
// 같은 순서/코드여야 한다).
const ALL_TABS = [
  { code: "WORSHIP_GUIDE", label: "예배 안내" },
  { code: "WORSHIP_LIVE", label: "라이브 방송" },
  { code: "WORSHIP_VIDEO", label: "예배 목록" },
  { code: "WORSHIP_JUBO", label: "스마트 주보" },
];

export default function WordTabBar() {
  const [searchParams, setSearchParams] = useSearchParams();
  const TABS = useNavTabs("예배·방송", ALL_TABS);
  const tabKeys = TABS.map((t) => t.key);
  // 기본 탭은 라이브 방송 상태를 가장 먼저 보여준다 — 없으면 기존처럼 예배 목록,
  // 그마저 없으면 첫 탭.
  const activeTab = tabKeys.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : (["WORSHIP_LIVE", "WORSHIP_VIDEO"].find((k) => tabKeys.includes(k)) ?? tabKeys[0]);

  return (
    <TabBar
      tabs={TABS}
      activeKey={activeTab}
      onSelect={(tab) => setSearchParams({ tab }, { replace: true })}
      mobileOnly={false}
      borderColor="border-bluegrey-3"
      containerClassName="max-w-[var(--size-1400)] mx-auto px-4 md:px-8"
    />
  );
}
