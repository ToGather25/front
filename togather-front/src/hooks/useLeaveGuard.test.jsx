import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, Link } from "react-router";
import { useLeaveGuard, useModalLeaveGuard } from "./useLeaveGuard";

function EditorPage({ isDirty }) {
  const leaveGuard = useLeaveGuard(isDirty);
  return (
    <div>
      {leaveGuard}
      <p>편집 화면</p>
      <Link to="/other">다른 화면으로</Link>
    </div>
  );
}

function OtherPage() {
  return <p>다른 화면</p>;
}

function renderWithRouter(isDirty) {
  const router = createMemoryRouter(
    [
      { path: "/", element: <EditorPage isDirty={isDirty} /> },
      { path: "/other", element: <OtherPage /> },
    ],
    { initialEntries: ["/"] },
  );
  return render(<RouterProvider router={router} />);
}

describe("useLeaveGuard — 데이터 라우터 안에서는 변경사항이 있으면 네비게이션을 막는다", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("isDirty가 false면 바로 이동하고 경고 모달이 뜨지 않는다", async () => {
    const user = userEvent.setup();
    renderWithRouter(false);

    await user.click(screen.getByRole("link", { name: "다른 화면으로" }));

    expect(await screen.findByText("다른 화면")).toBeInTheDocument();
    expect(screen.queryByText("저장하지 않은 변경사항이 있습니다")).not.toBeInTheDocument();
  });

  it("isDirty가 true면 이동을 막고 경고 모달을 띄우며, '계속 편집하기'를 누르면 그대로 남는다", async () => {
    const user = userEvent.setup();
    renderWithRouter(true);

    await user.click(screen.getByRole("link", { name: "다른 화면으로" }));

    expect(await screen.findByText("저장하지 않은 변경사항이 있습니다")).toBeInTheDocument();
    expect(screen.getByText("편집 화면")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "계속 편집하기" }));

    expect(screen.queryByText("저장하지 않은 변경사항이 있습니다")).not.toBeInTheDocument();
    expect(screen.getByText("편집 화면")).toBeInTheDocument();
  });

  it("isDirty가 true일 때 '저장 안 하고 나가기'를 누르면 실제로 이동한다", async () => {
    const user = userEvent.setup();
    renderWithRouter(true);

    await user.click(screen.getByRole("link", { name: "다른 화면으로" }));
    await user.click(await screen.findByRole("button", { name: "저장 안 하고 나가기" }));

    expect(await screen.findByText("다른 화면")).toBeInTheDocument();
  });

  it("isDirty가 true인 동안에만 beforeunload 리스너를 등록한다(탭 닫기/새로고침 경고) — 라우터 없이도 동작한다", () => {
    function Bare({ isDirty }) {
      useLeaveGuard(isDirty);
      return null;
    }
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { rerender } = render(<Bare isDirty={false} />);
    expect(addSpy).not.toHaveBeenCalledWith("beforeunload", expect.any(Function));

    rerender(<Bare isDirty={true} />);
    expect(addSpy).toHaveBeenCalledWith("beforeunload", expect.any(Function));

    rerender(<Bare isDirty={false} />);
    expect(removeSpy).toHaveBeenCalledWith("beforeunload", expect.any(Function));
  });
});

describe("useModalLeaveGuard — 모달 닫기 버튼이 변경사항이 있으면 바로 닫지 않고 확인 모달을 띄운다", () => {
  function Modal({ isDirty, onClose }) {
    const { requestClose, leaveGuardModal } = useModalLeaveGuard(isDirty, onClose);
    return (
      <div>
        {leaveGuardModal}
        <p>모달 내용</p>
        <button onClick={requestClose}>취소</button>
      </div>
    );
  }

  it("isDirty가 false면 취소를 누르면 바로 onClose가 호출된다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Modal isDirty={false} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "취소" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("저장하지 않은 변경사항이 있습니다")).not.toBeInTheDocument();
  });

  it("isDirty가 true면 취소를 눌러도 onClose가 바로 호출되지 않고 확인 모달이 뜬다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Modal isDirty={true} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "취소" }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText("저장하지 않은 변경사항이 있습니다")).toBeInTheDocument();
  });

  it("확인 모달에서 '계속 편집하기'를 누르면 모달이 닫히지 않고 그대로 남는다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Modal isDirty={true} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "취소" }));
    await user.click(screen.getByRole("button", { name: "계속 편집하기" }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText("모달 내용")).toBeInTheDocument();
    expect(screen.queryByText("저장하지 않은 변경사항이 있습니다")).not.toBeInTheDocument();
  });

  it("확인 모달에서 '저장 안 하고 나가기'를 누르면 onClose가 호출된다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Modal isDirty={true} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "취소" }));
    await user.click(screen.getByRole("button", { name: "저장 안 하고 나가기" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
