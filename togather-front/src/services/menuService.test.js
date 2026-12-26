import { describe, it, expect, vi, beforeEach } from "vite-plus/test";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));
vi.mock("@/contexts/ChurchContext", () => ({
  patchChurchCache: vi.fn(),
}));

import api from "@/services/api";
import { patchChurchCache } from "@/contexts/ChurchContext";
import defaultConfig from "@/config/church.config";
import { updateAdminMenus } from "./menuService";

describe("menuService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updateAdminMenus는 저장 후 숨긴 항목(하위 포함)을 뺀 트리를 church.nav에 즉시 반영한다", async () => {
    api.put.mockResolvedValue({});
    const tree = [
      { code: "A", visible: true, children: [{ code: "A1", visible: false, children: [] }] },
      { code: "B", visible: false, children: [{ code: "B1", visible: true, children: [] }] },
    ];

    await updateAdminMenus(tree);

    expect(patchChurchCache).toHaveBeenCalledWith("nav", [{ code: "A", visible: true, children: [] }]);
  });

  it("전부 숨기면 defaultConfig.nav로 폴백한다(ChurchContext 부팅 시 규칙과 동일)", async () => {
    api.put.mockResolvedValue({});
    const tree = [{ code: "A", visible: false, children: [] }];

    await updateAdminMenus(tree);

    expect(patchChurchCache).toHaveBeenCalledWith("nav", defaultConfig.nav);
  });
});
