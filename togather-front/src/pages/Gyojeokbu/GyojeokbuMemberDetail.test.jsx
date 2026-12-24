import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import GyojeokbuMemberDetail from "./GyojeokbuMemberDetail";

const BASE_MEMBER = { id: "m1", name: "김민수", role: "장로", region: "1구역" };

describe("GyojeokbuMemberDetail — 연락처 정보", () => {
  it("데이터가 없으면 전화번호/이메일/주소가 '-'로 표시되고 가족은 안내 문구가 뜬다", () => {
    renderWithChurch(<GyojeokbuMemberDetail member={BASE_MEMBER} index={0} total={1} onBack={() => {}} />, {
      withRouter: true,
    });
    expect(screen.getAllByText("-").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText("등록된 가족 정보가 없습니다.")).toBeInTheDocument();
  });

  it("전화번호가 있으면 tel: 링크로 걸린다", () => {
    renderWithChurch(
      <GyojeokbuMemberDetail
        member={{ ...BASE_MEMBER, phone: "010-1234-5678" }}
        index={0}
        total={1}
        onBack={() => {}}
      />,
      { withRouter: true },
    );
    const link = screen.getByRole("link", { name: "010-1234-5678" });
    expect(link).toHaveAttribute("href", "tel:01012345678");
  });

  it("전화번호가 붙임표 없이 와도 010-xxxx-xxxx 형식으로 보여준다", () => {
    renderWithChurch(
      <GyojeokbuMemberDetail
        member={{ ...BASE_MEMBER, phone: "01012345678" }}
        index={0}
        total={1}
        onBack={() => {}}
      />,
      { withRouter: true },
    );
    expect(screen.getByRole("link", { name: "010-1234-5678" })).toBeInTheDocument();
  });

  it("주소는 동/읍/면 수준까지만(앞 3토큰) 잘라서 보여준다", () => {
    renderWithChurch(
      <GyojeokbuMemberDetail
        member={{ ...BASE_MEMBER, address: "경기도 부천시 옥길동 123-45 e편한세상 101동 203호" }}
        index={0}
        total={1}
        onBack={() => {}}
      />,
      { withRouter: true },
    );
    expect(screen.getByText("경기도 부천시 옥길동")).toBeInTheDocument();
    expect(screen.queryByText(/101동/)).not.toBeInTheDocument();
  });

  it("가족 목록이 오면 보여주고, 본인 항목은 제외한다", () => {
    renderWithChurch(
      <GyojeokbuMemberDetail
        member={{
          ...BASE_MEMBER,
          family: [
            { memberId: "m1", name: "김민수", relationship: "본인" },
            { memberId: "m2", name: "이수진", relationship: "배우자" },
          ],
        }}
        index={0}
        total={1}
        onBack={() => {}}
      />,
      { withRouter: true },
    );
    expect(screen.getByText("이수진")).toBeInTheDocument();
    expect(screen.getByText("배우자")).toBeInTheDocument();
    expect(screen.queryByText("등록된 가족 정보가 없습니다.")).not.toBeInTheDocument();
    // "김민수"는 모바일 헤더 제목 + 프로필 카드, 두 곳에서만 나와야 한다 — 가족 목록
    // 안에 본인(m1) 항목이 세 번째로 또 뜨면 안 된다.
    expect(screen.getAllByText("김민수")).toHaveLength(2);
  });

  it("addressSummary가 오면 그걸 그대로 쓰고 다시 자르지 않는다", () => {
    renderWithChurch(
      <GyojeokbuMemberDetail
        member={{ ...BASE_MEMBER, addressSummary: "경기도 부천시 옥길동" }}
        index={0}
        total={1}
        onBack={() => {}}
      />,
      { withRouter: true },
    );
    expect(screen.getByText("경기도 부천시 옥길동")).toBeInTheDocument();
  });
});
