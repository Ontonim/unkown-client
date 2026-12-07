/** @jest-environment jsdom */
import type { ClipboardEvent, KeyboardEvent } from "react";
import { useDateOfBirth } from "@/hooks/kyc/useDateOfBirth";
import type { DateParts } from "@/lib/kyc/dob";
import { act, renderHook } from "@/test/render-hook";

beforeAll(() => {
  jest.useFakeTimers({ now: Date.UTC(2026, 11, 7, 12), doNotFake: ["queueMicrotask", "nextTick"] });
  window.matchMedia = jest.fn(() => ({ matches: false }) as MediaQueryList);
  Element.prototype.scrollIntoView = jest.fn();
});
afterAll(() => jest.useRealTimers());

const empty: DateParts = { day: "", month: "", year: "" };

function setup(initial: DateParts = empty) {
  let value = initial;
  const onChange = jest.fn((next: DateParts) => {
    value = next;
  });
  const view = renderHook(() => useDateOfBirth(value, onChange));
  const rerender = () => view.rerender();
  return { ...view, onChange, rerender, value: () => value };
}

const keyOn = (k: string, boxValue: string) => {
  const e = { key: k, preventDefault: jest.fn(), currentTarget: { value: boxValue, selectionStart: 0, selectionEnd: 0 } };
  return e as unknown as KeyboardEvent<HTMLInputElement> & typeof e;
};

describe("useDateOfBirth: the boxes", () => {
  it("pads a day that can only be one digit", () => {
    const { result, value } = setup();
    act(() => result.current.onBoxChange("day", "7"));
    expect(value()).toEqual({ day: "07", month: "", year: "" });
  });

  it("closes a box on '/' and pads it", () => {
    const { result, value } = setup({ day: "", month: "1", year: "" });
    const slash = keyOn("/", "1");
    act(() => result.current.onBoxKeyDown("month", slash));
    expect(slash.preventDefault).toHaveBeenCalled();
    expect(value().month).toBe("01");
  });

  it("fills all three boxes from a pasted date", () => {
    const { result, value } = setup();
    const paste = { clipboardData: { getData: () => "21/04/1990" }, preventDefault: jest.fn() };
    act(() => result.current.onBoxPaste(paste as unknown as ClipboardEvent<HTMLInputElement>));
    expect(paste.preventDefault).toHaveBeenCalled();
    expect(value()).toEqual({ day: "21", month: "04", year: "1990" });
  });

  it("leaves a paste it can't read to the browser", () => {
    const { result, onChange } = setup();
    const paste = { clipboardData: { getData: () => "hello" }, preventDefault: jest.fn() };
    act(() => result.current.onBoxPaste(paste as unknown as ClipboardEvent<HTMLInputElement>));
    expect(paste.preventDefault).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("reads the date back once it is whole", () => {
    const { result } = setup({ day: "21", month: "04", year: "1990" });
    expect(result.current.reading).toEqual({ kind: "ok", text: "21 April 1990", age: 36 });
  });
});

describe("useDateOfBirth: the calendar", () => {
  it("asks for the year first, then the month, then the day, filling the boxes as it goes", () => {
    const { result, rerender, value } = setup();
    act(() => result.current.openCalendar());
    expect(result.current.calendarOpen).toBe(true);
    expect(result.current.calendar.view).toEqual({ step: "year" });
    expect(result.current.calendar.years[0]).toBe(2008);

    act(() => result.current.calendar.pickYear(1990));
    rerender();
    expect(value().year).toBe("1990");
    expect(result.current.calendar.view).toEqual({ step: "month", year: 1990 });

    act(() => result.current.calendar.pickMonth(1990, 4));
    rerender();
    expect(result.current.calendar.view).toEqual({ step: "day", year: 1990, month: 4 });

    act(() => result.current.calendar.pickDay(1990, 4, 21));
    expect(value()).toEqual({ day: "21", month: "04", year: "1990" });
    expect(result.current.calendarOpen).toBe(false);
  });

  it("opens on the month of a date already typed", () => {
    const { result } = setup({ day: "21", month: "04", year: "1990" });
    act(() => result.current.openCalendar());
    expect(result.current.calendar.view).toEqual({ step: "day", year: 1990, month: 4 });
  });

  it("opens on the months when only the year is there", () => {
    const { result } = setup({ day: "", month: "", year: "1990" });
    act(() => result.current.openCalendar());
    expect(result.current.calendar.view).toEqual({ step: "month", year: 1990 });
  });

  it("moves between months across a year, but not past the latest allowed", () => {
    const { result } = setup({ day: "15", month: "01", year: "1990" });
    act(() => result.current.openCalendar());
    act(() => result.current.calendar.moveMonth(-1));
    expect(result.current.calendar.view).toEqual({ step: "day", year: 1989, month: 12 });

    const late = setup({ day: "01", month: "12", year: "2008" });
    act(() => late.result.current.openCalendar());
    expect(late.result.current.calendar.canGoOn).toBe(false);
    expect(late.result.current.calendar.canGoBack).toBe(true);
    expect(late.result.current.calendar.isTooRecent(2008, 12, 8)).toBe(true);
  });
});
