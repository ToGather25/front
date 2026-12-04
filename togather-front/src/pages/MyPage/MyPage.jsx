import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/contexts/auth";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getMySchedules, getMyPrayers, getMyInquiries, getMyProfile } from "@/services/myPageService";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import BubbleLoader from "@/components/common/BubbleLoader";
import UserBlue from "@/assets/web-icon/mypage-user-blue.svg";
import UserWhite from "@/assets/web-icon/mypage-user-white.svg";
import ChurchIcon from "@/assets/web-icon/mypage-church.svg";
import CalBlue from "@/assets/web-icon/mypage-calendar-blue.svg";
import CalWhite from "@/assets/web-icon/mypage-calendar-white.svg";
import HeartHandBlue from "@/assets/web-icon/mypage-heart-hand-blue.svg";
import HeartHandWhite from "@/assets/web-icon/mypage-heart-hand-white.svg";
import ChatBlue from "@/assets/web-icon/mypage-chat-blue.svg";
import ChatWhite from "@/assets/web-icon/mypage-chat-white.svg";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import InfoTab from "@/components/mypage/InfoTab";
import DeptTab from "@/components/mypage/DeptTab";
import ScheduleTab from "@/components/mypage/ScheduleTab";
import PrayerTab from "@/components/mypage/PrayerTab";
import InquiryTab from "@/components/mypage/InquiryTab";

const TABS = [
  { key: "info", label: "내 정보", iconActive: UserWhite, iconInactive: UserBlue },
  { key: "dept", label: "부서 / 직책", iconActive: ChurchIcon, iconInactive: ChurchIcon },
  { key: "schedule", label: "일정", iconActive: CalWhite, iconInactive: CalBlue },
  { key: "prayer", label: "기도 / 상담", iconActive: HeartHandWhite, iconInactive: HeartHandBlue },
  { key: "inquiry", label: "문의하기", iconActive: ChatWhite, iconInactive: ChatBlue },
];

// 모바일은 "부서/직책" 탭을 따로 두지 않고 그 내용을 내 정보 탭에 병합한다.
const MOBILE_TABS = [
  { key: "info", label: "내 정보" },
  { key: "schedule", label: "일정" },
  { key: "prayer", label: "기도/상담" },
  { key: "inquiry", label: "문의 내역" },
];

export default function MyPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { church } = useChurch();
  const [activeTab, setActiveTab] = useState("info");

  // 탭을 벗어났다가 돌아와도 사용자가 입력·추가한 내용이 유지되도록(원본
  // MyPage.jsx와 동일한 지속성), 여러 탭에 걸쳐 보존해야 하는 "데이터"만
  // 부모가 소유한다. 필터/페이지 위치/모달 열림 여부처럼 뷰 상태 성격의
  // 값은 각 탭이 자체 소유해 탭 전환 시 초기화되며, 이는 사용자가 입력한
  // 값이 아니므로 문제없다.
  const {
    data: profile,
    loading: profileLoading,
    error: profileError,
    refetch: refetchProfile,
  } = useFetch(
    () => (currentUser ? getMyProfile() : Promise.resolve(null)),
    [church.id, currentUser],
    null,
  );

  const [userForm, setUserForm] = useState({
    name: "",
    phone: "",
    address: "",
    currentPw: "",
    newPw: "",
  });

  // 프로필 조회가 끝나면 편집 폼의 기본값을 채운다 — 저장/취소는 여기서 시작한
  // draft(userForm)를 건드릴 뿐, 원본은 profile에 그대로 남아있다.
  useEffect(() => {
    if (!profile) return;
    setUserForm({
      name: profile.name ?? "",
      phone: profile.phone ?? "",
      address: profile.address ?? "",
      currentPw: "",
      newPw: "",
    });
  }, [profile]);

  const [schedules, setSchedules] = useState([]);
  const [prayers, setPrayers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [prayerLoading, setPrayerLoading] = useState(true);
  const [inquiryLoading, setInquiryLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState(false);
  const [prayerError, setPrayerError] = useState(false);
  const [inquiryError, setInquiryError] = useState(false);

  // 각 fetch는 마운트 시 useEffect에서 한 번, "다시 시도" 버튼 클릭 시 한 번 더
  // 호출된다. cancelledRef는 useEffect의 cleanup(언마운트/의존성 변경) 시점에만
  // 넘겨 stale response로 인한 setState를 막고, 재시도 호출에서는 생략한다.
  function fetchSchedules(cancelledRef) {
    setScheduleLoading(true);
    setScheduleError(false);
    return getMySchedules(church.id)
      .then((list) => {
        if (!cancelledRef?.current) setSchedules(list);
      })
      .catch(() => {
        if (!cancelledRef?.current) setScheduleError(true);
      })
      .finally(() => {
        if (!cancelledRef?.current) setScheduleLoading(false);
      });
  }

  function fetchPrayers(cancelledRef) {
    setPrayerLoading(true);
    setPrayerError(false);
    return getMyPrayers(church.id)
      .then((list) => {
        if (!cancelledRef?.current) setPrayers(list);
      })
      .catch(() => {
        if (!cancelledRef?.current) setPrayerError(true);
      })
      .finally(() => {
        if (!cancelledRef?.current) setPrayerLoading(false);
      });
  }

  function fetchInquiries(cancelledRef) {
    setInquiryLoading(true);
    setInquiryError(false);
    return getMyInquiries(church.id)
      .then((list) => {
        if (!cancelledRef?.current) setInquiries(list);
      })
      .catch(() => {
        if (!cancelledRef?.current) setInquiryError(true);
      })
      .finally(() => {
        if (!cancelledRef?.current) setInquiryLoading(false);
      });
  }

  useEffect(() => {
    if (!currentUser) return;
    const cancelledRef = { current: false };
    fetchSchedules(cancelledRef);
    return () => {
      cancelledRef.current = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [church.id, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const cancelledRef = { current: false };
    fetchPrayers(cancelledRef);
    return () => {
      cancelledRef.current = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [church.id, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const cancelledRef = { current: false };
    fetchInquiries(cancelledRef);
    return () => {
      cancelledRef.current = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [church.id, currentUser]);

  if (!currentUser) {
    return (
      <LoginRequiredModal
        message="마이페이지를 이용하려면 로그인해 주세요."
        onCancel={() => navigate("/")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="md:hidden">
        <MobilePageHeader title="마이페이지" />
      </div>
      {/* 탭바의 containing block이 짧으면(헤더만 감싸는 wrapper) sticky가 그 높이만큼만
          유지되고 사라진다 — 콘텐츠와 같은 긴 부모(min-h-screen 루트) 아래 형제로 둬야
          스크롤 내내 고정된다. */}
      <div
        className="md:hidden flex gap-5 px-5 overflow-x-auto touch-pan-x border-b border-bluegrey-2 bg-white sticky z-40 transition-[top] duration-300 ease-in-out"
        style={{ top: "var(--header-offset)" }}
      >
        {MOBILE_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`shrink-0 py-3 text-body-5 border-b-2 -mb-px whitespace-nowrap ${
              activeTab === t.key || (t.key === "info" && activeTab === "dept")
                ? "border-primary text-primary font-bold"
                : "border-transparent text-grey-6"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-4 pb-36 md:px-8 md:pt-10 md:pb-40">
        <h1 className="hidden md:block text-headline-4 font-bold text-grey-11 mb-8">마이페이지</h1>

        <div className="flex flex-col md:flex-row md:gap-6 md:items-start">
          {/* ── Sidebar ── */}
          <aside className="hidden md:block md:w-60 md:shrink-0 space-y-6">
            <div className="bg-white shadow-[0_0_20px_rgba(0,0,0,0.1)] rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-grey-2 flex items-center justify-center text-body-3 font-bold text-white shrink-0">
                  {(currentUser.name ?? "성도")[0]}
                </div>
                <div className="min-w-0">
                  <p className="text-body-3 font-bold text-grey-11 truncate">
                    {currentUser.name ?? "성도"}
                    <span className="font-normal text-body-4 text-grey-7 ml-0.5">님</span>
                  </p>
                  <p className="text-body-5 text-grey-4 mt-0.5 truncate">
                    <span className="text-primary font-bold pr-2">{profile?.role ?? "-"}</span>{" "}
                    {profile?.region ?? "-"} · {profile?.smallGroup ?? "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-grey-3 rounded-2xl p-2 flex md:flex-col gap-1 overflow-x-auto">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-body-4 transition-colors shrink-0 md:w-full whitespace-nowrap ${
                    activeTab === tab.key
                      ? "bg-grey-1 text-primary font-semibold"
                      : "text-grey-9 hover:bg-grey-1"
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      activeTab === tab.key ? "bg-primary" : "bg-grey-1"
                    }`}
                  >
                    <img
                      src={activeTab === tab.key ? tab.iconActive : tab.iconInactive}
                      className="w-4 h-4 shrink-0"
                      style={
                        activeTab === tab.key && tab.key === "dept"
                          ? { filter: "brightness(0) invert(1)" }
                          : {}
                      }
                      alt=""
                    />
                  </span>
                  {tab.label}
                </button>
              ))}
            </div>
          </aside>

          {/* ── Content ── */}
          <main className="flex-1 min-w-0">
            {(activeTab === "info" || activeTab === "dept") && profileLoading ? (
              <div className="flex justify-center py-16">
                <BubbleLoader size="sm" />
              </div>
            ) : (activeTab === "info" || activeTab === "dept") && profileError ? (
              <div className="py-16 flex flex-col items-center gap-3 text-grey-5 text-body-5 md:text-body-3">
                <p>내 정보를 불러오지 못했습니다.</p>
              </div>
            ) : (
              <>
                {activeTab === "info" && (
                  <InfoTab
                    profile={profile}
                    userForm={userForm}
                    setUserForm={setUserForm}
                    onNavigateDept={() => setActiveTab("dept")}
                    onProfileSaved={refetchProfile}
                  />
                )}
                {activeTab === "dept" && <DeptTab profile={profile} />}
              </>
            )}
            {activeTab === "schedule" && (
              <ScheduleTab
                schedules={schedules}
                setSchedules={setSchedules}
                loading={scheduleLoading}
                loadError={scheduleError}
                onRetry={() => fetchSchedules()}
              />
            )}
            {activeTab === "prayer" && (
              <PrayerTab
                profile={profile}
                prayers={prayers}
                setPrayers={setPrayers}
                loading={prayerLoading}
                loadError={prayerError}
                onRetry={() => fetchPrayers()}
              />
            )}
            {activeTab === "inquiry" && (
              <InquiryTab
                profile={profile}
                inquiries={inquiries}
                setInquiries={setInquiries}
                loading={inquiryLoading}
                loadError={inquiryError}
                onRetry={() => fetchInquiries()}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
