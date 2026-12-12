import { describe, it, expect } from "vite-plus/test";
import { renderHook, act } from "@testing-library/react";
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
});
