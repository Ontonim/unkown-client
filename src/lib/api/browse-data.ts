import { cache } from "react";
import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import type { Decoder } from "@/lib/api/decode";
import { errors } from "@/lib/api/errors";
import {
  companyDetail,
  homeFeed,
  productDetail,
  productList,
  productPage,
  questionPage,
  salesSeries,
  unitValueSeries,
  updatePage,
} from "@/lib/api/schemas/browse";
import { toSearch } from "@/lib/browse/query";
import type {
  CompanyDetail,
  HomeFeed,
  Page,
  ProductDetail,
  ProductList,
  ProductQuery,
  ProductSummary,
  ProductUpdate,
  Question,
  SalesRange,
  SalesSeries,
  UnitValueRange,
  UnitValueSeries,
} from "@/types/browse";

/**
 * Step 3 reads (docs/backend-docs/04-browse.md). Server-only: server components call
 * these, and the browse server actions reuse them. Every answer is checked
 * against its decoder; there is no sample data.
 */

export async function read<T>(endpoint: string, decode: Decoder<T>): Promise<ApiResult<T>> {
  if (!isApiConfigured()) return { ok: false, status: 503, error: errors.notConfigured(), durationMs: 0 };
  return checked(await universalApi({ endpoint }), decode, `GET ${endpoint}`);
}

const enc = encodeURIComponent;

/** 24. GET /products */
export const getProducts = cache(
  (query: ProductQuery): Promise<ApiResult<ProductList>> =>
    read(`/products${toSearch(query, { includeCursor: true })}`, productList),
);

/** 25. GET /products/{slug} */
export const getProduct = cache(
  (slug: string): Promise<ApiResult<ProductDetail>> => read(`/products/${enc(slug)}`, productDetail),
);

/** 26. GET /products/{slug}/unit-value */
export const getUnitValue = cache(
  (slug: string, range: UnitValueRange): Promise<ApiResult<UnitValueSeries>> =>
    read(`/products/${enc(slug)}/unit-value?range=${range}`, unitValueSeries),
);

/** 27. GET /products/{slug}/sales */
export const getSales = cache(
  (slug: string, range: SalesRange): Promise<ApiResult<SalesSeries>> =>
    read(`/products/${enc(slug)}/sales?range=${range}`, salesSeries),
);

const cursorPart = (cursor?: string) => (cursor ? `?cursor=${enc(cursor)}` : "");

/** 29. GET /products/{slug}/updates */
export const getUpdates = cache(
  (slug: string, cursor?: string): Promise<ApiResult<Page<ProductUpdate>>> =>
    read(`/products/${enc(slug)}/updates${cursorPart(cursor)}`, updatePage),
);

/** 30. GET /products/{slug}/questions */
export const getQuestions = cache(
  (slug: string, cursor?: string): Promise<ApiResult<Page<Question>>> =>
    read(`/products/${enc(slug)}/questions${cursorPart(cursor)}`, questionPage),
);

/** 31. GET /companies/{slug} */
export const getCompany = cache(
  (slug: string): Promise<ApiResult<CompanyDetail>> => read(`/companies/${enc(slug)}`, companyDetail),
);

/** 32a. GET /watchlist */
export const getWatchlist = cache(
  (cursor?: string): Promise<ApiResult<Page<ProductSummary>>> => read(`/watchlist${cursorPart(cursor)}`, productPage),
);

/** 33. GET /home */
export const getHome = cache((): Promise<ApiResult<HomeFeed>> => read("/home", homeFeed));
