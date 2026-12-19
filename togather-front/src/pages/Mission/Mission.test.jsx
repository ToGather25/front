import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import defaultConfig from "@/config/church.config";
import Mission from "./Mission";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn() },
}));

import api from "@/services/api";

const MISSION_NEWS = [
  {
    id: 1,
    title: "태국 치앙마이 선교 보고 (2026년)",
    author: "김선교 선교사",
    date: "2026-04-20",
    body: "현지 교회 개척을 위한 연합 예배를 드렸습니다.",
    imageUrls: ["https://cdn.test/report-1.jpg", "https://cdn.test/report-2.jpg"],
  },
  {
    id: 2,
    title: "태국 치앙마이 선교 보고 (2025년)",
    author: "김선교 선교사",
    date: "2025-04-18",
    body: "작년 사역 보고입니다.",
  },
  {
    id: 3,
    title: "캄보디아 어린이 사역 보고",
    author: "이복음 선교사",
    date: "2026-03-15",
    body: "지역 어린이들에게 성경 이야기를 전했습니다.",
  },
];

// 카드는 이제 선교지 소식(notice)이 아니라 "섬기는 사람들 > 파송 선교사" 목록을 기준으로
// 만들어진다 — church.config.js 기본값은 missionaries: []라 테스트마다 필요한 선교사를
// 명시적으로 채워줘야 한다(그래야 개수가 맞는지까지 검증할 수 있다).
function churchWithMissionaries(missionaries) {
  return { ...defaultConfig, staff: { ...defaultConfig.staff, missionaries } };
}

describe("Mission — 선교지 소식(선교사별 묶음)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: MISSION_NEWS, total: MISSION_NEWS.length } });
  });

  it("카드는 파송 선교사 수만큼 뜨고, 매칭되는 보고가 건수로 붙는다", async () => {
    const church = churchWithMissionaries([{ name: "김선교 선교사" }, { name: "이복음 선교사" }]);
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    // 목록 첫 화면(앞면)에는 사역지 없이 이름만 보인다.
    expect(await screen.findByText("김선교 선교사")).toBeInTheDocument();
    expect(screen.getByText("이복음 선교사")).toBeInTheDocument();
    expect(screen.getByText("총 2건")).toBeInTheDocument();
    expect(screen.getByText("총 1건")).toBeInTheDocument();
    // 최상위 묶음 카드엔 가장 최근 보고 제목만 미리보기로 보이고, 지난 보고는 숨어 있다
    // (묶여 있으므로 — 선교사를 눌러 들어가야 보인다).
    expect(screen.getByText("태국 치앙마이 선교 보고 (2026년)")).toBeInTheDocument();
    expect(screen.queryByText("태국 치앙마이 선교 보고 (2025년)")).not.toBeInTheDocument();
  });

  it("파송 선교사에 사역지(location)가 있으면 목록 카드에도 이름 아래 배지로 보여준다", async () => {
    const church = churchWithMissionaries([
      { name: "김선교 선교사", location: "태국" },
      { name: "이복음 선교사" },
    ]);
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    const card = (await screen.findByText("김선교 선교사")).closest("div.border");
    expect(within(card).getByText("태국")).toBeInTheDocument();
    const otherCard = screen.getByText("이복음 선교사").closest("div.border");
    expect(within(otherCard).queryByText("태국")).not.toBeInTheDocument();
  });

  it("선교사에 선교지 소식 카드 배경 사진(reportImage)이 있으면 카드에 보여준다", async () => {
    const church = churchWithMissionaries([
      { name: "김선교 선교사", reportImage: "https://cdn.test/card.jpg" },
      { name: "이복음 선교사" }, // 배경 사진 미등록 — 기본 아이콘 그대로
    ]);
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    const card = (await screen.findByText("김선교 선교사")).closest("div.border");
    expect(within(card).getByRole("img", { name: "김선교 선교사" })).toHaveAttribute(
      "src",
      "https://cdn.test/card.jpg",
    );

    const otherCard = screen.getByText("이복음 선교사").closest("div.border");
    expect(within(otherCard).queryByRole("img")).not.toBeInTheDocument();
  });

  it("파송 선교사로 등록돼 있으면 아직 보고가 없어도 카드는 뜬다(총 0건)", async () => {
    const church = churchWithMissionaries([{ name: "박선교 선교사" }]);
    api.get.mockResolvedValue({ data: { data: [], total: 0 } });
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    expect(await screen.findByText("박선교 선교사")).toBeInTheDocument();
    expect(screen.getByText("총 0건")).toBeInTheDocument();
  });

  it("선교사를 누르면 그 선교사의 보고 목록(날짜순)이 나온다", async () => {
    const church = churchWithMissionaries([{ name: "김선교 선교사" }, { name: "이복음 선교사" }]);
    const user = userEvent.setup();
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    await user.click(await screen.findByText("김선교 선교사"));

    expect(screen.getByText("태국 치앙마이 선교 보고 (2026년)")).toBeInTheDocument();
    expect(screen.getByText("태국 치앙마이 선교 보고 (2025년)")).toBeInTheDocument();
    expect(screen.queryByText("캄보디아 어린이 사역 보고")).not.toBeInTheDocument();
  });

  it("보고에 첨부 사진(imageUrls)이 여러 장 있으면 상세 화면에 모두 보여준다", async () => {
    const church = churchWithMissionaries([{ name: "김선교 선교사" }]);
    const user = userEvent.setup();
    const { container } = renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    await user.click(await screen.findByText("김선교 선교사"));
    await user.click(screen.getByText("태국 치앙마이 선교 보고 (2026년)"));

    // alt=""(장식용) 이미지는 role="presentation"이라 role 조회로 못 찾으므로
    // querySelector로 직접 확인한다. 데스크톱 팝업/모바일 전체화면이 동시에 렌더되므로
    // (jsdom은 미디어쿼리를 평가하지 않음) 각 사진이 두 벌씩 나타난다.
    const srcs = Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src"));
    expect(srcs).toContain("https://cdn.test/report-1.jpg");
    expect(srcs).toContain("https://cdn.test/report-2.jpg");
  });

  it("보고를 누르면 모바일에서는 팝업이 아니라 전체화면으로 상세가 뜬다", async () => {
    const church = churchWithMissionaries([{ name: "김선교 선교사" }]);
    const user = userEvent.setup();
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    await user.click(await screen.findByText("김선교 선교사"));
    await user.click(screen.getByText("태국 치앙마이 선교 보고 (2026년)"));

    const mobileDetail = document.querySelector(".md\\:hidden.fixed.inset-0");
    expect(mobileDetail).not.toBeNull();
    expect(within(mobileDetail).getByText("현지 교회 개척을 위한 연합 예배를 드렸습니다.")).toBeInTheDocument();
  });

  it("파송 선교사에 사역지(location)가 있으면 상세 화면 이름 옆에 배지로 보여준다", async () => {
    const church = churchWithMissionaries([
      { name: "김선교 선교사", location: "태국" },
      { name: "이복음 선교사" }, // 사역지 미등록 — 배지 없이 이름만
    ]);
    const user = userEvent.setup();
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    // 앞면은 사역지 유무와 무관하게 이름만 보인다.
    expect(await screen.findByText("김선교 선교사")).toBeInTheDocument();
    await user.click(screen.getByText("김선교 선교사"));
    expect(screen.getByText("김선교 선교사")).toBeInTheDocument();
    expect(screen.getByText("태국")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "목록으로" }));
    await user.click(screen.getByText("이복음 선교사"));
    expect(screen.getByText("이복음 선교사")).toBeInTheDocument();
    expect(screen.queryByText("태국")).not.toBeInTheDocument();
  });

  it("선교사에게 등록된 보고가 없으면 표 안에 중앙 정렬로 안내 문구를 보여준다", async () => {
    const church = churchWithMissionaries([{ name: "박선교 선교사" }]);
    api.get.mockResolvedValue({ data: { data: [], total: 0 } });
    const user = userEvent.setup();
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    await user.click(await screen.findByText("박선교 선교사"));
    expect(screen.getByText("등록된 선교 보고가 없습니다.")).toBeInTheDocument();
  });

  it("선교사의 보고가 10건을 넘으면 표 아래 페이지네이션이 생긴다", async () => {
    const church = churchWithMissionaries([{ name: "박선교 선교사" }]);
    const manyReports = Array.from({ length: 12 }, (_, i) => ({
      id: 100 + i,
      title: `연례 사역보고 ${i + 1}`,
      author: "박선교 선교사",
      date: `202${i % 6}-01-0${(i % 9) + 1}`,
      body: `${i + 1}번째 보고 본문`,
    }));
    api.get.mockResolvedValue({ data: { data: manyReports, total: manyReports.length } });
    const user = userEvent.setup();
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    await user.click(await screen.findByText("박선교 선교사"));

    expect(screen.getByText("번호")).toBeInTheDocument();
    expect(screen.getByText("제목")).toBeInTheDocument();
    expect(screen.getByText("보고일")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^\d+$/ }).length).toBeGreaterThan(1);
  });

  it("등록된 파송 선교사가 하나도 없으면 빈 상태 문구를 보여준다", async () => {
    const church = churchWithMissionaries([]);
    renderWithChurch(<Mission />, {
      initialEntries: ["/전도선교?tab=MISSION_NEWS"],
      withRouter: true,
      church,
    });

    expect(await screen.findByText("등록된 파송 선교사가 없습니다.")).toBeInTheDocument();
  });

  it("전도회 정보가 비어 있으면 카드/사역 목록을 숨기고 빈 상태 문구만 보여준다", async () => {
    const church = {
      ...defaultConfig,
      evangelism: { description: "", leader: {}, schedule: "", activities: [] },
    };
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=MISSION_INTRO"], withRouter: true, church });

    expect(screen.queryByText("회장")).not.toBeInTheDocument();
    expect(screen.queryByText("정기 일정")).not.toBeInTheDocument();
    expect(screen.getByText("등록된 사역 정보가 없습니다.")).toBeInTheDocument();
  });

  it("국내 선교 정보가 비어 있으면 웹에서는 그 영역이 통째로 숨겨지고, 해외는 정상 표시된다", () => {
    const church = {
      ...defaultConfig,
      missions: {
        국내: { title: "", description: "", items: [] },
        해외: defaultConfig.missions.해외,
      },
    };
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=MISSION_DOMESTIC"], withRouter: true, church });

    // jsdom은 실제 뷰포트가 없어 "md:hidden"을 시각적으로 평가하지 못하므로(항상 DOM엔
    // 남아 있음), 웹(md 이상)에서 실제로 꺼지는지는 그 영역의 컨테이너가 md:hidden
    // 클래스를 들고 있는지로 검증한다 — 모바일 전용 빈 상태 문구 자체는 여전히 존재한다.
    const emptyNotice = screen.getByText("등록된 국내 선교 정보가 없습니다.");
    expect(emptyNotice.closest(".md\\:hidden")).not.toBeNull();
    expect(screen.getByText(defaultConfig.missions.해외.title)).toBeInTheDocument();
  });

  it("모바일에서 비어 있는 쪽으로 토글하면(국내) 빈 상태 문구가 그대로 보인다", async () => {
    const church = {
      ...defaultConfig,
      missions: {
        국내: { title: "", description: "", items: [] },
        해외: defaultConfig.missions.해외,
      },
    };
    const user = userEvent.setup();
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교?tab=MISSION_DOMESTIC"], withRouter: true, church });

    await user.click(screen.getByRole("button", { name: "국내선교" }));
    expect(screen.getByText("등록된 국내 선교 정보가 없습니다.")).toBeInTheDocument();
  });

  // 회귀 테스트 — 운영 교회(새빛세광교회) 중 하나가 메뉴 관리에서 "국내외 사역" 대신
  // "국내외 선교"라는 라벨을 쓰고 있어서, 이 라벨과 완전히 같은 문자열만 찾던 이전
  // 로직(useEnabledTabs)이 조용히 그 탭을 페이지 안 탭 목록에서 빠뜨렸었다(헤더/사이드
  // 메뉴에는 nav를 그대로 보여주니 멀쩡히 있었음). 지금은 라벨 텍스트가 아니라 고정
  // 식별자(code)로 콘텐츠를 고르므로, 라벨이 달라도(심지어 탭을 숨겨 순서가 바뀌어도)
  // 정상 동작해야 한다.
  it("메뉴 라벨이 '국내외 사역'이 아니어도(예: '국내외 선교') 그 탭과 콘텐츠가 보인다", async () => {
    const church = {
      ...defaultConfig,
      nav: defaultConfig.nav.map((item) =>
        item.label === "전도·선교"
          ? {
              ...item,
              children: [
                { code: "MISSION_INTRO", label: "전도회 소개", to: "/전도선교?tab=전도회 소개" },
                { code: "MISSION_DOMESTIC", label: "국내외 선교", to: "/전도선교?tab=국내외 선교" },
                { code: "MISSION_NEWS", label: "선교지 소식", to: "/전도선교?tab=선교지 소식" },
              ],
            }
          : item,
      ),
    };
    const user = userEvent.setup();
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교"], withRouter: true, church });

    expect(screen.getByRole("button", { name: "국내외 선교" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "국내외 선교" }));
    expect(screen.getByText(defaultConfig.missions.해외.title)).toBeInTheDocument();
  });

  // 회귀 테스트 — 메뉴관리에서 "국내외 사역" 탭의 노출을 끄면(공개 메뉴 응답에서 통째로
  // 빠짐) 그 뒤 탭("선교지 소식")의 인덱스가 하나 당겨진다. 인덱스로 콘텐츠를 고르던
  // 이전 로직은 이때 "선교지 소식" 탭을 눌러도 "국내외 사역" 콘텐츠를 보여주는 버그가
  // 있었다 — 지금은 code로 고르므로 숨긴 탭과 무관하게 항상 맞는 콘텐츠가 떠야 한다.
  it("중간 탭(국내외 사역)이 메뉴관리에서 숨겨져도, 그 뒤 탭(선교지 소식)은 자기 콘텐츠를 보여준다", async () => {
    const church = {
      ...churchWithMissionaries([{ name: "김선교 선교사" }]),
      nav: defaultConfig.nav.map((item) =>
        item.label === "전도·선교"
          ? {
              ...item,
              children: [
                { code: "MISSION_INTRO", label: "전도회 소개", to: "/전도선교?tab=전도회 소개" },
                { code: "MISSION_NEWS", label: "선교지 소식", to: "/전도선교?tab=선교지 소식" },
              ],
            }
          : item,
      ),
    };
    const user = userEvent.setup();
    renderWithChurch(<Mission />, { initialEntries: ["/전도선교"], withRouter: true, church });

    expect(
      screen.queryByRole("button", { name: "국내외 사역" }),
    ).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "선교지 소식" }));

    expect(await screen.findByText("김선교 선교사")).toBeInTheDocument();
    expect(screen.queryByText(defaultConfig.missions.해외.title)).not.toBeInTheDocument();
  });
});
