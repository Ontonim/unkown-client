"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { getLiveSnapshot } from "@/actions/public/live";
import { deals } from "@/data/deals";
import type { LiveEvent, LiveSnapshot } from "@/types/live";

/**
 * Live platform activity for the home hero.
 *
 * Polls the getLiveSnapshot server action (API: GET /live) every 10 seconds.
 * When no backend is configured (API_BASE_URL unset) the action returns null
 * and a simulation runs instead, labelled "Sample data" in the UI. Never ship
 * the simulation unlabelled: invented activity on an investment platform is
 * misleading.
 */

const POINTS = 36;
const BAR_MS = 5_000;
const TICK_MS = 800;
const POLL_MS = 10_000;

/** Small deterministic PRNG so the server and client render the same first frame. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const roundTo = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);

/** First frame (server and client alike): no figures until the feed answers. */
function loadingSnapshot(): LiveSnapshot {
  return {
    loading: true,
    sample: false,
    updatedAt: null,
    committedToday: 0,
    investorsToday: 0,
    series: Array.from({ length: POINTS }, () => 0),
    events: [],
  };
}

/** Starting point for the simulation used when no backend is configured. */
function sampleSnapshot(): LiveSnapshot {
  const rand = mulberry32(7);
  const series = Array.from({ length: POINTS }, (_, i) => {
    const wave = 1 + 0.45 * Math.sin(i / 4);
    return roundTo((900 + rand() * 2600) * wave, 50);
  });
  return {
    sample: true,
    updatedAt: null,
    committedToday: 184_350,
    investorsToday: 37,
    series,
    events: [
      { id: "e3", text: "An investor in Dhaka committed $500 to Northwind Agritech", at: 0 },
      { id: "e2", text: "Tidewater Logistics passed 95% of its target", at: 0 },
      { id: "e1", text: "An investor in Sylhet committed $1,000 to Helix Diagnostics", at: 0 },
    ],
  };
}

const cities = ["Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Gazipur", "London", "Dubai"];

export function useLiveFeed() {
  const [snap, setSnap] = useState<LiveSnapshot>(loadingSnapshot);

  useEffect(() => {
    let alive = true;
    let stop: (() => void) | undefined;

    // Real feed: poll the server action and trust its figures as-is.
    // A failed poll keeps the last good snapshot; the "Updated …" label shows its age.
    const startPolling = () => {
      const id = window.setInterval(async () => {
        const res = await getLiveSnapshot();
        if (alive && res.ok && res.data) setSnap(res.data);
      }, POLL_MS);
      return () => clearInterval(id);
    };

    void (async () => {
      const res = await getLiveSnapshot();
      if (!alive) return;
      if (res.ok && res.data === null) {
        setSnap(sampleSnapshot());
        stop = simulate(setSnap);
        return;
      }
      if (res.ok && res.data) setSnap(res.data);
      stop = startPolling();
    })();

    return () => {
      alive = false;
      stop?.();
    };
  }, []);

  return snap;
}

/**
 * Sample feed: the last bar fills in small steps, a new bar starts every
 * BAR_MS, and occasionally a commitment appears in the activity list.
 * Returns a cleanup function.
 */
function simulate(setSnap: Dispatch<SetStateAction<LiveSnapshot>>): () => void {
  {
    const rand = Math.random;
    let lastBar = Date.now();
    let n = 0;

    const id = window.setInterval(() => {
      // Decide everything here: React may call the updater twice in development,
      // so the updater below must be pure (no randomness, no timer bookkeeping).
      const now = Date.now();
      const newBar = now - lastBar >= BAR_MS;
      if (newBar) lastBar = now;

      const step = rand() < 0.45 ? roundTo(50 + rand() * 300, 50) : 0;

      let event: { amount: number; item: LiveEvent } | null = null;
      if (rand() < 0.04) {
        const deal = deals[Math.floor(rand() * deals.length)];
        const amount = roundTo(deal.minInvestment * (1 + rand() * 6), 50);
        const city = cities[Math.floor(rand() * cities.length)];
        event = {
          amount,
          item: {
            id: `s${now}-${n++}`,
            text: `An investor in ${city} committed $${amount.toLocaleString("en-US")} to ${deal.name}`,
            at: now,
          },
        };
      }

      setSnap((prev) => {
        const series = newBar ? [...prev.series.slice(1), 0] : [...prev.series];
        const added = step + (event?.amount ?? 0);
        series[series.length - 1] += added;

        return {
          ...prev,
          series,
          committedToday: prev.committedToday + added,
          investorsToday: prev.investorsToday + (event ? 1 : 0),
          events: event ? [event.item, ...prev.events].slice(0, 3) : prev.events,
          updatedAt: now,
        };
      });
    }, TICK_MS);

    return () => clearInterval(id);
  }
}
