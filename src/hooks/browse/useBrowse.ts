"use client";

import {
  askQuestion,
  loadMoreProducts,
  loadMoreWatchlist,
  loadQuestions,
  loadUpdates,
  loadSales,
  loadUnitValue,
  openDocument,
  setWatched,
} from "@/actions/browse/browse";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** The browse screens' API calls after first load (docs/backend-docs/04-browse.md). */

export function useLoadMoreProducts() {
  const { run, pending } = useServerAction(loadMoreProducts);
  return { loadMore: run, pending };
}

export function useLoadMoreWatchlist() {
  const { run, pending } = useServerAction(loadMoreWatchlist);
  return { loadMore: run, pending };
}

export function useUnitValue() {
  const { run, pending } = useServerAction(loadUnitValue);
  return { load: run, pending };
}

export function useSales() {
  const { run, pending } = useServerAction(loadSales);
  return { load: run, pending };
}

export function useUpdates() {
  const { run, pending } = useServerAction(loadUpdates);
  return { load: run, pending };
}

export function useQuestions() {
  const { run, pending } = useServerAction(loadQuestions);
  return { load: run, pending };
}

export function useAskQuestion() {
  const { run, pending } = useServerAction(askQuestion);
  return { ask: run, pending };
}

export function useWatch() {
  const { run, pending } = useServerAction(setWatched);
  return { setWatched: run, pending };
}

export function useOpenDocument() {
  const { run, pending } = useServerAction(openDocument);
  return { open: run, pending };
}
