import { useSearchParams } from "react-router";
import { useNavTabs } from "@/hooks/useEnabledTabs";
import TabBar from "@/components/common/TabBar";

// 탭의 URL 식별자(key)·라벨 문자열 자체는 교회마다 메뉴 관리에서 조금씩 다르게 들어있을
// 수 있다 — key/라벨 텍스트로 비교하지 않고, 항상 같은 순서(안내/라이브/목록/주보)로
// 들어온다는 가정 하에 "몇 번째 탭인지"(인덱스)로 기본 탭을 정한다(useNavTabs 참고).
const ALL_TABS = ["예배 안내", "라이브 방송", "예배 목록", "스마트 주보"];

export default function WordTabBar() {
  const [searchParams, setSearchParams] = useSearchParams();
  const TABS = useNavTabs("예배·방송", ALL_TABS);
  const tabKeys = TABS.map((t) => t.key);
  // 기본 탭은 라이브 방송(인덱스 1) 상태를 가장 먼저 보여준다 — 없으면 기존처럼 예배
  // 목록(인덱스 2), 그마저 없으면 첫 탭.
  const activeTab = tabKeys.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : (tabKeys[1] ?? tabKeys[2] ?? tabKeys[0]);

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
