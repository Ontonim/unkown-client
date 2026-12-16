import { notificationHref, notificationIcon } from "@/lib/notifications/notifications";
import type { AppNotification } from "@/types/notifications";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * One notification, the same in the bell's panel and on the Notifications
 * screen: a bare navy icon for its type, the title (bold when unread), the
 * body and when. Unread rows sit on a faint green tint with a green dot; a row
 * that opens a screen ends in a chevron.
 */
export function NotificationRow({ n, when, onOpen, clampBody = false }: { n: AppNotification; when: string; onOpen: () => void; clampBody?: boolean }) {
  const unread = n.readAt === null;
  const opens = notificationHref(n) !== null;
  const inner = (
    <>
      <Icon name={notificationIcon[n.type]} className="mt-0.5 size-5 shrink-0 text-navy-700" strokeWidth={1.8} />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[15px] leading-snug", unread ? "font-semibold text-ink-900" : "text-ink-700")}>
          {unread && <span className="sr-only">Unread: </span>}
          {n.title}
        </span>
        {n.body && <span className={cn("mt-0.5 block text-sm text-ink-500", clampBody && "line-clamp-2")}>{n.body}</span>}
        <span className="tabular mt-1 block text-xs text-ink-500" suppressHydrationWarning>
          {when}
        </span>
      </span>
      {(unread || opens) && (
        <span className="flex shrink-0 items-center gap-2 self-center">
          {unread && <span aria-hidden="true" className="size-2 rounded-full bg-green-500" />}
          {opens && <Icon name="chevronRight" className="size-4 text-ink-500" />}
        </span>
      )}
    </>
  );
  const box = cn("flex w-full items-start gap-3 px-4 py-3.5 text-left", unread && "bg-green-100");
  return (
    <li>
      {opens || unread ? (
        <button type="button" onClick={onOpen} className={cn(box, "min-h-16 transition-colors hover:bg-navy-50/60")}>
          {inner}
        </button>
      ) : (
        <div className={box}>{inner}</div>
      )}
    </li>
  );
}
