import { SiteChrome } from "@/components/layout/SiteChrome";

/** Public pages and sign-in: the marketing header and footer. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <SiteChrome>{children}</SiteChrome>;
}
