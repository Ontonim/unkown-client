/** @jest-environment jsdom */
import { usePullToRefresh } from "@/hooks/ui/usePullToRefresh";
import { act, renderHook } from "@/test/render-hook";

const router = { refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

function touch(type: string, y?: number, target: EventTarget = document.body) {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, "touches", { value: y === undefined ? [] : [{ clientY: y }] });
  act(() => {
    target.dispatchEvent(event);
  });
}

describe("usePullToRefresh", () => {
  beforeEach(() => {
    router.refresh.mockClear();
    (window as { ontouchstart?: unknown }).ontouchstart = null;
    window.scrollY = 0;
    document.documentElement.style.overscrollBehaviorY = "";
  });

  it("follows the finger and refreshes when let go past the threshold", () => {
    const { result, unmount } = renderHook(() => usePullToRefresh());
    expect(document.documentElement.style.overscrollBehaviorY).toBe("contain");

    touch("touchstart", 100);
    touch("touchmove", 160);
    expect(result.current).toMatchObject({ distance: 30, ready: false });

    touch("touchmove", 260);
    expect(result.current).toMatchObject({ distance: 80, ready: true });

    touch("touchend");
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(result.current.distance).toBe(0);

    unmount();
    expect(document.documentElement.style.overscrollBehaviorY).toBe("");
  });

  it("does nothing for a short pull, a cancelled touch, or when the page isn't at the top", () => {
    const { result } = renderHook(() => usePullToRefresh());

    touch("touchstart", 100);
    touch("touchmove", 150);
    touch("touchend");

    touch("touchstart", 100);
    touch("touchmove", 400);
    touch("touchcancel");
    expect(result.current.distance).toBe(0);

    window.scrollY = 120;
    touch("touchstart", 100);
    touch("touchmove", 400);
    touch("touchend");

    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("ignores pulls that start inside a sheet", () => {
    const dialog = document.createElement("dialog");
    document.body.appendChild(dialog);
    const { result } = renderHook(() => usePullToRefresh());

    touch("touchstart", 100, dialog);
    touch("touchmove", 400, dialog);
    touch("touchend", undefined, dialog);

    expect(result.current.distance).toBe(0);
    expect(router.refresh).not.toHaveBeenCalled();
    dialog.remove();
  });

  it("stays off on screens without touch", () => {
    delete (window as { ontouchstart?: unknown }).ontouchstart;
    const { result } = renderHook(() => usePullToRefresh());
    touch("touchstart", 100);
    touch("touchmove", 400);
    touch("touchend");
    expect(result.current.distance).toBe(0);
    expect(document.documentElement.style.overscrollBehaviorY).toBe("");
  });
});
