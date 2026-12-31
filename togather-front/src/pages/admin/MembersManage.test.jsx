import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import MembersManage from "./MembersManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const MEMBERS_RESPONSE = {
  content: [{ id: "abc-123", name: "김은혜", phone: "01011112222", status: "ACTIVE" }],
  pageInfo: { totalPages: 1, hasNext: false },
};

const PENDING_RESPONSE = [
  {
    requestId: 101,
    name: "홍길동",
    phone: "010-1111-2222",
    birthDate: "1990-05-12",
    newcomer: true,
    status: "PENDING",
    requestedAt: "2026-07-08T09:00:00Z",
  },
];

const CHANGE_REQUEST_RESPONSE = [
  {
    id: 201,
    memberId: "abc-123",
    memberName: "김은혜",
    status: "PENDING",
    requestedAt: "2026-07-08T09:00:00Z",
    before: { phone: "01011112222" },
    changes: { phone: "01099998888" },
  },
];

function mockGets({
  members = MEMBERS_RESPONSE,
  pending = PENDING_RESPONSE,
  changes = CHANGE_REQUEST_RESPONSE,
  deptChanges = [],
} = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/church/admin/signup-requests") return Promise.resolve({ data: { data: pending } });
    if (url === "/church/admin/profile-change-requests")
      return Promise.resolve({ data: { data: changes } });
    if (url === "/church/admin/member-change-requests")
      return Promise.resolve({ data: { data: deptChanges } });
    if (url === "/church/admin/registry/members")
      return Promise.resolve({ data: { data: members } });
    if (url === "/church/admin/registry/members/abc-123")
      return Promise.resolve({ data: { data: members.content[0] } });
    return Promise.resolve({ data: { data: [] } });
  });
}

describe("MembersManage — 교적부 관리 탭 구성", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockGets();
  });

  it("기본 탭은 교인 목록이고, 교적부 관리 API의 교인 목록을 보여준다", async () => {
    renderWithChurch(<MembersManage />, { withRouter: true });
    expect((await screen.findAllByRole("button", { name: "김은혜" })).length).toBeGreaterThan(0);
    expect(api.get).toHaveBeenCalledWith("/church/admin/registry/members", expect.any(Object));
  });

  it("교인 변경 요청 배지 건수는 프로필 수정 요청과 부서/직책 변경 신청을 합산한다", async () => {
    mockGets({
      changes: CHANGE_REQUEST_RESPONSE, // 1건
      deptChanges: [
        {
          id: 301,
          memberId: "abc-123",
          memberName: "김은혜",
          currentRegion: "1구역",
          requestedRegion: "2구역",
          requestedAt: "2026-07-08T09:00:00Z",
        },
      ], // 1건
    });
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });

    const tab = await screen.findByRole("button", { name: /교인 변경 요청/ });
    expect(tab).toHaveTextContent("2");
  });

  it("교인 변경 요청을 승인하면 새로고침 없이 배지 건수가 바로 줄어든다", async () => {
    mockGets({ changes: CHANGE_REQUEST_RESPONSE, deptChanges: [] });
    api.post.mockResolvedValue({ data: { data: {} } });
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });

    const tab = await screen.findByRole("button", { name: /교인 변경 요청/ });
    expect(tab).toHaveTextContent("1");

    await user.click(tab);
    await screen.findAllByText("김은혜");

    // 승인 처리 후에는 배지 집계용 조회도 빈 결과를 내려준다(서버 상태 반영).
    mockGets({ changes: [], deptChanges: [] });
    await user.click(screen.getAllByRole("button", { name: "승인" })[0]);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/church/admin/profile-change-requests/201/approve"),
    );
    await waitFor(() => expect(tab).not.toHaveTextContent("1"));
  });

  it("교인 변경 요청 탭은 profile-change-requests 결과를 보여준다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });

    await user.click(screen.getByRole("button", { name: /교인 변경 요청/ }));

    expect(await screen.findAllByText("김은혜").then((els) => els.length)).toBeGreaterThan(0);
    expect(api.get).toHaveBeenCalledWith(
      "/church/admin/profile-change-requests",
      expect.any(Object),
    );
  });

  it("가입 승인 대기 탭은 GET /church/admin/signup-requests 결과를 보여준다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });

    await user.click(screen.getByRole("button", { name: /가입 승인 대기/ }));

    expect((await screen.findAllByText("홍길동")).length).toBeGreaterThan(0);
    expect(api.get).toHaveBeenCalledWith("/church/admin/signup-requests", {
      params: { status: "PENDING" },
    });
  });

  it("승인을 누르면 approve를 호출하고(이름+생년월일 후보가 1명이라 바로 승인됨) 목록을 다시 불러온다", async () => {
    api.post.mockResolvedValue({ data: { data: { status: "APPROVED" } } });
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });
    await user.click(screen.getByRole("button", { name: /가입 승인 대기/ }));
    await screen.findAllByText("홍길동");

    mockGets({ pending: [] });
    await user.click(screen.getAllByRole("button", { name: "승인" })[0]);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/church/admin/signup-requests/101/approve",
        undefined,
      ),
    );
    expect(await screen.findByText("대기 중인 가입 신청이 없습니다.")).toBeInTheDocument();
  });

  it("교적부 후보가 없으면 등록 확인 모달을 보여주고, 등록 및 승인하기를 누르면 confirmNewRegistration과 함께 다시 승인 요청한다", async () => {
    api.post.mockResolvedValueOnce({
      data: { data: { status: "NEEDS_REGISTRATION_CONFIRM", candidates: [] } },
    });
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });
    await user.click(screen.getByRole("button", { name: /가입 승인 대기/ }));
    await screen.findAllByText("홍길동");

    await user.click(screen.getAllByRole("button", { name: "승인" })[0]);

    expect(
      await screen.findByText("교적부에 등록되어 있지 않은 성도입니다.", { exact: false }),
    ).toBeInTheDocument();

    api.post.mockResolvedValueOnce({ data: { data: { status: "APPROVED" } } });
    await user.click(screen.getByRole("button", { name: "등록 및 승인하기" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/church/admin/signup-requests/101/approve", {
        confirmNewRegistration: true,
      }),
    );
  });

  it("동명이인 후보가 여러 명이면 선택 모달을 보여주고, 고른 뒤 승인하기를 누르면 memberRegistryId와 함께 다시 승인 요청한다", async () => {
    api.post.mockResolvedValueOnce({
      data: {
        data: {
          status: "NEEDS_CANDIDATE_SELECTION",
          candidates: [
            { memberRegistryId: 10, name: "홍길동", birthDate: "1990-05-12", phone: "010-1111-2222" },
            { memberRegistryId: 11, name: "홍길동", birthDate: "1990-05-12", phone: "010-9999-8888" },
          ],
        },
      },
    });
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });
    await user.click(screen.getByRole("button", { name: /가입 승인 대기/ }));
    await screen.findAllByText("홍길동");

    await user.click(screen.getAllByRole("button", { name: "승인" })[0]);

    const approveInModal = await screen.findByRole("button", { name: "승인하기" });
    expect(approveInModal).toBeDisabled();

    const radios = screen.getAllByRole("radio");
    await user.click(radios[1]);
    expect(approveInModal).toBeEnabled();

    api.post.mockResolvedValueOnce({ data: { data: { status: "APPROVED" } } });
    await user.click(approveInModal);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/church/admin/signup-requests/101/approve", {
        memberRegistryId: 11,
      }),
    );
  });

  it("거절이 실패하면 에러 메시지를 보여준다", async () => {
    api.post.mockRejectedValue(new Error("network error"));
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });
    await user.click(screen.getByRole("button", { name: /가입 승인 대기/ }));
    await screen.findAllByText("홍길동");

    await user.click(screen.getAllByRole("button", { name: "거절" })[0]);

    expect(
      await screen.findByText("거절에 실패했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
  });

  it("교인 변경 요청 표에서 이름을 누르면 교인 목록 탭으로 넘어가 그 사람의 수정 화면이 바로 열린다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });

    await user.click(screen.getByRole("button", { name: /교인 변경 요청/ }));
    await user.click((await screen.findAllByRole("button", { name: "김은혜" }))[0]);

    expect(await screen.findByText("교인 수정")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/church/admin/registry/members/abc-123");
  });

  it("소속/교적부 설정/엑셀 이관 탭도 전환된다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<MembersManage />, { withRouter: true });
    await screen.findAllByRole("button", { name: "김은혜" });

    await user.click(screen.getByRole("button", { name: "소속 관리" }));
    expect(await screen.findByRole("button", { name: "소속 추가" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "소속 추가" }));
    expect(await screen.findByLabelText("소속 이름")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "교적부 설정" }));
    expect(await screen.findByText("교적부 공개 기본값")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "엑셀 이관" }));
    expect(await screen.findByLabelText("엑셀 파일")).toBeInTheDocument();
  });
});
