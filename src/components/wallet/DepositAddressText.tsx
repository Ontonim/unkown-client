"use client";

import { useCopy } from "@/hooks/ui/useUi";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const GROUP = 4;
const ENDS = 4;

/**
 * A deposit address people can check by eye: monospace (so 0/O and 1/l/I
 * differ), in groups of four that wrap between groups, with the first and
 * last four characters in bold, the ones to compare after pasting. The
 * groups are spaced with margins, not spaces, so selecting it copies the
 * address exactly.
 */
export function AddressText({ id, value, className }: { id: string; value: string; className?: string }) {
  // The first and last four are whole groups, the ones to compare; the middle is in fours.
  const head = value.slice(0, ENDS);
  const tail = value.length > ENDS * 2 ? value.slice(-ENDS) : "";
  const middle = value.slice(ENDS, value.length - tail.length);
  const groups: string[] = [];
  for (let i = 0; i < middle.length; i += GROUP) groups.push(middle.slice(i, i + GROUP));

  return (
    <p id={id} className={cn("font-mono text-lg leading-relaxed break-all text-ink-700 select-all", className)}>
      <b className="mr-[0.45em] inline-block font-bold text-ink-900">{head}</b>
      {groups.map((g, i) => (
        <span key={i} className="mr-[0.45em] inline-block">
          {g}
        </span>
      ))}
      {tail && <b className="inline-block font-bold text-ink-900">{tail}</b>}
    </p>
  );
}

/** "Check it starts TU7F and ends hCgc": what to compare after pasting, in case something swapped the clipboard. */
export function AddressCheckHint({ value }: { value: string }) {
  return (
    <p className="mt-2 text-[13px] text-ink-500 sm:text-xs">
      After you paste it, check it starts <b className="font-mono font-bold text-ink-900">{value.slice(0, ENDS)}</b> and ends{" "}
      <b className="font-mono font-bold text-ink-900">{value.slice(-ENDS)}</b>.
    </p>
  );
}

/**
 * Copy, and when the browser blocks the clipboard, select the text instead
 * and say how to copy it: the button keeps its own label.
 */
export function CopyAddressButton({ value, targetId, label }: { value: string; targetId: string; label: string }) {
  const { copied, failed, copy } = useCopy(value);

  async function onCopy() {
    const ok = await copy();
    if (ok) return;
    const target = document.getElementById(targetId);
    if (target) window.getSelection()?.selectAllChildren(target);
  }

  return (
    <div>
      <button
        type="button"
        onClick={onCopy}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-700 sm:w-auto"
      >
        <Icon name={copied ? "check" : "document"} className="size-4" />
        <span aria-live="polite">{copied ? "Copied" : label}</span>
      </button>
      {failed && !copied && (
        <p role="status" className="mt-2 text-[13px] text-ink-700 sm:text-xs">
          This browser blocked copying. The address is selected: press and hold it, or press Ctrl+C, to copy.
        </p>
      )}
    </div>
  );
}
