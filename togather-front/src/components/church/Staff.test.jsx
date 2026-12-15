import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import Staff from "./Staff";

// 기본 church.config.js는 테넌트별 섬기는 사람들 명단이 아직 비어 있으므로(clergy/elders/
// associateElders/retiredElders/missionaries: []), 명단 렌더링을 검증하려면 직접 fixture를 넣는다.
const STAFF_FIXTURE = {
  headPastor: {
    name: "김담임 목사",
    tel: "02-1234-5678",
    email: "pastor@example.com",
    role: "담임목사",
    image: null,
    education: [],
    career: [],
  },
  clergy: [
    {
      name: "이교역 목사",
      tel: "02-1111-1111",
      email: "a@example.com",
      role: "교육목사",
      image: null,
    },
    {
      name: "박부목 목사",
      tel: "02-2222-2222",
      email: "b@example.com",
      role: "부목사",
      image: null,
    },
  ],
  elders: [
    {
      name: "최장로 장로",
      tel: "02-3333-3333",
      email: "c@example.com",
      role: "시무장로",
      image: null,
    },
  ],
  associateElders: [
    {
      name: "정협동 장로",
      tel: "02-4444-4444",
      email: "d@example.com",
      role: "협동장로",
      image: null,
    },
  ],
  retiredElders: [
    {
      name: "한은퇴 장로",
      tel: "02-5555-5555",
      email: "e@example.com",
      role: "은퇴장로",
      image: null,
    },
  ],
  missionaries: [
    {
      name: "오선교 선교사",
      tel: "02-6666-6666",
      email: "f@example.com",
      role: "해외 파송",
      location: "해외",
      image: null,
    },
  ],
};

describe("Staff", () => {
  it("기본 진입 시 교역자 칩이 선택되어 담임목사와 교역자 목록을 보여준다", () => {
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    expect(screen.getByText(STAFF_FIXTURE.headPastor.name)).toBeInTheDocument();
    expect(screen.getByText(STAFF_FIXTURE.clergy[0].name)).toBeInTheDocument();
    expect(screen.queryByText(STAFF_FIXTURE.elders[0].name)).not.toBeInTheDocument();
  });

  it("칩을 클릭하면 해당 그룹으로 전환된다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    // 모바일 칩 + 데스크톱 세로 리스트 두 벌이 함께 렌더되므로(반응형 CSS로만 전환되고
    // jsdom엔 그 구분이 없음) 첫 번째(모바일 칩)를 클릭한다. 둘 다 같은 onClick을 쓴다.
    await user.click(screen.getAllByRole("button", { name: "시무장로" })[0]);
    expect(screen.getByText(STAFF_FIXTURE.elders[0].name)).toBeInTheDocument();
    expect(screen.queryByText(STAFF_FIXTURE.headPastor.name)).not.toBeInTheDocument();
  });

  it("이름으로 검색하면 일치하는 사람만 남는다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    await user.type(
      screen.getByPlaceholderText("이름 또는 직책으로 검색하세요."),
      STAFF_FIXTURE.clergy[1].name,
    );
    expect(screen.getByText(STAFF_FIXTURE.clergy[1].name)).toBeInTheDocument();
    expect(screen.queryByText(STAFF_FIXTURE.clergy[0].name)).not.toBeInTheDocument();
  });

  it("검색 결과가 없으면 안내 문구를 보여준다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    await user.type(
      screen.getByPlaceholderText("이름 또는 직책으로 검색하세요."),
      "존재하지않는이름",
    );
    expect(screen.getByText("검색 결과가 없습니다.")).toBeInTheDocument();
  });

  it("교역자 칩이 선택된 상태에서도 다른 직분(시무장로)을 검색하면 바로 찾아지고, 칩도 그 직분으로 이동한다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    // 기본 선택된 칩은 "교역자"다 — 클릭해서 탭을 옮기지 않아도 검색은 전체 범위여야 한다.
    await user.type(
      screen.getByPlaceholderText("이름 또는 직책으로 검색하세요."),
      STAFF_FIXTURE.elders[0].name,
    );
    expect(screen.getByText(STAFF_FIXTURE.elders[0].name)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "시무장로" })[0]).toHaveClass("bg-primary");
  });

  it("부서/직분명(예: 담임목사)으로도 검색할 수 있다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    await user.type(screen.getByPlaceholderText("이름 또는 직책으로 검색하세요."), "담임목사");
    expect(screen.getByText(STAFF_FIXTURE.headPastor.name)).toBeInTheDocument();
  });

  it("직책으로도 검색할 수 있다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    await user.type(
      screen.getByPlaceholderText("이름 또는 직책으로 검색하세요."),
      STAFF_FIXTURE.missionaries[0].role,
    );
    expect(screen.getByText(STAFF_FIXTURE.missionaries[0].name)).toBeInTheDocument();
  });

  it("담임목사 카드에 전화번호·이메일 링크를 노출하지 않는다", () => {
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    expect(screen.queryByRole("link", { name: STAFF_FIXTURE.headPastor.tel })).toBeNull();
    expect(document.querySelector(`a[href^="tel:${STAFF_FIXTURE.headPastor.tel}"]`)).toBeNull();
    expect(
      document.querySelector(`a[href^="mailto:${STAFF_FIXTURE.headPastor.email}"]`),
    ).toBeNull();
  });

  it("일반 사역자 카드에도 전화번호·이메일 링크를 노출하지 않는다", () => {
    renderWithChurch(<Staff />, { withRouter: true, church: { staff: STAFF_FIXTURE } });
    expect(document.querySelector('a[href^="tel:"]')).toBeNull();
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it("memberId가 있는 사람 이름은 교적부 상세로 링크되고, 없으면 평문이다", () => {
    renderWithChurch(<Staff />, {
      withRouter: true,
      church: {
        staff: {
          ...STAFF_FIXTURE,
          headPastor: { ...STAFF_FIXTURE.headPastor, memberId: "m-public-1" },
        },
      },
    });
    expect(screen.getByText(STAFF_FIXTURE.headPastor.name).closest("a")).toHaveAttribute(
      "href",
      "/교적부/m-public-1",
    );
    expect(screen.getByText(STAFF_FIXTURE.clergy[0].name).closest("a")).toBeNull();
  });

  it("인원이 한 명도 없는 카테고리는 칩 목록에서 아예 빠진다", () => {
    renderWithChurch(<Staff />, {
      withRouter: true,
      church: {
        staff: {
          ...STAFF_FIXTURE,
          associateElders: [],
          retiredElders: [],
        },
      },
    });

    expect(screen.queryByRole("button", { name: "협동·사역장로" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "은퇴장로" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "시무장로" }).length).toBeGreaterThan(0);
  });
});
