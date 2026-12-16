import { ViewTransition } from "react";

/*
 * Every app screen sits in this template. Next gives it a new key whenever the
 * screen under /app changes, so React sees the old screen leave and the new one
 * enter and plays a view transition between them. Which animation plays comes
 * from the link that started the navigation (see globals.css):
 *   tab-forward / tab-back  a tab to the right / left in the tab bar
 *   tab-rise                a tab, from a screen that isn't one
 *   search                  a search from the top bar
 *   page                    any other link: the new screen pushes in from the
 *                           right; Back and the browser's back slide it in from
 *                           the left (data-nav="back", see useNavDirection)
 * A refresh or a change inside one screen doesn't remount it, so it doesn't move.
 */
const motion = {
  "tab-forward": "tab-forward",
  "tab-back": "tab-back",
  "tab-rise": "tab-rise",
  search: "search",
  default: "page",
};

export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={motion} exit={motion} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
