import { describe, it, expect, vi } from "vite-plus/test";
import { renderHook, waitFor } from "@testing-library/react";
import { useFetch } from "./useFetch";

describe("useFetch", () => {
  it("늦게 응답한 이전 요청이 이미 반영된 최신 결과를 덮지 않는다", async () => {
    let resolveFirst;
    const fetchFn = vi
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce("second");

    const { result, rerender } = renderHook(({ query }) => useFetch(() => fetchFn(query), [query], null), {
      initialProps: { query: "a" },
    });

    rerender({ query: "b" });
    await waitFor(() => expect(result.current.data).toBe("second"));

    resolveFirst("first");
    await new Promise((r) => setTimeout(r, 0));

    expect(result.current.data).toBe("second");
  });

  it("정상 상황에서는 결과와 로딩 상태를 그대로 반영한다", async () => {
    const fetchFn = vi.fn().mockResolvedValue("ok");
    const { result } = renderHook(() => useFetch(fetchFn, [], null));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBe("ok");
    expect(result.current.error).toBeNull();
  });
});
