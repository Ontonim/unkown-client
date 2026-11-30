import type { CSSProperties } from "react";

/**
 * Splits a string into words that rise out of a mask one after another.
 * `start` continues the stagger from a previous call, so a title and its
 * accent read as one sentence. Server-rendered: no JavaScript is shipped.
 */
export function RiseWords({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <span className="rise-mask">
            <span className="rise" style={{ "--i": start + i } as CSSProperties}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

export const wordCount = (text: string) => text.split(" ").length;
