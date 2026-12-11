import { describe, it, expect } from "vite-plus/test";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useNavigate } from "react-router";
import ChurchNewsTabs from "./ChurchNewsTabs";

function PrevPage() {
  return <p>이전 페이지</p>;
}

function BackButton() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      뒤로
    </button>
  );
}

function Page({ label }) {
  return (
    <>
      <ChurchNewsTabs active={label} />
      <p>{label} 본문</p>
    </>
  );
}

function renderWithHistory(initialPath) {
  return render(
    <MemoryRouter initialEntries={["/말씀?tab=예배 안내", initialPath]} initialIndex={1}>
      <BackButton />
      <Routes>
        <Route path="/말씀" element={<PrevPage />} />
        <Route path="/공지사항" element={<Page label="공지사항" />} />
        <Route path="/교회행사" element={<Page label="교회행사" />} />
        <Route path="/갤러리" element={<Page label="갤러리" />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ChurchNewsTabs — 공지사항/교회행사/갤러리 간 전환은 히스토리를 쌓지 않는다", () => {
  it("탭을 누르면 해당 라우트로 이동한다", () => {
    renderWithHistory("/공지사항");
    fireEvent.click(screen.getByRole("link", { name: "교회행사" }));
    expect(screen.getByText("교회행사 본문")).toBeInTheDocument();
  });

  it("탭을 여러 번 바꿔도 뒤로가기 한 번이면 그룹 진입 전 화면으로 돌아간다", () => {
    renderWithHistory("/공지사항");

    fireEvent.click(screen.getByRole("link", { name: "교회행사" }));
    fireEvent.click(screen.getByRole("link", { name: "갤러리" }));
    fireEvent.click(screen.getByRole("link", { name: "공지사항" }));
    expect(screen.getByText("공지사항 본문")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "뒤로" }));

    expect(screen.getByText("이전 페이지")).toBeInTheDocument();
  });
});
