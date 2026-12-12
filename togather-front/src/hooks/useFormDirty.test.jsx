import { StrictMode } from "react";
import { describe, it, expect } from "vite-plus/test";
import { renderHook, render, act } from "@testing-library/react";
import { useFormDirty } from "./useFormDirty";

describe("useFormDirty", () => {
  it("마운트 직후(초기값)에는 dirty가 아니다", () => {
    const { result } = renderHook(() => useFormDirty(["초기값"]));
    expect(result.current.isDirty).toBe(false);
  });

  it("값이 바뀌면 dirty가 된다", () => {
    const { result, rerender } = renderHook(({ v }) => useFormDirty([v]), {
      initialProps: { v: "초기값" },
    });
    expect(result.current.isDirty).toBe(false);

    rerender({ v: "수정된 값" });
    expect(result.current.isDirty).toBe(true);
  });

  it("markLoaded() 이후의 값 변화(데이터 로드)는 dirty로 치지 않는다", () => {
    const { result, rerender } = renderHook(({ v }) => useFormDirty([v]), {
      initialProps: { v: "" },
    });

    act(() => result.current.markLoaded());
    rerender({ v: "서버에서 불러온 값" }); // 로드로 인한 변화

    expect(result.current.isDirty).toBe(false);

    rerender({ v: "사용자가 수정한 값" }); // 그 다음 진짜 사용자 입력
    expect(result.current.isDirty).toBe(true);
  });

  it("markSaved()를 부르면 dirty가 false로 돌아가고, 그 이후 변화는 다시 dirty로 잡힌다", () => {
    const { result, rerender } = renderHook(({ v }) => useFormDirty([v]), {
      initialProps: { v: "초기값" },
    });
    rerender({ v: "수정된 값" });
    expect(result.current.isDirty).toBe(true);

    act(() => result.current.markSaved());
    expect(result.current.isDirty).toBe(false);

    rerender({ v: "저장 후 또 수정" });
    expect(result.current.isDirty).toBe(true);
  });

  // 실제 앱은 main.jsx에서 <StrictMode>로 감싸져 있다 — React 18+ StrictMode는 마운트
  // effect를 (정리 함수 호출 후) 두 번 실행하는데, "다음 변화 한 번만 무시" 같은 1회성
  // 소비 플래그를 썼다면 첫 실행에서 플래그가 소비돼 두 번째 실행에서 변경이 전혀
  // 없었는데도 dirty가 돼버린다. renderHook()은 이 이중 실행을 재현하지 않아 render()로
  // 직접 마운트한다.
  it("StrictMode의 마운트 effect 이중 실행에도 변경이 없으면 dirty가 아니다", () => {
    const apiRef = { current: null };
    function Harness() {
      apiRef.current = useFormDirty(["초기값"]);
      return null;
    }
    render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    );
    expect(apiRef.current.isDirty).toBe(false);
  });

  it("StrictMode에서도 markLoaded() 이후 로드로 인한 값 변화는 dirty로 치지 않는다", () => {
    const apiRef = { current: null };
    function Harness({ v }) {
      apiRef.current = useFormDirty([v]);
      return null;
    }
    const { rerender } = render(
      <StrictMode>
        <Harness v="" />
      </StrictMode>,
    );

    void act(() => apiRef.current.markLoaded());
    rerender(
      <StrictMode>
        <Harness v="서버에서 불러온 값" />
      </StrictMode>,
    );
    expect(apiRef.current.isDirty).toBe(false);

    rerender(
      <StrictMode>
        <Harness v="사용자가 수정한 값" />
      </StrictMode>,
    );
    expect(apiRef.current.isDirty).toBe(true);
  });
});
