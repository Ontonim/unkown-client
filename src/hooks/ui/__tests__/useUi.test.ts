/** @jest-environment jsdom */
import type { KeyboardEvent } from "react";
import { useChoice, useCopy, useCountUp, useValueChange, useDialog, useDisclosure, useRefresh, useSelected, useTabs } from "@/hooks/ui/useUi";
import { act, renderHook } from "@/test/render-hook";

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

describe("small choices", () => {
  it("opens, closes and toggles", () => {
    const { result } = renderHook(() => useDisclosure());
    expect(result.current.open).toBe(false);
    act(() => result.current.show());
    expect(result.current.open).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.open).toBe(false);
    act(() => result.current.toggle());
    act(() => result.current.hide());
    expect(result.current.open).toBe(false);
  });

  it("keeps one choice", () => {
    const { result } = renderHook(() => useChoice<"a" | "b">("a"));
    act(() => result.current.choose("b"));
    expect(result.current.value).toBe("b");
  });

  it("keeps the selected item until cleared", () => {
    const { result } = renderHook(() => useSelected<{ id: string }>());
    expect(result.current.selected).toBeNull();
    act(() => result.current.select({ id: "x" }));
    expect(result.current.selected).toEqual({ id: "x" });
    act(() => result.current.clear());
    expect(result.current.selected).toBeNull();
  });
});

describe("useDialog", () => {
  it("opens and closes the dialog with the open flag", () => {
    const dialog = {
      open: false,
      showModal: jest.fn(function (this: { open: boolean }) {
        this.open = true;
      }),
      close: jest.fn(function (this: { open: boolean }) {
        this.open = false;
      }),
    };
    let open = false;
    const { rerender } = renderHook(() => {
      const ref = useDialog(open);
      ref.current = dialog as unknown as HTMLDialogElement;
      return ref;
    });
    expect(dialog.showModal).not.toHaveBeenCalled();
    open = true;
    rerender();
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    open = false;
    rerender();
    expect(dialog.close).toHaveBeenCalledTimes(1);
  });

  it("does nothing before the dialog is on the page", () => {
    const { result } = renderHook(() => useDialog(true));
    expect(result.current.current).toBeNull();
  });
});

describe("useCopy", () => {
  afterEach(() => jest.useRealTimers());

  it("copies and says so for two seconds", async () => {
    jest.useFakeTimers();
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const { result } = renderHook(() => useCopy("TXYZ"));
    await act(() => result.current.copy());
    expect(writeText).toHaveBeenCalledWith("TXYZ");
    expect(result.current).toMatchObject({ copied: true, failed: false });
    act(() => jest.advanceTimersByTime(2000));
    expect(result.current.copied).toBe(false);
  });

  it("says when the browser blocks the clipboard", async () => {
    Object.assign(navigator, { clipboard: { writeText: jest.fn().mockRejectedValue(new Error("blocked")) } });
    const { result } = renderHook(() => useCopy("TXYZ"));
    await act(() => result.current.copy());
    expect(result.current).toMatchObject({ copied: false, failed: true });
  });
});

describe("useRefresh", () => {
  it("refreshes the screen from the server", () => {
    const { result } = renderHook(() => useRefresh());
    act(() => result.current.refresh());
    expect(router.refresh).toHaveBeenCalled();
    expect(result.current.pending).toBe(false);
  });
});

describe("useCountUp", () => {
  let observed: { callback: IntersectionObserverCallback; disconnect: jest.Mock } | null;
  let frames: FrameRequestCallback[];

  beforeEach(() => {
    observed = null;
    frames = [];
    window.matchMedia = jest.fn(() => ({ matches: false })) as never;
    window.IntersectionObserver = jest.fn((callback: IntersectionObserverCallback) => {
      observed = { callback, disconnect: jest.fn() };
      return { observe: jest.fn(), disconnect: observed.disconnect };
    }) as never;
    window.requestAnimationFrame = (cb) => frames.push(cb);
    window.cancelAnimationFrame = jest.fn();
  });

  const mount = (value: number) =>
    renderHook(() => {
      const hook = useCountUp<HTMLSpanElement>(value, 1000);
      hook.ref.current = document.createElement("span");
      return hook;
    });

  it("starts at the value, rolls up from zero when seen, and ends on the value", () => {
    const { result, unmount } = mount(200);
    expect(result.current.display).toBe(200);

    const start = performance.now();
    act(() => observed!.callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(frames).toHaveLength(0);
    act(() => observed!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    act(() => frames.shift()!(start + 100));
    expect(result.current.display).toBeLessThan(200);
    act(() => frames.shift()!(start + 5000));
    expect(result.current.display).toBe(200);
    expect(frames).toHaveLength(0);
    unmount();
    expect(observed!.disconnect).toHaveBeenCalled();
  });

  it("stays still for people who prefer reduced motion", () => {
    window.matchMedia = jest.fn(() => ({ matches: true })) as never;
    mount(50);
    expect(observed).toBeNull();
  });
});

describe("useValueChange", () => {
  let frames: FrameRequestCallback[];

  beforeEach(() => {
    frames = [];
    window.matchMedia = jest.fn(() => ({ matches: false })) as never;
    window.requestAnimationFrame = (cb) => frames.push(cb);
    window.cancelAnimationFrame = jest.fn();
  });

  it("shows the real value at once, then rolls from the old value to a new one", () => {
    let v = 200;
    const { result, rerender } = renderHook(() => useValueChange(v, 1000));
    expect(result.current).toBe(200);
    expect(frames).toHaveLength(0);

    v = 300;
    rerender();
    const start = performance.now();
    act(() => frames.shift()!(start + 100));
    expect(result.current).toBeGreaterThan(200);
    expect(result.current).toBeLessThan(300);
    act(() => frames.shift()!(start + 5000));
    expect(result.current).toBe(300);
    expect(frames).toHaveLength(0);
  });

  it("jumps straight to a new value for people who prefer reduced motion", () => {
    window.matchMedia = jest.fn(() => ({ matches: true })) as never;
    let v = 5;
    const { result, rerender } = renderHook(() => useValueChange(v));
    v = 9;
    rerender();
    act(() => frames.shift()!(performance.now()));
    expect(result.current).toBe(9);
  });
});

describe("useTabs", () => {
  const key = (k: string) => ({ key: k, preventDefault: jest.fn() }) as unknown as KeyboardEvent<HTMLButtonElement>;

  it("starts on the given tab and moves with the arrow keys, focusing the new tab", () => {
    const { result } = renderHook(() => useTabs(["a", "b", "c"], "b"));
    const buttons = [0, 1, 2].map(() => ({ focus: jest.fn() }) as unknown as HTMLButtonElement);
    buttons.forEach((b, i) => result.current.tabRef(i)(b));
    expect(result.current.active).toBe("b");

    act(() => result.current.onKeyDown(key("ArrowRight"), 1));
    expect(result.current.active).toBe("c");
    expect(buttons[2].focus).toHaveBeenCalled();

    act(() => result.current.onKeyDown(key("ArrowRight"), 2));
    expect(result.current.active).toBe("a");
    act(() => result.current.onKeyDown(key("ArrowLeft"), 0));
    expect(result.current.active).toBe("c");

    const other = key("Enter");
    act(() => result.current.onKeyDown(other, 2));
    expect(other.preventDefault).not.toHaveBeenCalled();
    act(() => result.current.select("a"));
    expect(result.current.active).toBe("a");
  });

  it("starts on the first tab by default", () => {
    const { result } = renderHook(() => useTabs(["x", "y"]));
    expect(result.current.active).toBe("x");
  });
});
