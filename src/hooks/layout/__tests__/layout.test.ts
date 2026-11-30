/** @jest-environment jsdom */
import { useRevealOnScroll } from "@/hooks/layout/useRevealOnScroll";
import { useSiteHeader } from "@/hooks/layout/useSiteHeader";
import { act, renderHook } from "@/test/render-hook";

describe("useRevealOnScroll", () => {
  let io: { callback: IntersectionObserverCallback; observe: jest.Mock; unobserve: jest.Mock; disconnect: jest.Mock };

  beforeEach(() => {
    jest.useFakeTimers();
    document.body.innerHTML = "";
    document.documentElement.classList.add("motion");
    window.IntersectionObserver = jest.fn((callback: IntersectionObserverCallback) => {
      io = { callback, observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn() };
      return io;
    }) as never;
  });
  afterEach(() => {
    jest.useRealTimers();
    document.documentElement.classList.remove("motion");
  });

  const reveal = (hydrated: boolean) => {
    const el = document.createElement("div");
    el.className = "reveal";
    if (hydrated) (el as unknown as Record<string, unknown>)["__reactFiber$test"] = {};
    document.body.appendChild(el);
    return el;
  };
  const seen = (...els: Element[]) =>
    act(() => io.callback(els.map((target) => ({ isIntersecting: true, target }) as unknown as IntersectionObserverEntry), {} as IntersectionObserver));

  it("shows elements as they scroll in, staggered, once React owns them", () => {
    const a = reveal(true);
    const b = reveal(true);
    const hidden = reveal(true);
    const { unmount } = renderHook(() => useRevealOnScroll());
    expect(io.observe).toHaveBeenCalledTimes(3);

    act(() => io.callback([{ isIntersecting: false, target: hidden } as unknown as IntersectionObserverEntry], {} as IntersectionObserver));
    seen(a, b);
    expect(a.classList.contains("is-in")).toBe(true);
    expect(b.style.getPropertyValue("--stagger")).toBe("90ms");
    expect(hidden.classList.contains("is-in")).toBe(false);

    unmount();
    expect(io.disconnect).toHaveBeenCalled();
  });

  it("waits for hydration, with a 3-second safety net", () => {
    const late = reveal(false);
    renderHook(() => useRevealOnScroll());
    seen(late);
    expect(late.classList.contains("is-in")).toBe(false);
    act(() => jest.advanceTimersByTime(3200));
    expect(late.classList.contains("is-in")).toBe(true);
  });

  it("picks up elements added later", async () => {
    renderHook(() => useRevealOnScroll());
    reveal(true);
    // The hook sets no React state here: the MutationObserver fires, then the next frame scans.
    await Promise.resolve();
    jest.advanceTimersByTime(50);
    expect(io.observe).toHaveBeenCalledTimes(1);
  });

  it("does nothing without the motion class", () => {
    document.documentElement.classList.remove("motion");
    renderHook(() => useRevealOnScroll());
    expect(window.IntersectionObserver).not.toHaveBeenCalled();
  });
});

describe("useSiteHeader", () => {
  let mediaChange: (() => void) | null;
  let desktop: boolean;

  beforeEach(() => {
    mediaChange = null;
    desktop = false;
    window.matchMedia = jest.fn(() => ({
      get matches() {
        return desktop;
      },
      addEventListener: (_: string, fn: () => void) => {
        mediaChange = fn;
      },
      removeEventListener: jest.fn(),
    })) as never;
  });

  it("marks the header once the page scrolls", () => {
    const { result, unmount } = renderHook(() => useSiteHeader("/"));
    expect(result.current.scrolled).toBe(false);
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 40, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(result.current.scrolled).toBe(true);
    unmount();
  });

  it("locks scroll while the menu is open, closes on Esc and gives focus back", () => {
    const { result } = renderHook(() => useSiteHeader("/"));
    const menu = document.createElement("button");
    const close = document.createElement("button");
    document.body.append(menu, close);
    result.current.menuButton.current = menu;
    result.current.closeButton.current = close;

    act(() => result.current.openMenu());
    expect(result.current.open).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(close);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    });
    expect(result.current.open).toBe(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(result.current.open).toBe(false);
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(menu);
  });

  it("closes after navigating and when the window grows to desktop width", () => {
    let path = "/";
    const { result, rerender } = renderHook(() => useSiteHeader(path));
    act(() => result.current.openMenu());
    path = "/faq";
    rerender();
    expect(result.current.open).toBe(false);

    act(() => result.current.openMenu());
    act(() => mediaChange!());
    expect(result.current.open).toBe(true);
    desktop = true;
    act(() => mediaChange!());
    expect(result.current.open).toBe(false);
    act(() => result.current.closeMenu());
  });
});
