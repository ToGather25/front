import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import { Members, Changes } from "./RegistryWorkspace";
vi.mock("@/services/registryService", () => ({
  registryApi: {
    members: vi.fn(),
    member: vi.fn(),
    saveMember: vi.fn(),
    families: vi.fn(),
    saveFamily: vi.fn(),
    addFamilyMember: vi.fn(),
    removeFamilyMember: vi.fn(),
    affiliations: vi.fn(),
    statuses: vi.fn(),
    changes: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    settings: vi.fn(),
    history: vi.fn(),
  },
  downloadRegistryFile: vi.fn(),
}));
vi.mock("@/services/memberService", () => ({
  getMembers: vi.fn(),
  getMemberDetail: vi.fn(),
}));
import { registryApi as api } from "@/services/registryService";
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
  api.settings.mockResolvedValue({
    phonePublicDefault: false,
    addressPublicDefault: false,
    photoPublicDefault: false,
  });
});
describe("교적부 관리 — 교인 목록", () => {
  it("이름을 누르면 (공개 교적부가 아니라) 교인 수정 화면으로 이동한다", async () => {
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

    await user.click(screen.getByText("교적부에서 검색"));
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "김영희");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "김영희" }));

    await user.selectOptions(screen.getByLabelText("추가할 교인과의 관계"), "배우자");
    await user.click(screen.getByRole("button", { name: "가족 구성원 저장" }));

    await waitFor(() => expect(api.saveFamily).toHaveBeenCalledWith(null, "홍길동 가족"));
    await waitFor(() => expect(api.addFamilyMember).toHaveBeenCalledWith(familyId, id, ""));
    await waitFor(() =>
      expect(api.addFamilyMember).toHaveBeenCalledWith(familyId, otherId, "배우자"),
    );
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
    expect(await screen.findByRole("button", { name: "반려", exact: true })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "승인", exact: true }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "요청 후 교적 정보가 변경되었습니다.",
    );
    await userEvent.type(screen.getByLabelText("반려 사유"), "관리자 수정과 겹침");
    api.reject.mockResolvedValue({});
    await userEvent.click(screen.getByRole("button", { name: "반려", exact: true }));
    await waitFor(() => expect(api.reject).toHaveBeenCalledWith(familyId, "관리자 수정과 겹침"));
  });
});
