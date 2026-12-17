import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import MenusManage from "./MenusManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));

import api from "@/services/api";

const TREE = [
  {
    code: "INTRO",
    label: "교회소개",
    to: "/교회소개",
    visible: true,
    orderNo: 0,
    children: [{ code: "GREETING", label: "인사말", to: "/교회소개?tab=인사말", visible: true, orderNo: 0, children: [] }],
  },
];

describe("MenusManage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: TREE } });
    api.put.mockResolvedValue({ data: null });
  });

  it("관리자 메뉴 트리를 조회해 코드·이름·경로를 보여준다", async () => {
    renderWithChurch(<MenusManage />);
    expect(api.get).toHaveBeenCalledWith("/church/admin/menus");
    const desktopEl = await screen.findByTestId("menus-desktop");
    const desktop = within(desktopEl);
    await desktop.findByDisplayValue("INTRO");
    expect(desktop.getByDisplayValue("교회소개")).toBeInTheDocument();
    expect(desktop.getByDisplayValue("GREETING")).toBeInTheDocument();
  });

  it("메뉴 구조(코드/이름/경로)는 읽기 전용이고, 추가·하위 추가·삭제 버튼이 없지만 순서 이동은 가능하다", async () => {
    renderWithChurch(<MenusManage />);
    const desktopEl = await screen.findByTestId("menus-desktop");
    const desktop = within(desktopEl);
    await desktop.findByDisplayValue("INTRO");

    expect(desktop.getByDisplayValue("INTRO")).toBeDisabled();
    expect(desktop.getByDisplayValue("교회소개")).toBeDisabled();
    expect(desktop.getByDisplayValue("/교회소개")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "+ 메뉴 추가" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "+ 하위" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "삭제" })).not.toBeInTheDocument();
    expect(desktop.getAllByRole("button", { name: "위로 이동" }).length).toBeGreaterThan(0);
    expect(desktop.getAllByRole("button", { name: "아래로 이동" }).length).toBeGreaterThan(0);
  });

  it("상위 메뉴의 노출을 끄면 하위 메뉴도 함께 꺼진 채로 저장된다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<MenusManage />);
    const desktopEl = await screen.findByTestId("menus-desktop");
    const desktop = within(desktopEl);
    await desktop.findByDisplayValue("INTRO");

    const checkboxes = desktop.getAllByRole("checkbox", { name: "노출" });
    expect(checkboxes[1]).toBeChecked(); // GREETING(하위)은 시작은 켜져 있다
    await user.click(checkboxes[0]); // INTRO(상위) 끄기
    expect(checkboxes[0]).not.toBeChecked();
    expect(checkboxes[1]).not.toBeChecked(); // 하위도 같이 꺼진다

    await user.click(screen.getByRole("button", { name: "변경사항 저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/church/admin/menus", [
        {
          code: "INTRO",
          label: "교회소개",
          to: "/교회소개",
          visible: false,
          orderNo: 0,
          children: [
            {
              code: "GREETING",
              label: "인사말",
              to: "/교회소개?tab=인사말",
              visible: false,
              orderNo: 0,
              children: [],
            },
          ],
        },
      ]),
    );
  });

  it("노출 체크를 해제할 수 있다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<MenusManage />);
    const desktopEl = await screen.findByTestId("menus-desktop");
    const desktop = within(desktopEl);
    await desktop.findByDisplayValue("INTRO");

    const checkboxes = desktop.getAllByRole("checkbox", { name: "노출" });
    expect(checkboxes[0]).toBeChecked();
    await user.click(checkboxes[0]);
    expect(checkboxes[0]).not.toBeChecked();
  });

  it("위/아래 이동 버튼으로 최상위 메뉴 순서를 바꿀 수 있다", async () => {
    const twoTopLevel = [
      TREE[0],
      { code: "WORSHIP", label: "예배·방송", to: null, visible: true, orderNo: 1, children: [] },
    ];
    api.get.mockResolvedValue({ data: { data: twoTopLevel } });
    const user = userEvent.setup();
    renderWithChurch(<MenusManage />);
    const desktopEl = await screen.findByTestId("menus-desktop");
    const desktop = within(desktopEl);
    await desktop.findByDisplayValue("INTRO");

    await user.click(desktop.getAllByRole("button", { name: "아래로 이동" })[0]);
    await user.click(screen.getByRole("button", { name: "변경사항 저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/menus",
        expect.arrayContaining([expect.objectContaining({ code: "WORSHIP", orderNo: 0 })]),
      ),
    );
    const [, payload] = api.put.mock.calls[api.put.mock.calls.length - 1];
    expect(payload.map((n) => n.code)).toEqual(["WORSHIP", "INTRO"]);
  });
});
