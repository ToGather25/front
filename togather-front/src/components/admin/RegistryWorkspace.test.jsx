import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import { Members, Changes } from "./RegistryWorkspace";
vi.mock("@/services/registryService", () => ({
  registryApi: {
    members: vi.fn(),
    member: vi.fn(),
    saveMember: vi.fn(),
    deleteMember: vi.fn(),
    families: vi.fn(),
    saveFamily: vi.fn(),
    addFamilyMember: vi.fn(),
    removeFamilyMember: vi.fn(),
    affiliations: vi.fn(),
    assign: vi.fn(),
    statuses: vi.fn(),
    changes: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    settings: vi.fn(),
    history: vi.fn(),
  },
  memberChangeRequestApi: { list: vi.fn(), approve: vi.fn(), reject: vi.fn() },
  downloadRegistryFile: vi.fn(),
}));
vi.mock("@/services/memberService", () => ({
  getMembers: vi.fn(),
  getMemberDetail: vi.fn(),
}));
import { registryApi as api, memberChangeRequestApi } from "@/services/registryService";
import { getMembers, getMemberDetail } from "@/services/memberService";
const id = "a6292f10-165b-4b00-b075-9b27dcf322e2",
  familyId = "936109eb-1c6f-4017-8a6e-dc347b947166";
beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  api.members.mockResolvedValue({
    content: [{ id, name: "홍길동", phone: "01012345678", status: "ACTIVE" }],
    pageInfo: { totalPages: 1, hasNext: false },
  });
  api.families.mockResolvedValue([]);
  api.affiliations.mockResolvedValue([]);
  api.statuses.mockResolvedValue([{ code: "ACTIVE", name: "활동교인", active: true }]);
  api.history.mockResolvedValue([]);
  api.changes.mockResolvedValue([]);
  memberChangeRequestApi.list.mockResolvedValue([]);
  api.settings.mockResolvedValue({
    phonePublicDefault: false,
    addressPublicDefault: false,
    photoPublicDefault: false,
  });
});
describe("교적부 관리 — 교인 목록", () => {
  it("이름을 누르면 바로 수정 화면이 열린다", async () => {
    api.member.mockResolvedValue({ id, name: "홍길동" });
    const user = userEvent.setup();
    renderWithChurch(<Members />, { withRouter: true });
    // 모바일 카드/데스크톱 표가 jsdom(미디어쿼리 미평가)에선 동시에 렌더되어
    // 같은 이름의 버튼이 두 벌 존재한다.
    const nameButtons = await screen.findAllByRole("button", { name: "홍길동" });
    expect(nameButtons.length).toBeGreaterThan(0);
    await user.click(nameButtons[0]);
    expect(await screen.findByText("교인 수정")).toBeInTheDocument();
    expect(api.member).toHaveBeenCalledWith(id);
  });

  it("뒤로가기 아이콘을 누르면 목록으로 돌아간다", async () => {
    api.member.mockResolvedValue({ id, name: "홍길동" });
    const user = userEvent.setup();
    renderWithChurch(<Members />, { withRouter: true });
    const nameButtons = await screen.findAllByRole("button", { name: "홍길동" });
    await user.click(nameButtons[0]);
    await screen.findByText("교인 수정");
    await user.click(screen.getByRole("button", { name: "교인 목록으로" }));
    expect(await screen.findByRole("button", { name: "교인 등록" })).toBeInTheDocument();
  });

  it("교인 삭제하기를 누르면 확인 팝업을 띄우고, 확인하면 목록으로 돌아간다", async () => {
    api.member.mockResolvedValue({ id, name: "홍길동" });
    api.deleteMember.mockResolvedValue();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderWithChurch(<Members />, { withRouter: true });
    const nameButtons = await screen.findAllByRole("button", { name: "홍길동" });
    await user.click(nameButtons[0]);
    await screen.findByText("교인 수정");

    await user.click(screen.getByRole("button", { name: "교인 삭제하기" }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("홍길동"));
    await waitFor(() => expect(api.deleteMember).toHaveBeenCalledWith(id));
    expect(await screen.findByRole("button", { name: "교인 등록" })).toBeInTheDocument();
  });

  it("교인 삭제하기에서 취소하면 삭제 요청을 보내지 않는다", async () => {
    api.member.mockResolvedValue({ id, name: "홍길동" });
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const user = userEvent.setup();
    renderWithChurch(<Members />, { withRouter: true });
    const nameButtons = await screen.findAllByRole("button", { name: "홍길동" });
    await user.click(nameButtons[0]);
    await screen.findByText("교인 수정");

    await user.click(screen.getByRole("button", { name: "교인 삭제하기" }));
    expect(api.deleteMember).not.toHaveBeenCalled();
  });

  it("봉사 필터를 선택하면 ID를 서버에 전달한다", async () => {
    api.affiliations.mockResolvedValue([{ id: familyId, type: "SERVICE", name: "찬양팀" }]);
    const user = userEvent.setup();
    renderWithChurch(<Members />, { withRouter: true });
    await user.click(screen.getByRole("button", { name: "상세 검색 열기" }));
    await screen.findByRole("option", { name: "찬양팀" });
    await userEvent.selectOptions(screen.getByLabelText("봉사"), familyId);
    await userEvent.click(screen.getByRole("button", { name: "검색" }));
    await waitFor(() =>
      expect(api.members).toHaveBeenLastCalledWith(
        expect.objectContaining({ serviceId: familyId, page: 0 }),
      ),
    );
  });

  it("교인 등록에서 새 프로필 필드와 정규화한 연락처를 함께 보낸다", async () => {
    api.saveMember.mockResolvedValue({ id });
    renderWithChurch(<Members />, { withRouter: true });
    await userEvent.click(screen.getByRole("button", { name: "교인 등록" }));
    await userEvent.type(await screen.findByLabelText("이름", { exact: true }), "김교인");
    await userEvent.type(screen.getByLabelText("연락처", { exact: true }), "010-1111-2222");
    await userEvent.type(screen.getByLabelText("차량번호(쉼표로 구분)"), "12가3456, 34나5678");
    await userEvent.selectOptions(screen.getByLabelText("결혼 여부"), "MARRIED");
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(api.saveMember).toHaveBeenCalledWith(
        null,
        expect.objectContaining({
          name: "김교인",
          phone: "01011112222",
          profile: expect.objectContaining({
            vehicleNumbers: ["12가3456", "34나5678"],
            maritalStatus: "MARRIED",
          }),
        }),
      ),
    );
  });
});

describe("교적부 관리 — 교인 수정 화면에서 가족 연결", () => {
  it("가족 이름을 따로 입력하지 않고도 교적부에서 찾은 사람과 바로 연결된다", async () => {
    const otherId = "b2222222-2222-2222-2222-222222222222";
    api.member.mockResolvedValue({ id, name: "홍길동" });
    api.families.mockResolvedValue([]);
    api.saveFamily.mockResolvedValue({ id: familyId, name: "홍길동 가족", members: [] });
    getMembers.mockResolvedValue({ members: [{ id: otherId, name: "김영희" }] });
    getMemberDetail.mockResolvedValue({ role: "", phone: "" });

    const user = userEvent.setup();
    renderWithChurch(<Members />, { withRouter: true });
    const nameButtons = await screen.findAllByRole("button", { name: "홍길동" });
    await user.click(nameButtons[0]);
    await screen.findByText("교인 수정");

    await user.click(screen.getByRole("button", { name: "+ 가족 구성원 추가" }));
    await user.click(screen.getByText("교적부에서 검색"));
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "김영희");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "김영희" }));

    await user.selectOptions(screen.getByLabelText("추가할 교인과의 관계"), "배우자");
    const familyCard = screen.getByRole("heading", { name: "가족 관계" }).closest("div");
    await user.click(within(familyCard).getByRole("button", { name: "저장" }));

    await waitFor(() => expect(api.saveFamily).toHaveBeenCalledWith(null, "홍길동 가족"));
    await waitFor(() =>
      expect(api.addFamilyMember).toHaveBeenCalledWith(familyId, id, "본인"),
    );
    await waitFor(() =>
      expect(api.addFamilyMember).toHaveBeenCalledWith(familyId, otherId, "배우자"),
    );
  });
});

describe("교적부 관리 — 교인 수정 화면에서 소속 지정", () => {
  it("직분·구역·부서는 라디오로 단일 선택, 봉사는 체크박스로 다중 선택한다", async () => {
    const elderId = "c1111111-1111-1111-1111-111111111111",
      deaconId = "c2222222-2222-2222-2222-222222222222",
      choirId = "c3333333-3333-3333-3333-333333333333",
      bandId = "c4444444-4444-4444-4444-444444444444";
    api.member.mockResolvedValue({ id, name: "홍길동", affiliations: [{ affiliationId: elderId }] });
    api.affiliations.mockResolvedValue([
      { id: elderId, type: "POSITION", name: "장로", active: true },
      { id: deaconId, type: "POSITION", name: "집사", active: true },
      { id: choirId, type: "SERVICE", name: "찬양팀", active: true },
      { id: bandId, type: "SERVICE", name: "방송팀", active: true },
    ]);
    api.assign.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<Members />, { withRouter: true });
    const nameButtons = await screen.findAllByRole("button", { name: "홍길동" });
    await user.click(nameButtons[0]);
    await screen.findByText("교인 수정");

    const positionGroup = within(await screen.findByRole("group", { name: "직분" }));
    expect(positionGroup.getByRole("radio", { name: "장로" })).toBeChecked();
    await user.click(positionGroup.getByRole("radio", { name: "집사" }));
    expect(positionGroup.getByRole("radio", { name: "장로" })).not.toBeChecked();
    expect(positionGroup.getByRole("radio", { name: "집사" })).toBeChecked();

    const serviceGroup = within(screen.getByRole("group", { name: "봉사" }));
    await user.click(serviceGroup.getByRole("checkbox", { name: "찬양팀" }));
    await user.click(serviceGroup.getByRole("checkbox", { name: "방송팀" }));
    expect(serviceGroup.getByRole("checkbox", { name: "찬양팀" })).toBeChecked();
    expect(serviceGroup.getByRole("checkbox", { name: "방송팀" })).toBeChecked();

    await user.type(screen.getByLabelText("소속 변경 사유"), "직분 변경");
    const affiliationCard = screen.getByRole("heading", { name: "소속 지정" }).closest(
      ".space-y-4",
    );
    await user.click(within(affiliationCard).getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.assign).toHaveBeenCalledWith(
        id,
        expect.arrayContaining([deaconId, choirId, bandId]),
        "직분 변경",
      ),
    );
    expect(api.assign.mock.calls[0][1]).not.toContain(elderId);
  });
});

describe("교적부 관리 — 교인 변경 요청", () => {
  it("반려 사유 없이 반려하지 못하고 원본 변경 충돌을 표시한다", async () => {
    api.changes.mockResolvedValue([
      {
        id: familyId,
        memberId: id,
        memberName: "홍길동",
        status: "PENDING",
        requestedAt: "2026-12-20T01:00:00Z",
        before: { phone: "01012345678" },
        changes: { phone: "01099998888" },
      },
    ]);
    api.approve.mockRejectedValue({
      response: { data: { message: "요청 후 교적 정보가 변경되었습니다." } },
    });
    renderWithChurch(<Changes />, { withRouter: true });
    // 모바일 카드/데스크톱 표가 jsdom(미디어쿼리 미평가)에선 동시에 렌더되어 같은 요청의
    // 버튼이 두 벌 존재한다 — 같은 요청을 가리키므로 어느 쪽을 눌러도 결과는 같다.
    expect((await screen.findAllByRole("button", { name: "반려", exact: true }))[0]).toBeDisabled();
    await userEvent.click(screen.getAllByRole("button", { name: "승인", exact: true })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "요청 후 교적 정보가 변경되었습니다.",
    );
    await userEvent.type(screen.getAllByLabelText("반려 사유")[0], "관리자 수정과 겹침");
    api.reject.mockResolvedValue({});
    await userEvent.click(screen.getAllByRole("button", { name: "반려", exact: true })[0]);
    await waitFor(() => expect(api.reject).toHaveBeenCalledWith(familyId, "관리자 수정과 겹침"));
  });

  it("사진 변경 요청은 작은 썸네일로 보여주고, 누르면 실제 변경 전/후 사진 팝업이 뜬다", async () => {
    const before = "https://cdn.example.com/before.jpg",
      after = "https://cdn.example.com/after.jpg";
    api.changes.mockResolvedValue([
      {
        id: familyId,
        memberId: id,
        memberName: "홍길동",
        status: "PENDING",
        requestedAt: "2026-12-20T01:00:00Z",
        before: { photoUrl: before },
        changes: { photoUrl: after },
      },
    ]);
    const user = userEvent.setup();
    renderWithChurch(<Changes />, { withRouter: true });
    expect(await screen.findByRole("columnheader", { name: "변경 항목" })).toBeInTheDocument();
    // 모바일 카드/데스크톱 표 양쪽에 썸네일이 렌더되므로 첫 번째(모바일 카드)만 본다.
    const beforeThumb = (await screen.findAllByAltText("변경 전 사진"))[0];
    expect(beforeThumb).toHaveAttribute("src", before);
    expect(screen.getAllByAltText("변경 후 사진")[0]).toHaveAttribute("src", after);
    expect(screen.queryByText(before)).not.toBeInTheDocument();
    expect(screen.queryByText(after)).not.toBeInTheDocument();

    await user.click(beforeThumb.closest("button"));
    expect(screen.getByText("홍길동 프로필 사진")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "확인" }));
    expect(screen.queryByText("홍길동 프로필 사진")).not.toBeInTheDocument();
  });

  it("프로필 수정 요청과 부서/직책 변경 신청(옛 member-change-request)을 종류 구분 없이 한 표에 합쳐서 보여주고, 승인 시 처리자 이름을 함께 보낸다", async () => {
    localStorage.setItem("user", JSON.stringify({ name: "김관리자" }));
    api.changes.mockResolvedValue([
      {
        id: familyId,
        memberId: id,
        memberName: "홍길동",
        status: "PENDING",
        requestedAt: "2026-12-19T01:00:00Z",
        before: { phone: "01012345678" },
        changes: { phone: "01099998888" },
      },
    ]);
    memberChangeRequestApi.list.mockResolvedValue([
      {
        id: 1,
        memberId: id,
        memberName: "홍길동",
        currentRegion: "1구역",
        currentDepartment: "청년부",
        currentSmallGroup: "",
        requestedRegion: "2구역",
        requestedDepartment: "장년부",
        requestedSmallGroup: "성가대",
        requestedAt: "2026-12-20T01:00:00Z",
      },
    ]);
    memberChangeRequestApi.approve.mockResolvedValue({});
    memberChangeRequestApi.reject.mockResolvedValue({});
    renderWithChurch(<Changes />, { withRouter: true, withAuth: true });
    // 같은 표 안에 "연락처"(프로필)와 "구역"(부서/직책) 행이 종류 구분 없이 함께 쌓인다.
    // (모바일 카드/데스크톱 표 양쪽에 렌더되므로 첫 번째만 확인한다.)
    expect((await screen.findAllByText("연락처"))[0]).toBeInTheDocument();
    expect(screen.getAllByText("구역")[0]).toBeInTheDocument();
    expect(screen.getAllByText("2구역")[0]).toBeInTheDocument();
    expect(screen.getAllByText("성가대")[0]).toBeInTheDocument();
    // 반려 사유는 프로필 수정 요청과 부서/직책 변경 신청 둘 다 입력칸이 있다(모바일 카드 2개 +
    // 데스크톱 표 2행 = 4개) — 날짜 내림차순 정렬이라 부서/직책(12/20) 요청이 맨 앞에 온다.
    const reasonInputs = screen.getAllByLabelText("반려 사유");
    expect(reasonInputs).toHaveLength(4);
    expect(screen.getAllByRole("button", { name: "반려", exact: true })[0]).toBeDisabled();

    await userEvent.type(reasonInputs[0], "현재 구역 유지");
    await userEvent.click(screen.getAllByRole("button", { name: "반려", exact: true })[0]);
    await waitFor(() =>
      expect(memberChangeRequestApi.reject).toHaveBeenCalledWith(1, "현재 구역 유지", "김관리자"),
    );

    await userEvent.click(screen.getAllByRole("button", { name: "승인", exact: true })[0]);
    await waitFor(() => expect(memberChangeRequestApi.approve).toHaveBeenCalledWith(1, "김관리자"));
    localStorage.removeItem("user");
  });

  it("요청이 10건을 넘으면 페이지네이션으로 나뉜다", async () => {
    api.changes.mockResolvedValue(
      Array.from({ length: 11 }, (_, i) => ({
        id: i + 1,
        memberId: id,
        memberName: `교인${i + 1}`,
        status: "PENDING",
        requestedAt: `2026-12-${String(i + 1).padStart(2, "0")}T01:00:00Z`,
        before: { address: "이전 주소" },
        changes: { address: `새 주소 ${i + 1}` },
      })),
    );
    renderWithChurch(<Changes />, { withRouter: true });
    // 날짜 내림차순 정렬이라 가장 최근(11번째 신청)이 1페이지에 온다. (모바일 카드/데스크톱 표
    // 양쪽에 렌더되므로 findAllByText로 찾는다.)
    await screen.findAllByText("교인11");
    expect(screen.queryByText("교인1")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect((await screen.findAllByText("교인1"))[0]).toBeInTheDocument();
    expect(screen.queryByText("교인11")).not.toBeInTheDocument();
  });
});
