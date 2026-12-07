import Form from "next/form";
import { Icon, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * Search from Home: a plain GET form to Explore (`/app/explore?q=…`), which
 * already does the search and keeps it in the URL. `next/form` makes the
 * submit a client-side navigation and still works before JavaScript loads.
 */
export function HomeSearch() {
  return (
    <Form action="/app/explore" role="search" className="flex gap-2">
      <label htmlFor="home-q" className="sr-only">
        Search products or companies
      </label>
      <div className="relative min-w-0 flex-1">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" />
        <input
          id="home-q"
          name="q"
          type="search"
          enterKeyHint="search"
          maxLength={100}
          autoComplete="off"
          placeholder="Search products or companies"
          className={cn(inputClass, "h-12 pl-11")}
        />
      </div>
      <button type="submit" className="hidden h-12 shrink-0 rounded-full bg-navy-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-700 sm:block">
        Search
      </button>
    </Form>
  );
}
