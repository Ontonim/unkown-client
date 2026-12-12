import { Icon, type IconName } from "@/components/ui";

/** Short tips for a good photo, each with an icon, in one soft card above the camera. */
export function PhotoTips({ tips }: { tips: ReadonlyArray<readonly [IconName, string]> }) {
  return (
    <ul className="mt-3 grid gap-2 rounded-2xl bg-sand-50 p-3 sm:grid-cols-3">
      {tips.map(([icon, text]) => (
        <li key={text} className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 sm:flex-col sm:items-start sm:gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
            <Icon name={icon} className="size-3.5" strokeWidth={2} />
          </span>
          <span className="text-[13px] leading-snug text-ink-700">{text}</span>
        </li>
      ))}
    </ul>
  );
}
