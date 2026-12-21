import {describe,it,expect,vi,beforeEach} from "vite-plus/test";
import {screen,waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {renderWithChurch} from "@/test/renderWithChurch";
import MyRegistryPanel from "./MyRegistryPanel";
vi.mock("@/services/registryService",() => ({registryApi:{me:vi.fn(),myChanges:vi.fn(),requestChange:vi.fn(),visibility:vi.fn()}}));
import {registryApi as api} from "@/services/registryService";
const id="a6292f10-165b-4b00-b075-9b27dcf322e2";
beforeEach(() => {
  vi.clearAllMocks();api.me.mockResolvedValue({id,name:"홍길동",phone:"01012345678",address:"기존 주소",vehicleNumbers:[],family:{members:[{memberId:id,name:"홍길동",relationship:"세대주"}]},directoryDefaults:{phonePublicDefault:false,addressPublicDefault:false,photoPublicDefault:false}});api.myChanges.mockResolvedValue([]);
});
describe("내 교적과 공개 설정",() => {
  it("가족은 공개 ID로 연결하고 이름·생년월일 입력은 제공하지 않는다",async () => {
    renderWithChurch(<MyRegistryPanel />,{withRouter:true});expect(await screen.findByRole("link",{name:"홍길동"})).toHaveAttribute("href",`/교적부/${id}`);
    expect(screen.queryByRole("textbox",{name:"이름",exact:true})).not.toBeInTheDocument();expect(screen.getByRole("checkbox",{name:"연락처",exact:true})).not.toBeChecked();
  });
  it("바꾼 연락처·주소만 요청하며 가족 ID·직분은 전송하지 않는다",async () => {
    api.requestChange.mockResolvedValue({status:"PENDING"});renderWithChurch(<MyRegistryPanel />,{withRouter:true});
    const address=await screen.findByRole("textbox",{name:"주소",exact:true});await userEvent.clear(address);await userEvent.type(address,"새 주소");await userEvent.click(screen.getByRole("button",{name:"수정 요청 제출"}));
    await waitFor(() => expect(api.requestChange).toHaveBeenCalledWith({address:"새 주소"}));expect(await screen.findByText("수정 요청을 제출했습니다. 승인 전까지 현재 교적이 유지됩니다.")).toBeInTheDocument();
  });
  it("대기 요청은 중복 제출을 막고 공개 설정은 별도로 저장할 수 있다",async () => {
    api.myChanges.mockResolvedValue([{id:"request",status:"PENDING",requestedAt:"2026-12-20T01:00:00Z",changes:{address:"새 주소"}}]);api.visibility.mockResolvedValue({});
    renderWithChurch(<MyRegistryPanel />,{withRouter:true});expect(await screen.findByRole("button",{name:"수정 요청 제출"})).toBeDisabled();await userEvent.click(screen.getByRole("checkbox",{name:"연락처",exact:true}));await userEvent.click(screen.getByRole("button",{name:"공개 설정 저장"}));
    await waitFor(() => expect(api.visibility).toHaveBeenCalledWith({phonePublic:true,addressPublic:false,photoPublic:false}));expect(api.requestChange).not.toHaveBeenCalled();
  });
});
