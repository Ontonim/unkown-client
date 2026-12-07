import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/AppShell";

export const metadata: Metadata = {
  title: { default: "Home", template: "%s · Unisonex" },
  // The signed-in app is private: keep it out of search results.
  robots: { index: false, follow: false },
};

/** The signed-in investor app. proxy.ts sends visitors without a session to /login first. */
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return <AppShell>{children}</AppShell>;
}
