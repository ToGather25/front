import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import MyRegistryPanel from "./MyRegistryPanel";

vi.mock("@/services/registryService", () => ({
  registryApi: {
    me: vi.fn(),
    myChanges: vi.fn(),
    myAffiliations: vi.fn(),
    requestChange: vi.fn(),
    visibility: vi.fn(),
  },
}));
vi.mock("@/services/myPageService", () => ({
  getMyPendingDeptChangeRequest: vi.fn(),
  requestDeptChange: vi.fn(),
}));
import { registryApi as api } from "@/services/registryService";
import { getMyPendingDeptChangeRequest, requestDeptChange } from "@/services/myPageService";

const id = "a6292f10-165b-4b00-b075-9b27dcf322e2";
const ME = {
  id,
  name: "홍길동",
  phone: "01012345678",
  address: "기존 주소",
  vehicleNumbers: [],
  role: "장로",
  department: "남선교회 1지회",
  region: "1구역",
  smallGroup: "에벤에셀 다락방",
  affiliations: [
    { id: "aff-1", type: "DISTRICT", name: "1구역 모임" },
    { id: "aff-2", type: "SERVICE", name: "성가대" },
  ],
  family: { members: [{ memberId: id, name: "홍길동", relationship: "세대주" }] },
  directoryDefaults: { phonePublicDefault: false, addressPublicDefault: false, photoPublicDefault: false },
};

beforeEach(() => {
  vi.clearAllMocks();
  api.me.mockResolvedValue(ME);
  api.myChanges.mockResolvedValue([]);
  api.myAffiliations.mockResolvedValue([
    { id: "dep-1", type: "DEPARTMENT", name: "청년부" },
    { id: "dis-1", type: "DISTRICT", name: "3구역" },
    { id: "svc-1", type: "SERVICE", name: "성가대" },
    { id: "svc-2", type: "SERVICE", name: "주차봉사" },
  ]);
  getMyPendingDeptChangeRequest.mockResolvedValue(null);
});

describe("내 교적과 공개 설정", () => {
  it("가족은 공개 ID로 연결하고 이름·생년월일 입력은 제공하지 않는다", async () => {
    renderWithChurch(<MyRegistryPanel />, { withRouter: true });
    expect(await screen.findByRole("link", { name: "홍길동" })).toHaveAttribute("href", `/교적부/${id}`);
    expect(screen.queryByRole("textbox", { name: "이름", exact: true })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "연락처", exact: true })).not.toBeChecked();
  });
  it("바꾼 연락처·주소만 요청하며 가족 ID·직분은 전송하지 않는다", async () => {
    api.requestChange.mockResolvedValue({ status: "PENDING" });
    renderWithChurch(<MyRegistryPanel />, { withRouter: true });
    const address = await screen.findByRole("textbox", { name: "주소", exact: true });
    await userEvent.clear(address);
    await userEvent.type(address, "새 주소");
    await userEvent.click(screen.getByRole("button", { name: "수정 요청 제출" }));
    await waitFor(() => expect(api.requestChange).toHaveBeenCalledWith({ address: "새 주소" }));
    expect(
      await screen.findByText("수정 요청을 제출했습니다. 승인 전까지 현재 교적이 유지됩니다."),
    ).toBeInTheDocument();
  });
  it("대기 요청은 중복 제출을 막고 공개 설정은 별도로 저장할 수 있다", async () => {
    api.myChanges.mockResolvedValue([
      { id: "request", status: "PENDING", requestedAt: "2026-12-20T01:00:00Z", changes: { address: "새 주소" } },
    ]);
    api.visibility.mockResolvedValue({});
    renderWithChurch(<MyRegistryPanel />, { withRouter: true });
    expect(await screen.findByRole("button", { name: "수정 요청 제출" })).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: "연락처", exact: true }));
    await userEvent.click(screen.getByRole("button", { name: "공개 설정 저장" }));
    await waitFor(() =>
      expect(api.visibility).toHaveBeenCalledWith({ phonePublic: true, addressPublic: false, photoPublic: false }),
    );
    expect(api.requestChange).not.toHaveBeenCalled();
  });
});

describe("부서 / 직책 — 내 교적 탭에 병합", () => {
  it("교적부 API의 직분·부서·구역과 SERVICE affiliation을 합친 봉사가 렌더된다", async () => {
    renderWithChurch(<MyRegistryPanel />, { withRouter: true });
    expect(await screen.findByText("장로")).toBeInTheDocument();
    expect(screen.getByText("남선교회 1지회")).toBeInTheDocument();
    expect(screen.getByText("1구역")).toBeInTheDocument();
    expect(screen.getByText("성가대")).toBeInTheDocument();
    expect(getMyPendingDeptChangeRequest).toHaveBeenCalled();
  });

  it("'변경 신청하기'를 클릭하면 직분 없이 소속 부서/구역은 select로, 봉사는 체크박스로 중복 선택할 수 있고, 신청하면 기존 dept-change API가 호출된다", async () => {
    const created = {
      id: 1,
      status: "PENDING",
      requestedRegion: "3구역",
      requestedDepartment: "청년부",
      requestedSmallGroup: "성가대, 주차봉사",
    };
    requestDeptChange.mockImplementation(async () => {
      getMyPendingDeptChangeRequest.mockResolvedValue(created);
      return created;
    });
    const user = userEvent.setup();
    renderWithChurch(<MyRegistryPanel />, { withRouter: true });
    await screen.findByText("장로");

    await user.click(await screen.findByRole("button", { name: "변경 신청하기" }));
    expect(screen.getByText("부서 / 직책 변경 신청")).toBeInTheDocument();
    expect(screen.queryByText("직분")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("소속 부서"), "청년부");
    await user.selectOptions(screen.getByLabelText("구역"), "3구역");

    // 드롭다운 바깥을 누르면 닫히므로, 봉사 선택은 바깥 클릭 없이 마지막에 이어서 한다.
    await user.click(screen.getByLabelText("봉사 (복수 선택)"));
    // "성가대"는 현재 봉사 소속이라 폼을 열 때 이미 체크된 상태 — 그대로 두고
    // "주차봉사"만 추가로 체크해 둘 다 신청되는지 확인한다.
    expect(screen.getByRole("checkbox", { name: "성가대" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "주차봉사" }));
    await user.click(screen.getByRole("button", { name: "신청하기" }));

    await waitFor(() =>
      expect(requestDeptChange).toHaveBeenCalledWith({
        region: "3구역",
        department: "청년부",
        smallGroup: "성가대, 주차봉사",
      }),
    );
    expect(await screen.findByText("검토 중")).toBeInTheDocument();
  });

  it("이미 대기 중인 신청이 있으면 '변경 신청하기' 대신 검토 중 상태와 요청값이 표시된다", async () => {
    getMyPendingDeptChangeRequest.mockResolvedValue({
      id: 5,
      status: "PENDING",
      requestedRegion: "2구역",
      requestedDepartment: "장년부",
      requestedSmallGroup: null,
    });
    renderWithChurch(<MyRegistryPanel />, { withRouter: true });

    expect(await screen.findByText("검토 중")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "변경 신청하기" })).not.toBeInTheDocument();
    expect(screen.getByText(/2구역.*장년부/)).toBeInTheDocument();
  });
});
