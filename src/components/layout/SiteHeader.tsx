"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { audienceOf } from "@/lib/navigation/audience";
import { brand, companyNav, nav } from "@/data/site";
import type { NavItem } from "@/types/shared";
import { Icon, Monogram, ButtonLink, Container } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** Section links (with #) are never "current"; the company overview is current only on /companies itself. */
const isActive = (pathname: string | null, href: string) => {
  if (pathname === null || href.includes("#")) return false;
  if (href === "/companies") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
};

const audiences = {
  investors: {
    home: "/",
    items: nav,
    cta: { label: "Open an account", href: "/register" },
  },
  companies: {
    home: "/companies",
    items: companyNav,
    cta: { label: "Apply to raise", href: "/companies/apply" },
  },
} satisfies Record<string, { home: string; items: NavItem[]; cta: { label: string; href: string } }>;

/** Reads the current path; rendered inside a Suspense boundary in the root layout. */
export function SiteHeaderWithPath() {
  return <SiteHeader pathname={usePathname()} />;
}

export function SiteHeader({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  const audience = audienceOf(pathname);
  const { home, items, cta } = audiences[audience];

  // Close the mobile menu after navigating. Adjusting state during render
  // (rather than in an effect) avoids a flash of the stale open menu.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the drawer is open: lock page scroll, close on Esc, move focus in, and give it back on close.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const trigger = menuButton.current;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      trigger?.focus();
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 border-b transition-[background-color,border-color] duration-500 ease-luxe",
          scrolled ? "border-ink-900/10 bg-white/95 backdrop-blur-xl" : "border-transparent bg-white",
        )}
      >
        <Container className="flex h-16 items-center justify-between gap-6">
          <div className="flex min-w-0 items-center gap-5">
            <Link href={home} className="flex shrink-0 items-center gap-2.5" aria-label={`${brand.name} home`}>
              <Monogram />
              <span className="text-lg font-bold tracking-[-0.03em] text-ink-900">{brand.name}</span>
            </Link>
            <AudienceSwitch audience={audience} className="hidden lg:flex" />
          </div>

          <nav aria-label="Primary" className="hidden xl:block">
            <ul className="flex items-center gap-1">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-9 items-center px-3 text-[13.5px] whitespace-nowrap transition-colors",
                        "after:absolute after:inset-x-3 after:bottom-1 after:h-px after:origin-left after:bg-pine-900 after:transition-transform after:duration-300",
                        active
                          ? "font-medium text-ink-900 after:scale-x-100"
                          : "text-ink-500 after:scale-x-0 hover:text-ink-900",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="hidden shrink-0 items-center gap-1 xl:flex">
            <Link href="/login" className="inline-flex h-9 items-center px-3 text-[13.5px] text-ink-700 hover:text-ink-900">
              Sign in
            </Link>
            <ButtonLink href={cta.href} size="sm">
              {cta.label}
            </ButtonLink>
          </div>

          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label="Open menu"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-ink-900/5 xl:hidden"
          >
            <Icon name="menu" className="size-6" strokeWidth={1.4} />
          </button>
        </Container>
      </header>

      {/* Mobile menu: a drawer that slides in from the right. Kept mounted so it can animate out. */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-[60] bg-pine-950/40 transition-opacity duration-300 xl:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        className={cn(
          "fixed inset-y-0 right-0 z-[61] flex w-[min(24rem,88vw)] flex-col bg-white shadow-lift transition-transform duration-400 ease-luxe xl:hidden",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-ink-900/10 px-5">
          <AudienceSwitch audience={audience} />
          <button
            ref={closeButton}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-ink-900/5"
          >
            <Icon name="x" className="size-6" strokeWidth={1.4} />
          </button>
        </div>

        <nav aria-label="Mobile" className="min-h-0 flex-1 overflow-y-auto px-5">
          <ul className="divide-y divide-ink-900/10">
            {items.map((item, i) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className="flex items-baseline gap-4 py-4"
                  >
                    <span className="label-mono w-6 shrink-0 text-ink-400 tabular">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block text-lg tracking-[-0.02em]",
                          active ? "font-semibold text-ink-900" : "text-ink-700",
                        )}
                      >
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-sm text-ink-500">{item.description}</span>
                    </span>
                    {active && <span className="size-1.5 shrink-0 self-center bg-pine-900" aria-hidden="true" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="grid shrink-0 gap-3 border-t border-ink-900/10 p-5">
          <ButtonLink href={cta.href} size="lg" onClick={() => setOpen(false)}>
            {cta.label}
          </ButtonLink>
          <ButtonLink href="/login" variant="secondary" size="lg" onClick={() => setOpen(false)}>
            Sign in
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

/** "For investors / For companies" switch: each side of the platform has its own home and navigation. */
function AudienceSwitch({ audience, className }: { audience: "investors" | "companies"; className?: string }) {
  const options = [
    { key: "investors", label: "Investors", href: "/" },
    { key: "companies", label: "Companies", href: "/companies" },
  ] as const;

  return (
    <nav aria-label="Choose your side" className={cn("flex rounded-full bg-sand-100 p-1", className)}>
      {options.map((o) => {
        const current = o.key === audience;
        return (
          <Link
            key={o.key}
            href={o.href}
            aria-current={current ? "true" : undefined}
            className={cn(
              "inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-300",
              current ? "bg-white text-ink-900 shadow-card ring-1 ring-ink-900/10" : "text-ink-500 hover:text-ink-900",
            )}
          >
            For {o.label.toLowerCase()}
          </Link>
        );
      })}
    </nav>
  );
}
