import type { ReactNode } from "react";

/**
 * The screen's main action. On phones it sits at the bottom of the screen, in
 * the thumb zone, above the home indicator; from lg it flows after the content.
 */
export function StickyActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:px-6 lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
      <div className="mx-auto flex max-w-xl flex-col gap-2 lg:mx-0">{children}</div>
    </div>
  );
}
