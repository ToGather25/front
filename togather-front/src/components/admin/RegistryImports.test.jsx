import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import RegistryImports from "./RegistryImports";
vi.mock("@/services/registryService", () => ({
  registryImportApi: {
    fields: vi.fn(),
    preview: vi.fn(),
    commit: vi.fn(),
    job: vi.fn(),
  },
  downloadRegistryFile: vi.fn(),
}));
import { registryImportApi as imports } from "@/services/registryService";
const familyId = "936109eb-1c6f-4017-8a6e-dc347b947166";
beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  imports.fields.mockResolvedValue({ name: "이름", phone: "연락처" });
});
describe("교적부 관리 — 엑셀 이관", () => {
  it("오류 행이 있는 미리보기는 정상 행만 반영을 명시한 후 저장한다", async () => {
    const job = {
      id: familyId,
      status: "PREVIEW",
      total: 2,
      valid: 1,
      failed: 1,
      processed: 0,
      headers: ["이름", "연락처"],
      mapping: { name: "이름", phone: "연락처" },
      rows: [
        { number: 2, values: { name: "정상", phone: "01011112222" }, errors: [] },
        { number: 3, values: { name: "오류", phone: "" }, errors: ["연락처 필요"] },
      ],
    };
    imports.preview.mockResolvedValue(job);
    imports.commit.mockResolvedValue({ ...job, status: "COMPLETED", processed: 1 });
    renderWithChurch(<RegistryImports />, { withRouter: true });
    await userEvent.upload(
      screen.getByLabelText("엑셀 파일"),
      new File(["data"], "members.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    await userEvent.click(screen.getByRole("button", { name: "미리보기 검증" }));
    expect(await screen.findByRole("button", { name: "검증한 교적 2명 반영" })).toBeDisabled();
    expect(imports.commit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("checkbox", { name: "오류 행을 제외하고 정상 행만 반영" }));
    await userEvent.click(screen.getByRole("button", { name: "검증한 교적 1명 반영" }));
    await waitFor(() => expect(imports.commit).toHaveBeenCalledWith(familyId, true));
  });
});
