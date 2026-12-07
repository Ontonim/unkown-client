/** @jest-environment jsdom */
import type { KeyboardEvent } from "react";
import { useCountryPicker } from "@/hooks/ui/usePicker";
import { countries } from "@/lib/utils/countries";
import { act, renderHook } from "@/test/render-hook";

beforeAll(() => {
  window.matchMedia = jest.fn(() => ({ matches: false }) as MediaQueryList);
  Element.prototype.scrollIntoView = jest.fn();
});

const key = (k: string) => {
  const e = { key: k, preventDefault: jest.fn(), nativeEvent: { stopPropagation: jest.fn() } };
  return e as unknown as KeyboardEvent<HTMLInputElement> & typeof e;
};

function setup(value = "") {
  const onChange = jest.fn();
  const view = renderHook(() => useCountryPicker(value, onChange));
  return { ...view, onChange };
}

describe("useCountryPicker", () => {
  it("opens with an empty search and the current country highlighted", () => {
    const { result } = setup("GB");
    act(() => result.current.openList());
    expect(result.current.open).toBe(true);
    expect(result.current.query).toBe("");
    expect(result.current.results[result.current.active].code).toBe("GB");
  });

  it("filters as you type, highlighting the best match", () => {
    const { result } = setup("GB");
    act(() => result.current.openList());
    act(() => result.current.setQuery("ban"));
    expect(result.current.active).toBe(0);
    expect(result.current.results[0].name).toBe("Bangladesh");
  });

  it("moves with the arrow keys, within the list, and chooses with Enter", () => {
    const { result, onChange } = setup();
    act(() => result.current.openList());
    act(() => result.current.onKeyDown(key("ArrowUp")));
    expect(result.current.active).toBe(0);
    act(() => result.current.onKeyDown(key("ArrowDown")));
    act(() => result.current.onKeyDown(key("ArrowDown")));
    expect(result.current.active).toBe(2);
    act(() => result.current.onKeyDown(key("End")));
    act(() => result.current.onKeyDown(key("PageDown")));
    act(() => result.current.onKeyDown(key("PageDown")));
    act(() => result.current.onKeyDown(key("PageDown")));
    act(() => result.current.onKeyDown(key("PageDown")));
    act(() => result.current.onKeyDown(key("PageDown")));
    act(() => result.current.onKeyDown(key("PageDown")));
    expect(result.current.active).toBe(countries.length - 1);

    const enter = key("Enter");
    act(() => result.current.onKeyDown(enter));
    expect(enter.preventDefault).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith(countries.at(-1)!.code);
    expect(result.current.open).toBe(false);
  });

  it("does nothing on Enter when nothing matches", () => {
    const { result, onChange } = setup();
    act(() => result.current.openList());
    act(() => result.current.setQuery("atlantis"));
    act(() => result.current.onKeyDown(key("Enter")));
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.open).toBe(true);
  });

  it("clears the search on the first Esc and keeps the list open", () => {
    const { result } = setup();
    act(() => result.current.openList());
    act(() => result.current.setQuery("uk"));
    const esc = key("Escape");
    act(() => result.current.onKeyDown(esc));
    expect(esc.nativeEvent.stopPropagation).toHaveBeenCalled();
    expect(result.current.query).toBe("");
    expect(result.current.open).toBe(true);
  });

  it("closes on Tab, letting focus move on", () => {
    const { result } = setup();
    act(() => result.current.openList());
    act(() => result.current.onKeyDown(key("Tab")));
    expect(result.current.open).toBe(false);
  });
});
