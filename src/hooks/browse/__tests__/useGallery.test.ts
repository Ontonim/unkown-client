/** @jest-environment jsdom */
import { useGallery } from "@/hooks/browse/useGallery";
import { act, renderHook } from "@/test/render-hook";

describe("useGallery", () => {
  it("starts on the cover and moves around, wrapping at the ends", () => {
    const { result } = renderHook(() => useGallery(3));
    expect(result.current.index).toBe(0);
    act(() => result.current.previous());
    expect(result.current.index).toBe(2);
    act(() => result.current.next());
    expect(result.current.index).toBe(0);
    act(() => result.current.show(9));
    expect(result.current.index).toBe(2);
    act(() => result.current.show(-1));
    expect(result.current.index).toBe(0);
  });

  it("stays at 0 with no images", () => {
    const { result } = renderHook(() => useGallery(0));
    act(() => result.current.next());
    expect(result.current.index).toBe(0);
  });
});
