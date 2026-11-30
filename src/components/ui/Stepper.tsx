/** "Step 2 of 4" with a bar, for flows done one question per screen. */
export function Stepper({ current, total }: { current: number; total: number }) {
  return (
    <div>
      <p className="label-mono text-ink-400">
        Step {current} of {total}
      </p>
      <div
        role="progressbar"
        aria-label={`Step ${current} of ${total}`}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
        className="mt-2 flex gap-1"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "h-1 flex-1 rounded-full bg-pine-900" : "h-1 flex-1 rounded-full bg-sand-200"} />
        ))}
      </div>
    </div>
  );
}
