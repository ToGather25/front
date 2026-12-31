import { describe, it, expect, beforeEach } from "vite-plus/test";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import Nurture from "./Nurture";

// 로그인 필요 안내는 더 이상 이 페이지에서 카드 클릭을 가로채 보여주지 않는다 —
// /말씀/읽기, /말씀/쓰기 쪽 화면이 각자 로그인 체크를 이미 갖고 있어서(BibleRead.jsx,
// BibleWrite.jsx), 안내 팝업은 실제 그 화면에 들어갔을 때 뜬다. 여기서는 카드 클릭이
// 로그인 여부와 무관하게 해당 라우트로 그냥 이동하는지만 확인한다.
describe("Nurture — 성경읽기/쓰기 탭", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("성경 읽기 카드를 클릭하면 /말씀/읽기로 이동한다(로그인 체크는 그 화면 몫)", async () => {
    const user = userEvent.setup();
    renderWithChurch(
      <Routes>
        <Route path="/양육훈련" element={<Nurture />} />
        <Route path="/말씀/읽기" element={<div>성경 읽기 화면 진입 확인용 마커</div>} />
      </Routes>,
      { withAuth: true, initialEntries: ["/양육훈련"] },
    );

    await user.click(screen.getByText("성경 읽기"));
    expect(screen.getByText("성경 읽기 화면 진입 확인용 마커")).toBeInTheDocument();
  });

  it("성경 쓰기 카드를 클릭하면 /말씀/쓰기로 이동한다(로그인 체크는 그 화면 몫)", async () => {
    const user = userEvent.setup();
    renderWithChurch(
      <Routes>
        <Route path="/양육훈련" element={<Nurture />} />
        <Route path="/말씀/쓰기" element={<div>성경 쓰기 화면 진입 확인용 마커</div>} />
      </Routes>,
      { withAuth: true, initialEntries: ["/양육훈련"] },
    );

    await user.click(screen.getByText("성경 쓰기"));
    expect(screen.getByText("성경 쓰기 화면 진입 확인용 마커")).toBeInTheDocument();
  });

  it("구역모임에서 데이터 없는 필드(장소/인원)는 아예 렌더하지 않는다", () => {
    renderWithChurch(<Nurture />, {
      withAuth: true,
      initialEntries: ["/양육훈련?tab=NURTURE_DISTRICT"],
      church: {
        ...churchConfig,
        districtMeetings: [{ name: "1구역", leader: "홍길동 구역장", time: "매주 목요일 오후 7:30" }],
      },
    });

    expect(screen.getByText("구역장")).toBeInTheDocument();
    expect(screen.getByText("모임")).toBeInTheDocument();
    expect(screen.queryByText("장소")).not.toBeInTheDocument();
    expect(screen.queryByText("인원")).not.toBeInTheDocument();
  });

  it("오늘의 묵상 iframe은 교회 프로필에 devotionUrl이 없으면 기본 QT Land 주소를 쓴다", () => {
    renderWithChurch(<Nurture />, {
      withAuth: true,
      initialEntries: ["/양육훈련?tab=NURTURE_DEVOTION"],
    });

    expect(screen.getByTitle("오늘의 묵상 - QT Land")).toHaveAttribute(
      "src",
      "https://www.qtland.com/quiet/quiet.php?cate=A",
    );
  });

  it("오늘의 묵상 iframe은 교회 프로필의 devotionUrl이 있으면 그 주소를 쓴다(교회별 설정)", () => {
    renderWithChurch(<Nurture />, {
      withAuth: true,
      initialEntries: ["/양육훈련?tab=NURTURE_DEVOTION"],
      church: { ...churchConfig, profile: { devotionUrl: "https://www.godpia.com/qt/qt.asp" } },
    });

    expect(screen.getByTitle("오늘의 묵상 - QT Land")).toHaveAttribute(
      "src",
      "https://www.godpia.com/qt/qt.asp",
    );
  });

  it("관리자가 메뉴관리에서 숨긴 탭(공개 메뉴 API 응답에 없는 항목)은 탭 버튼에서도 빠진다", () => {
    renderWithChurch(<Nurture />, {
      withAuth: true,
      initialEntries: ["/양육훈련"],
      church: {
        ...churchConfig,
        nav: churchConfig.nav.map((item) =>
          item.label === "양육·훈련"
            ? {
                ...item,
                children: item.children.filter(
                  (c) => c.label !== "제자훈련" && c.label !== "양육 프로그램",
                ),
              }
            : item,
        ),
      },
    });

    expect(screen.getByRole("button", { name: "구역 모임" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "제자훈련" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "양육 프로그램" })).not.toBeInTheDocument();
  });
});
