"use server";

import { universalApi, type ApiResult } from "@/actions/universal-api";
import {
  getProduct,
  getQuestions,
  getSales,
  getUnitValue,
  getUpdates,
  getWatchlist,
  read,
} from "@/lib/api/browse-data";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import { documentLink, productPage, question } from "@/lib/api/schemas/browse";
import { isSlug, parseProductQuery, SALES_RANGES, toSearch, UNIT_VALUE_RANGES } from "@/lib/browse/query";
import { cleanSearch } from "@/lib/browse/recent-searches";
import { SUGGEST_LIMIT, SUGGEST_MIN_LENGTH } from "@/lib/browse/suggestions";
import type {
  DocumentLink,
  Page,
  ProductDetail,
  ProductQuery,
  ProductSummary,
  ProductUpdate,
  Question,
  SalesRange,
  SalesSeries,
  UnitValueRange,
  UnitValueSeries,
} from "@/types/browse";
import type { ActionResult } from "@/types/shared";

/**
 * What the browse screens fetch or change after they load: more of a list, a
 * chart range, a question, the watchlist. Each re-checks its input, because
 * server actions are public endpoints.
 */

const toAction = <T>(res: ApiResult<T>): ActionResult<T> =>
  res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error };

const bad = (field: string, message: string) => ({ ok: false as const, error: invalid({ [field]: message }) });
const isCursor = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 500;

/** The next page of Explore, with the same filters. */
export async function loadMoreProducts(query: ProductQuery, cursor: string): Promise<ActionResult<Page<ProductSummary>>> {
  if (!isCursor(cursor)) return bad("cursor", "Missing page.");
  const clean = parseProductQuery({ ...(query as Record<string, string>) });
  return toAction(await read(`/products${toSearch({ ...clean, cursor }, { includeCursor: true })}`, productPage));
}

/** A few products matching what is being typed in the top-bar search, for its suggestions. */
export async function searchSuggestions(term: unknown): Promise<ActionResult<ProductSummary[]>> {
  if (typeof term !== "string") return bad("q", "Type something to search.");
  const q = cleanSearch(term);
  if (q.length < SUGGEST_MIN_LENGTH) return bad("q", "Type at least two letters.");
  const res = await read(`/products?q=${encodeURIComponent(q)}&limit=${SUGGEST_LIMIT}`, productPage);
  return res.ok ? { ok: true, data: res.data.data } : { ok: false, error: res.error };
}

/** The next page of the watchlist (endpoint 32a). */
export async function loadMoreWatchlist(cursor: string): Promise<ActionResult<Page<ProductSummary>>> {
  if (!isCursor(cursor)) return bad("cursor", "Missing page.");
  return toAction(await getWatchlist(cursor));
}

/** The product again, for its live funding figures (the product page re-reads it every 15 seconds). */
export async function loadProduct(slug: string): Promise<ActionResult<ProductDetail>> {
  if (!isSlug(slug)) return bad("slug", "Unknown product.");
  return toAction(await getProduct(slug));
}

export async function loadUnitValue(slug: string, range: UnitValueRange): Promise<ActionResult<UnitValueSeries>> {
  if (!isSlug(slug) || !UNIT_VALUE_RANGES.includes(range)) return bad("range", "Choose a time range.");
  return toAction(await getUnitValue(slug, range));
}

export async function loadSales(slug: string, range: SalesRange): Promise<ActionResult<SalesSeries>> {
  if (!isSlug(slug) || !SALES_RANGES.includes(range)) return bad("range", "Choose a time range.");
  return toAction(await getSales(slug, range));
}

/** A page of updates; no cursor for the first page. */
export async function loadUpdates(slug: string, cursor: string | null): Promise<ActionResult<Page<ProductUpdate>>> {
  if (!isSlug(slug) || (cursor !== null && !isCursor(cursor))) return bad("cursor", "Missing page.");
  return toAction(await getUpdates(slug, cursor ?? undefined));
}

/** A page of questions; no cursor for the first page. */
export async function loadQuestions(slug: string, cursor: string | null): Promise<ActionResult<Page<Question>>> {
  if (!isSlug(slug) || (cursor !== null && !isCursor(cursor))) return bad("cursor", "Missing page.");
  return toAction(await getQuestions(slug, cursor ?? undefined));
}

const questionMessages: Record<string, string> = {
  kyc_required: "Finish your identity check to ask the company a question.",
};

/** 30a. POST /products/{slug}/questions */
export async function askQuestion(slug: string, body: string): Promise<ActionResult<Question>> {
  const text = typeof body === "string" ? body.trim() : "";
  if (!isSlug(slug)) return bad("body", "This product can't take questions.");
  if (text.length < 10) return bad("body", "Write at least 10 characters.");
  if (text.length > 1000) return bad("body", "Keep your question under 1,000 characters.");
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };

  const res = checked(
    await universalApi({ endpoint: `/products/${encodeURIComponent(slug)}/questions`, method: "POST", data: { body: text } }),
    question,
    "POST /products/{slug}/questions",
  );
  if (res.ok) return { ok: true, data: res.data };
  const message = questionMessages[res.error.code];
  return { ok: false, error: message ? { ...res.error, message } : res.error };
}

/** 32. PUT or DELETE /watchlist/{slug} */
export async function setWatched(slug: string, watched: boolean): Promise<ActionResult<{ watched: boolean }>> {
  if (!isSlug(slug) || typeof watched !== "boolean") return bad("slug", "This product can't be saved.");
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };
  const res = await universalApi({ endpoint: `/watchlist/${encodeURIComponent(slug)}`, method: watched ? "PUT" : "DELETE" });
  return res.ok ? { ok: true, data: { watched } } : { ok: false, error: res.error };
}

/** 25a. GET /products/{slug}/documents/{id}: a short-lived link to download. */
export async function openDocument(slug: string, id: string): Promise<ActionResult<DocumentLink>> {
  if (!isSlug(slug) || typeof id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return bad("id", "This document can't be opened.");
  return toAction(await read(`/products/${encodeURIComponent(slug)}/documents/${encodeURIComponent(id)}`, documentLink));
}
