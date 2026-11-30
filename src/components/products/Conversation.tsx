"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAskQuestion, useQuestions, useUpdates } from "@/hooks/browse/useBrowse";
import { formatShortDate } from "@/lib/utils/format";
import type { Page, ProductUpdate, Question } from "@/types/browse";
import type { ActionResult } from "@/types/shared";
import { ErrorState, FormError, Skeleton, errorProps, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * Lists that load when their tab opens, with "Show more" for the next page.
 * The first page is the same call as "Show more", with no cursor.
 */
function usePagedList<T>(load: (slug: string, cursor: string | null) => Promise<ActionResult<Page<T>>>, slug: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function fetchPage(from: string | null) {
    setBusy(true);
    const res = await load(slug, from);
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    setError(null);
    setItems((prev) => (from ? [...(prev ?? []), ...res.data.data] : res.data.data));
    setCursor(res.data.nextCursor);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchPage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  return { items, setItems, cursor, error, busy, more: () => fetchPage(cursor), retry: () => fetchPage(null) };
}

function ListState({ error, retry }: { error: string; retry: () => void }) {
  return (
    <ErrorState
      title="This didn't load"
      message={error}
      className="py-6"
      action={
        <button type="button" onClick={retry} className="h-11 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900">
          Try again
        </button>
      }
    />
  );
}

function MoreButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className="mt-4 h-11 w-full rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70">
      {busy ? "Loading…" : "Show more"}
    </button>
  );
}

/** The Updates tab: the company's posts, newest first (endpoint 29, docs/backend-docs/04-browse.md). */
export function UpdatesPanel({ slug }: { slug: string }) {
  const { load } = useUpdates();
  const list = usePagedList<ProductUpdate>(load, slug);

  if (list.error && !list.items) return <ListState error={list.error} retry={list.retry} />;
  if (!list.items) return <Skeleton className="h-32 w-full" />;
  if (list.items.length === 0) return <p className="py-8 text-center text-sm text-ink-500">The company hasn&apos;t posted any updates yet.</p>;

  return (
    <div>
      <ol className="divide-y divide-sand-200">
        {list.items.map((u) => (
          <li key={u.id} className="py-4">
            <p className="label-mono text-ink-400">{formatShortDate(u.postedAt)}</p>
            <h3 className="mt-1 text-[15px] font-semibold text-ink-900">{u.title}</h3>
            <p className="mt-1 text-sm whitespace-pre-line text-ink-700">{u.body}</p>
          </li>
        ))}
      </ol>
      {list.cursor && <MoreButton busy={list.busy} onClick={list.more} />}
    </div>
  );
}

/** The Q and A tab: questions investors asked and the company's answers, plus a box to ask (endpoints 30, 30a). */
export function QuestionsPanel({ slug, canAsk }: { slug: string; canAsk: boolean }) {
  const { load } = useQuestions();
  const { ask, pending } = useAskQuestion();
  const list = usePagedList<Question>(load, slug);
  const [body, setBody] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldError(undefined);
    setFormError(null);
    setSent(false);
    if (body.trim().length < 10) return setFieldError("Write at least 10 characters.");
    const res = await ask(slug, body);
    if (!res.ok) {
      setFieldError(res.error.fields?.body);
      return setFormError(res.error.fields ? null : res.error.message);
    }
    setBody("");
    setSent(true);
    list.setItems((prev) => [res.data, ...(prev ?? [])]);
  }

  return (
    <div className="space-y-6">
      {canAsk ? (
        <form onSubmit={onSubmit} noValidate className="space-y-3">
          {formError && <FormError>{formError}</FormError>}
          <label htmlFor="qa-body" className="text-[13px] font-medium text-ink-900">
            Ask the company a question
          </label>
          <textarea
            id="qa-body"
            rows={3}
            maxLength={1000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={cn(inputClass, "h-auto min-h-24 py-3")}
            {...errorProps("qa-body", fieldError)}
          />
          {fieldError && (
            <p id="qa-body-error" className="text-[13px] font-medium text-danger-700">
              {fieldError}
            </p>
          )}
          {sent && <p className="text-[13px] text-success-700">Sent. Other investors will see the answer here too.</p>}
          {/* Secondary: the page's one main button is Invest. */}
          <button
            type="submit"
            disabled={pending}
            className="h-11 w-full rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
          >
            {pending ? "Sending…" : "Send question"}
          </button>
        </form>
      ) : (
        <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">Finish your identity check to ask the company a question.</p>
      )}

      {list.error && !list.items ? (
        <ListState error={list.error} retry={list.retry} />
      ) : !list.items ? (
        <Skeleton className="h-32 w-full" />
      ) : list.items.length === 0 ? (
        <p className="py-4 text-center text-sm text-ink-500">No questions yet. Be the first to ask.</p>
      ) : (
        <div>
          <ol className="divide-y divide-sand-200">
            {list.items.map((q) => (
              <li key={q.id} className="py-4">
                <p className="text-sm font-medium text-ink-900">{q.body}</p>
                <p className="mt-1 text-xs text-ink-500">
                  {q.askedBy} · {formatShortDate(q.askedAt)}
                </p>
                {q.answer ? (
                  <div className="mt-3 rounded-xl bg-pine-50 px-4 py-3">
                    <p className="label-mono text-pine-700">Company answer</p>
                    <p className="mt-1 text-sm whitespace-pre-line text-ink-700">{q.answer.body}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-ink-500">Waiting for the company to answer.</p>
                )}
              </li>
            ))}
          </ol>
          {list.cursor && <MoreButton busy={list.busy} onClick={list.more} />}
        </div>
      )}
    </div>
  );
}
