"use client";

import { useDateOfBirth } from "@/hooks/kyc/useDateOfBirth";
import { MONTHS, monthGrid, type DatePart, type DateParts } from "@/lib/kyc/dob";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const BOXES: Array<{ part: DatePart; label: string; placeholder: string; autoComplete: string; width: string }> = [
  { part: "day", label: "Day", placeholder: "DD", autoComplete: "bday-day", width: "w-[2.6ch]" },
  { part: "month", label: "Month", placeholder: "MM", autoComplete: "bday-month", width: "w-[2.8ch]" },
  { part: "year", label: "Year", placeholder: "YYYY", autoComplete: "bday-year", width: "w-[4.9ch]" },
];

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const cellBase =
  "flex items-center justify-center rounded-xl text-[15px] tabular text-ink-900 transition-colors hover:bg-sand-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-900 disabled:cursor-not-allowed disabled:text-ink-300 disabled:hover:bg-transparent aria-pressed:bg-navy-900 aria-pressed:font-semibold aria-pressed:text-white aria-pressed:hover:bg-navy-700";

/**
 * Date of birth: one field holding three boxes (DD / MM / YYYY) that type in
 * one go, with a calendar beside them for anyone who'd rather tap. The
 * calendar asks for the year, then the month, then the day. Underneath, the
 * date is read back in words, so a slip shows before Save.
 */
export function DateOfBirthField({ value, onChange, error }: { value: DateParts; onChange: (next: DateParts) => void; error?: string }) {
  const {
    reading,
    boxRef,
    onBoxChange,
    onBoxKeyDown,
    onBoxPaste,
    focusFirstEmpty,
    root,
    calendarButton,
    panel,
    calendarOpen,
    openCalendar,
    closeCalendar,
    calendar: cal,
  } = useDateOfBirth(value, onChange);
  const describedBy = error ? "kyc-dob-error" : "kyc-dob-note";
  const warn = reading.kind === "invalid" || reading.kind === "too_young" || reading.kind === "too_old";

  return (
    <fieldset>
      <legend className="text-[13px] font-medium text-ink-900">Date of birth</legend>

      <div ref={root} className="relative mt-2">
        <div
          onClick={(e) => e.target === e.currentTarget && focusFirstEmpty()}
          className={cn(
            "flex h-12 w-full cursor-text items-center rounded-xl border bg-surface pr-1 pl-4 transition-[border-color,box-shadow] duration-200 hover:border-ink-900/30",
            "focus-within:border-navy-900 focus-within:shadow-[0_0_0_4px_rgb(16_163_127/0.35)]",
            error ? "border-danger-700" : "border-ink-900/15",
          )}
        >
          {BOXES.map(({ part, label, placeholder, autoComplete, width }, i) => (
            <span key={part} className="contents">
              {i > 0 && (
                <span aria-hidden="true" className="px-1.5 text-ink-300">
                  /
                </span>
              )}
              <input
                ref={boxRef(part)}
                id={`kyc-dob-${part}`}
                aria-label={label}
                inputMode="numeric"
                autoComplete={autoComplete}
                maxLength={part === "year" ? 4 : 2}
                placeholder={placeholder}
                enterKeyHint={part === "year" ? "done" : "next"}
                value={value[part]}
                onChange={(e) => onBoxChange(part, e.target.value)}
                onKeyDown={(e) => onBoxKeyDown(part, e)}
                onPaste={onBoxPaste}
                onFocus={(e) => e.target.select()}
                aria-describedby={describedBy}
                aria-invalid={error ? true : undefined}
                className={cn(width, "h-full bg-transparent text-center text-base text-ink-900 tabular placeholder:text-ink-400 focus:outline-none")}
              />
            </span>
          ))}
          <button
            ref={calendarButton}
            type="button"
            onClick={calendarOpen ? closeCalendar : openCalendar}
            aria-haspopup="dialog"
            aria-expanded={calendarOpen}
            aria-label="Choose the date on a calendar"
            className={cn(
              "ml-auto flex size-10 items-center justify-center rounded-lg text-ink-700 transition-colors hover:bg-sand-100 hover:text-ink-900",
              calendarOpen && "bg-sand-100 text-ink-900",
            )}
          >
            <Icon name="calendar" className="size-5" />
          </button>
        </div>

        {calendarOpen && (
          <>
            {/* A phone: the page dims behind a sheet; a tap on it closes the sheet. */}
            <div aria-hidden="true" onClick={closeCalendar} className="fixed inset-0 z-[60] bg-ink-900/40 animate-dim-in sm:hidden" />
            <div
              ref={panel}
              role="dialog"
              aria-label="Choose your date of birth"
              className={cn(
                "fixed inset-x-0 bottom-0 z-[61] rounded-t-3xl bg-white px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] animate-sheet-up",
                "sm:absolute sm:top-full sm:right-0 sm:bottom-auto sm:left-auto sm:z-50 sm:mt-2 sm:w-[21rem] sm:rounded-2xl sm:border sm:border-sand-200 sm:p-3 sm:shadow-lift sm:animate-drop-in",
              )}
            >
              <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-10 rounded-full bg-ink-900/15 sm:hidden" />
              <CalendarHeader cal={cal} />
              <div key={cal.view.step} className="mt-2 animate-drop-in">
                {cal.view.step === "year" && <YearStep cal={cal} chosen={Number(value.year)} />}
                {cal.view.step === "month" && <MonthStep cal={cal} year={cal.view.year} chosen={value.year === String(cal.view.year) ? Number(value.month) : 0} />}
                {cal.view.step === "day" && (
                  <DayStep
                    cal={cal}
                    year={cal.view.year}
                    month={cal.view.month}
                    chosen={value.year === String(cal.view.year) && Number(value.month) === cal.view.month ? Number(value.day) : 0}
                  />
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {error ? (
        <p id="kyc-dob-error" className="mt-2 text-[13px] font-medium text-danger-700">
          {error}
        </p>
      ) : (
        <p id="kyc-dob-note" role="status" className={cn("mt-2 flex items-center gap-1.5 text-[13px] sm:text-xs", warn ? "font-medium text-caution-700" : "text-ink-500")}>
          {reading.kind === "ok" ? (
            <>
              <Icon name="check" className="size-3.5 text-success-700" strokeWidth={2.6} />
              <span className="text-ink-700">
                {reading.text} · {reading.age} years old
              </span>
            </>
          ) : warn ? (
            reading.message
          ) : (
            "Type it, for example 21 04 1990, or pick it on the calendar."
          )}
        </p>
      )}
    </fieldset>
  );
}

type Calendar = ReturnType<typeof useDateOfBirth>["calendar"];

/** The step's title and the way back up: a day step shows "April 1990" and arrows to the months either side. */
function CalendarHeader({ cal }: { cal: Calendar }) {
  const { view } = cal;
  const arrow = "flex size-10 items-center justify-center rounded-lg text-ink-700 hover:bg-sand-100 disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <div className="flex min-h-10 items-center justify-between gap-2">
      {view.step === "year" ? (
        <p className="px-1 text-[15px] font-semibold text-ink-900">Which year were you born?</p>
      ) : (
        <button
          type="button"
          onClick={view.step === "day" ? () => cal.showMonths(view.year) : cal.showYears}
          className="inline-flex h-10 items-center gap-1 rounded-lg px-2 text-[15px] font-semibold text-ink-900 hover:bg-sand-100"
          aria-label={view.step === "day" ? `${MONTHS[view.month - 1]} ${view.year}. Choose another month` : `${view.year}. Choose another year`}
        >
          {view.step === "day" ? `${MONTHS[view.month - 1]} ${view.year}` : view.year}
          <Icon name="chevronDown" className="size-4 text-ink-500" />
        </button>
      )}
      {view.step === "day" ? (
        <div className="flex">
          <button type="button" onClick={() => cal.moveMonth(-1)} disabled={!cal.canGoBack} aria-label="Previous month" className={arrow}>
            <Icon name="chevronRight" className="size-4 rotate-180" />
          </button>
          <button type="button" onClick={() => cal.moveMonth(1)} disabled={!cal.canGoOn} aria-label="Next month" className={arrow}>
            <Icon name="chevronRight" className="size-4" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => cal.close()} aria-label="Close the calendar" className={arrow}>
          <Icon name="x" className="size-5" />
        </button>
      )}
    </div>
  );
}

function YearStep({ cal, chosen }: { cal: Calendar; chosen: number }) {
  return (
    <div
      data-scroll
      role="group"
      aria-label="Year"
      onKeyDown={(e) => cal.onGridKeyDown(e, 4)}
      className="relative grid max-h-64 grid-cols-4 gap-1 overflow-y-auto overscroll-contain sm:max-h-60"
    >
      {cal.years.map((y) => (
        <button key={y} type="button" data-cell aria-pressed={y === chosen} onClick={() => cal.pickYear(y)} className={cn(cellBase, "h-11")}>
          {y}
        </button>
      ))}
    </div>
  );
}

function MonthStep({ cal, year, chosen }: { cal: Calendar; year: number; chosen: number }) {
  return (
    <div role="group" aria-label="Month" onKeyDown={(e) => cal.onGridKeyDown(e, 3)} className="grid grid-cols-3 gap-1">
      {MONTHS.map((name, i) => (
        <button
          key={name}
          type="button"
          data-cell
          aria-pressed={i + 1 === chosen}
          disabled={cal.isTooRecent(year, i + 1)}
          onClick={() => cal.pickMonth(year, i + 1)}
          className={cn(cellBase, "h-12")}
        >
          {name.slice(0, 3)}
        </button>
      ))}
    </div>
  );
}

function DayStep({ cal, year, month, chosen }: { cal: Calendar; year: number; month: number; chosen: number }) {
  return (
    <div>
      <div aria-hidden="true" className="grid grid-cols-7 pb-1 text-center text-[11px] font-medium tracking-wide text-ink-500 uppercase">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div role="group" aria-label={`Days in ${MONTHS[month - 1]} ${year}`} onKeyDown={(e) => cal.onGridKeyDown(e, 7)} className="grid grid-cols-7 gap-0.5">
        {monthGrid(year, month)
          .flat()
          .map((day, i) =>
            day ? (
              <button
                key={i}
                type="button"
                data-cell
                aria-pressed={day === chosen}
                aria-label={`${day} ${MONTHS[month - 1]} ${year}`}
                disabled={cal.isTooRecent(year, month, day)}
                onClick={() => cal.pickDay(year, month, day)}
                className={cn(cellBase, "h-11")}
              >
                {day}
              </button>
            ) : (
              <span key={i} />
            ),
          )}
      </div>
    </div>
  );
}
