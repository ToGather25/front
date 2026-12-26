import { useSearchParams } from "react-router";
import { useNavTabs } from "@/hooks/useEnabledTabs";
import { WORSHIP_TABS } from "@/constants/navTabCatalog";
import TabBar from "@/components/common/TabBar";

const ALL_TABS = WORSHIP_TABS;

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
      containerClassName="max-w-[var(--size-1400)] mx-auto px-4 md:px-8 lg:px-12 xl:px-16"
    />
  );
}
