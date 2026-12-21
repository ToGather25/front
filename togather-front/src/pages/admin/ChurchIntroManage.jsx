import { useSearchParams } from "react-router";
import { CHURCH_INTRO_TABS as TABS } from "@/constants/adminTabs";
import AdminTabBar from "@/components/admin/AdminTabBar";
import GreetingEditor from "@/components/admin/churchIntro/GreetingEditor";
import VisionEditor from "@/components/admin/churchIntro/VisionEditor";
import StaffEditor from "@/components/admin/churchIntro/StaffEditor";
import HistoryEditor from "@/components/admin/churchIntro/HistoryEditor";
import FloorGuideEditor from "@/components/admin/churchIntro/FloorGuideEditor";
import DirectionEditor from "@/components/admin/churchIntro/DirectionEditor";
import ShuttleEditor from "@/components/admin/churchIntro/ShuttleEditor";
import SundaySchoolEditor from "@/components/admin/churchIntro/SundaySchoolEditor";
import EvangelismEditor from "@/components/admin/churchIntro/EvangelismEditor";
import MissionsEditor from "@/components/admin/churchIntro/MissionsEditor";
import MissionNewsManage from "@/components/admin/churchIntro/MissionNewsManage";
import DistrictMeetingsEditor from "@/components/admin/churchIntro/DistrictMeetingsEditor";
import DiscipleTrainingEditor from "@/components/admin/churchIntro/DiscipleTrainingEditor";
import NurtureProgramsEditor from "@/components/admin/churchIntro/NurtureProgramsEditor";

const TAB_CONTENT = {
  인사말: <GreetingEditor />,
  "교회 비전": <VisionEditor />,
  "교회 연혁": <HistoryEditor />,
  "섬기는 사람들": <StaffEditor />,
  "층별 안내": <FloorGuideEditor />,
  "오시는 길": <DirectionEditor />,
  "차량운행 안내": <ShuttleEditor />,
  주일학교: <SundaySchoolEditor />,
  "전도회 소개": <EvangelismEditor />,
  "국내외 사역": <MissionsEditor />,
  "선교지 소식": <MissionNewsManage />,
  구역모임: <DistrictMeetingsEditor />,
  제자훈련: <DiscipleTrainingEditor />,
  양육프로그램: <NurtureProgramsEditor />,
};

export default function ChurchIntroManage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.includes(searchParams.get("tab")) ? searchParams.get("tab") : "인사말";

  return (
    <div>
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          교회 콘텐츠 관리
        </h1>
      </div>

      <AdminTabBar tabs={TABS} activeTab={activeTab} onSelect={(tab) => setSearchParams({ tab })} />

      {TAB_CONTENT[activeTab]}
    </div>
  );
}
