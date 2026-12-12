import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import SundaySchoolEditor from "./SundaySchoolEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const MENU_TREE = [
  {
    code: "SCHOOL",
    label: "주일학교",
    to: null,
    visible: true,
    orderNo: 2,
    children: [
      { code: "SCHOOL_KINDER", label: "유치부", to: "/주일학교?tab=유치부", visible: true, orderNo: 0, children: [] },
      { code: "SCHOOL_ELEM", label: "초등부", to: "/주일학교?tab=초등부", visible: true, orderNo: 1, children: [] },
    ],
  },
];

const CHURCH = {
  sundaySchool: [
    {
      key: "유치부",
      ageRange: "만 4–7세",
      worship: { time: "주일 오전 11:00", location: "유치부실 (2층)" },
      pastor: { name: "김전도사", role: "유치부 전도사", tel: "010-0000-0000", image: null },
      vision: "하나님을 사랑하는 어린이",
      description: "유치부 소개",
      activities: ["주일 예배", "VBS"],
      bgImage: null,
    },
  ],
};

function mockMenus(tree = MENU_TREE) {
  api.get.mockImplementation((url) => {
    if (url === "/church/admin/menus") return Promise.resolve({ data: { data: tree } });
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe("SundaySchoolEditor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("메뉴 관리의 '주일학교' 하위 메뉴 개수만큼 부서 카드를 보여준다(추가/삭제 버튼 없음)", async () => {
    mockMenus();
    renderWithChurch(<SundaySchoolEditor />, { church: CHURCH });

    expect(await screen.findByText("유치부")).toBeInTheDocument();
    expect(screen.getByText("초등부")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "+ 부서 추가" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "부서 삭제" })).not.toBeInTheDocument();
  });

  it("메뉴와 일치하는 기존 콘텐츠를 입력창에 채운다", async () => {
    mockMenus();
    renderWithChurch(<SundaySchoolEditor />, { church: CHURCH });

    expect(await screen.findByDisplayValue("만 4–7세")).toBeInTheDocument();
    expect(screen.getByDisplayValue("김전도사")).toBeInTheDocument();
    expect(screen.getByLabelText("유치부 주요 활동")).toHaveValue("주일 예배\nVBS");
  });

  it("메뉴에 있지만 아직 콘텐츠가 없는 부서(초등부)는 빈 입력창으로 보여준다", async () => {
    mockMenus();
    renderWithChurch(<SundaySchoolEditor />, { church: CHURCH });

    await screen.findByText("초등부");
    expect(screen.getByLabelText("초등부 주요 활동")).toHaveValue("");
  });

  it("저장하면 메뉴 기준 부서 내용을 PUT한다", async () => {
    mockMenus();
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<SundaySchoolEditor />, { church: CHURCH });

    await screen.findByText("초등부");
    await user.type(screen.getByLabelText("초등부 주요 활동"), "주일 예배");
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/SUNDAY_SCHOOL",
        expect.arrayContaining([
          expect.objectContaining({ key: "유치부" }),
          expect.objectContaining({ key: "초등부", activities: ["주일 예배"] }),
        ]),
      ),
    );
  });

  it("메뉴에서 빠진 기존 부서 콘텐츠는 화면에 보이지 않아도 저장 시 보존된다", async () => {
    mockMenus(); // 메뉴에는 유치부/초등부만 있음
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<SundaySchoolEditor />, {
      church: {
        sundaySchool: [
          ...CHURCH.sundaySchool,
          { key: "중·고등부", ageRange: "", worship: {}, pastor: {}, activities: [], bgImage: null },
        ],
      },
    });

    await screen.findByText("유치부");
    expect(screen.queryByText("중·고등부")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/SUNDAY_SCHOOL",
        expect.arrayContaining([expect.objectContaining({ key: "중·고등부" })]),
      ),
    );
  });

  it("주일학교 메뉴가 없으면 안내 문구를 보여준다", async () => {
    mockMenus([]);
    renderWithChurch(<SundaySchoolEditor />, { church: CHURCH });

    expect(
      await screen.findByText(/메뉴 관리 > 주일학교 하위 메뉴가 없습니다/),
    ).toBeInTheDocument();
  });
});
