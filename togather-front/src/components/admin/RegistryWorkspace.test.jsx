import {describe,it,expect,vi,beforeEach} from "vite-plus/test";
import {screen,waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {renderWithChurch} from "@/test/renderWithChurch";
import RegistryWorkspace from "./RegistryWorkspace";
vi.mock("@/services/registryService",() => ({registryApi:{members:vi.fn(),member:vi.fn(),saveMember:vi.fn(),families:vi.fn(),saveFamily:vi.fn(),affiliations:vi.fn(),statuses:vi.fn(),changes:vi.fn(),approve:vi.fn(),reject:vi.fn(),settings:vi.fn(),history:vi.fn()},registryImportApi:{fields:vi.fn(),preview:vi.fn(),commit:vi.fn(),job:vi.fn()},downloadRegistryFile:vi.fn()}));
import {registryApi as api,registryImportApi as imports} from "@/services/registryService";
const id="a6292f10-165b-4b00-b075-9b27dcf322e2",familyId="936109eb-1c6f-4017-8a6e-dc347b947166";
beforeEach(() => {
  vi.clearAllMocks();sessionStorage.clear();
  api.members.mockResolvedValue({content:[{id,name:"홍길동",phone:"01012345678",status:"ACTIVE"}],pageInfo:{totalPages:1,hasNext:false}});
  api.families.mockResolvedValue([]);api.affiliations.mockResolvedValue([]);api.statuses.mockResolvedValue([{code:"ACTIVE",name:"활동교인",active:true}]);api.history.mockResolvedValue([]);
  api.changes.mockResolvedValue([]);api.settings.mockResolvedValue({phonePublicDefault:false,addressPublicDefault:false,photoPublicDefault:false});
  imports.fields.mockResolvedValue({name:"이름",phone:"연락처"});
});
const render=() => renderWithChurch(<RegistryWorkspace onBack={() => {}} />,{withRouter:true});
describe("교적부 관리 흐름",() => {
  it("이름이 아닌 교적 ID로 상세 링크를 만든다",async () => {
    render();expect(await screen.findByRole("link",{name:"홍길동"})).toHaveAttribute("href",`/교적부/${id}`);
  });
  it("봉사 필터를 선택하면 ID를 서버에 전달한다",async () => {
    api.affiliations.mockResolvedValue([{id:familyId,type:"SERVICE",name:"찬양팀"}]);render();
    await screen.findByRole("option",{name:"찬양팀"});await userEvent.selectOptions(screen.getByLabelText("봉사"),familyId);await userEvent.click(screen.getByRole("button",{name:"검색"}));
    await waitFor(() => expect(api.members).toHaveBeenLastCalledWith(expect.objectContaining({serviceId:familyId,page:0})));
  });
  it("가족을 만들 때 교인이나 계정을 자동으로 만들지 않는다",async () => {
    render();await userEvent.click(screen.getByRole("button",{name:"가족",exact:true}));
    api.saveFamily.mockResolvedValue({id:familyId,name:"홍길동 가족",members:[]});api.families.mockResolvedValue([{id:familyId,name:"홍길동 가족",members:[]}]);
    await userEvent.type(await screen.findByLabelText("새 가족 이름"),"홍길동 가족");await userEvent.click(screen.getByRole("button",{name:"가족 만들기"}));
    await waitFor(() => expect(api.saveFamily).toHaveBeenCalledWith(null,"홍길동 가족"));expect(api.saveMember).not.toHaveBeenCalled();
  });
  it("반려 사유 없이 반려하지 못하고 원본 변경 충돌을 표시한다",async () => {
    api.changes.mockResolvedValue([{id:familyId,memberId:id,memberName:"홍길동",status:"PENDING",requestedAt:"2026-12-20T01:00:00Z",before:{phone:"01012345678"},changes:{phone:"01099998888"}}]);
    api.approve.mockRejectedValue({response:{data:{message:"요청 후 교적 정보가 변경되었습니다."}}});
    render();await userEvent.click(screen.getByRole("button",{name:"정보 수정 요청"}));
    expect(await screen.findByRole("button",{name:"반려",exact:true})).toBeDisabled();
    await userEvent.click(screen.getByRole("button",{name:"승인",exact:true}));expect(await screen.findByRole("alert")).toHaveTextContent("요청 후 교적 정보가 변경되었습니다.");
    await userEvent.type(screen.getByLabelText("반려 사유"),"관리자 수정과 겹침");api.reject.mockResolvedValue({});await userEvent.click(screen.getByRole("button",{name:"반려",exact:true}));
    await waitFor(() => expect(api.reject).toHaveBeenCalledWith(familyId,"관리자 수정과 겹침"));
  });
  it("교인 등록에서 새 프로필 필드와 정규화한 연락처를 함께 보낸다",async () => {
    api.saveMember.mockResolvedValue({id});render();await userEvent.click(screen.getByRole("button",{name:"교인 등록"}));
    await userEvent.type(await screen.findByLabelText("이름",{exact:true}),"김교인");await userEvent.type(screen.getByLabelText("연락처",{exact:true}),"010-1111-2222");
    await userEvent.type(screen.getByLabelText("차량번호(쉼표로 구분)"),"12가3456, 34나5678");await userEvent.selectOptions(screen.getByLabelText("결혼 여부"),"MARRIED");await userEvent.click(screen.getByRole("button",{name:"기본정보 저장"}));
    await waitFor(() => expect(api.saveMember).toHaveBeenCalledWith(null,expect.objectContaining({name:"김교인",phone:"01011112222",profile:expect.objectContaining({vehicleNumbers:["12가3456","34나5678"],maritalStatus:"MARRIED"})})));
  });
  it("오류 행이 있는 미리보기는 정상 행만 반영을 명시한 후 저장한다",async () => {
    const job={id:familyId,status:"PREVIEW",total:2,valid:1,failed:1,processed:0,headers:["이름","연락처"],mapping:{name:"이름",phone:"연락처"},rows:[{number:2,values:{name:"정상",phone:"01011112222"},errors:[]},{number:3,values:{name:"오류",phone:""},errors:["연락처 필요"]}]};
    imports.preview.mockResolvedValue(job);imports.commit.mockResolvedValue({...job,status:"COMPLETED",processed:1});render();await userEvent.click(screen.getByRole("button",{name:"엑셀 이관"}));
    await userEvent.upload(screen.getByLabelText("엑셀 파일"),new File(["data"],"members.xlsx",{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));await userEvent.click(screen.getByRole("button",{name:"미리보기·다시 검증"}));
    expect(await screen.findByRole("button",{name:"검증한 교적 2명 반영"})).toBeDisabled();expect(imports.commit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("checkbox",{name:"오류 행을 제외하고 정상 행만 반영"}));await userEvent.click(screen.getByRole("button",{name:"검증한 교적 1명 반영"}));
    await waitFor(() => expect(imports.commit).toHaveBeenCalledWith(familyId,true));
  });
});
