"use client";

import { useDeviceList } from "@/hooks/account/useAccountScreens";
import { useNow } from "@/hooks/shared/useNow";
import { isActiveNow } from "@/lib/account/account";
import { formatStamp } from "@/lib/wallet/format";
import type { SignedInDevice } from "@/types/account";
import { FormError, Icon, Sheet } from "@/components/ui";

/**
 * Signed-in devices (endpoint 56): this one first, marked "This device", then
 * the others with where and when they were last used, each with Sign out.
 */
export function DeviceList({ initial }: { initial: SignedInDevice[] }) {
  const { devices, removing, pending, error, askRemove, keep, confirmRemove } = useDeviceList(initial);
  const now = useNow(60_000);

  if (devices.length === 0) return <p className="text-sm text-ink-500">No devices to show.</p>;

  return (
    <>
      <ul className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200">
        {devices.map((d) => (
          <li key={d.id} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <Icon name="phone" className="size-5 shrink-0 text-ink-500" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium text-ink-900">{d.name}</span>
              <span className="block text-xs text-ink-500">
                {d.current ? "This device" : now !== null && isActiveNow(d, now) ? "Active now" : `Last used ${formatStamp(d.lastActiveAt)}`}
                {d.location ? ` · ${d.location}` : ""}
              </span>
            </span>
            {!d.current && (
              <button
                type="button"
                onClick={() => askRemove(d)}
                className="inline-flex h-11 shrink-0 items-center rounded-full px-3 text-sm font-semibold text-danger-700 hover:bg-danger-50"
              >
                Sign out
                <span className="sr-only"> {d.name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>

      <Sheet
        open={removing !== null}
        onClose={keep}
        title="Sign out this device?"
        footer={
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void confirmRemove()}
              disabled={pending}
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-pine-900 px-6 text-[15px] font-semibold text-white hover:bg-pine-700 disabled:cursor-wait disabled:opacity-80"
            >
              {pending ? "Signing out…" : "Sign out device"}
            </button>
            <button
              type="button"
              onClick={keep}
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-ink-900/15 px-6 text-[15px] font-semibold text-ink-900 hover:border-ink-900/40"
            >
              Keep it signed in
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {error && <FormError>{error}</FormError>}
          <p className="text-[15px] text-ink-700">
            <span className="font-semibold text-ink-900">{removing?.name}</span> will need your password, and your code if two-step sign-in is on, to get back in.
          </p>
          <p className="text-sm text-ink-500">If you don&apos;t recognise it, change your password too.</p>
        </div>
      </Sheet>
    </>
  );
}
