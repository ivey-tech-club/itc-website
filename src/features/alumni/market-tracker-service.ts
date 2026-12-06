import type { TrackedCompany } from "./market-data";

export interface LiveQuoteSnapshot {
  priceCad: number;
  dayChangePct: number;
  tickDirection: "up" | "down" | "flat";
  updatedAt: number;
}

export type QuoteMap = Readonly<Record<string, LiveQuoteSnapshot>>;

export interface MarketQuoteProvider {
  createInitialQuotes(companies: readonly TrackedCompany[]): QuoteMap;
  subscribe(
    companies: readonly TrackedCompany[],
    onTick: (updates: QuoteMap) => void,
    intervalMs?: number,
  ): () => void;
}

export function computeNextSimulatedTick(
  company: TrackedCompany,
  current: LiveQuoteSnapshot,
  randomValue = Math.random(),
): LiveQuoteSnapshot {
  if (company.kind !== "public") {
    return current;
  }

  const openPrice = company.currentPriceCad / (1 + company.dayChangePct / 100);
  const deltaRatio = (randomValue - 0.49) * 0.0038;
  const minBound = company.currentPriceCad * 0.992;
  const maxBound = company.currentPriceCad * 1.008;
  const rawNext = current.priceCad * (1 + deltaRatio);
  const nextPrice =
    Math.round(Math.min(maxBound, Math.max(minBound, rawNext)) * 100) / 100;

  const nextDayPct =
    Math.round((((nextPrice - openPrice) / openPrice) * 100) * 100) / 100;

  const tickDirection =
    nextPrice > current.priceCad
      ? "up"
      : nextPrice < current.priceCad
        ? "down"
        : "flat";

  return {
    priceCad: nextPrice,
    dayChangePct: nextDayPct,
    tickDirection,
    updatedAt: Date.now(),
  };
}

export function createSimulatedMarketProvider(): MarketQuoteProvider {
  return {
    createInitialQuotes(companies) {
      const now = Date.now();
      const map: Record<string, LiveQuoteSnapshot> = {};

      for (const company of companies) {
        map[company.id] = {
          priceCad: company.currentPriceCad,
          dayChangePct: company.dayChangePct,
          tickDirection: "flat",
          updatedAt: now,
        };
      }

      return map;
    },

    subscribe(companies, onTick, intervalMs = 2600) {
      const publicCompanies = companies.filter((company) => company.kind === "public");
      if (publicCompanies.length === 0) {
        return () => {};
      }

      let cursor = 0;
      const snapshot = new Map<string, LiveQuoteSnapshot>(
        companies.map((company) => [
          company.id,
          {
            priceCad: company.currentPriceCad,
            dayChangePct: company.dayChangePct,
            tickDirection: "flat",
            updatedAt: Date.now(),
          },
        ]),
      );

      const timer = window.setInterval(() => {
        const batchSize = Math.min(4, publicCompanies.length);
        const updates: Record<string, LiveQuoteSnapshot> = {};

        for (let offset = 0; offset < batchSize; offset += 1) {
          const company = publicCompanies[(cursor + offset) % publicCompanies.length];
          const current = snapshot.get(company.id);
          if (!current) continue;

          const next = computeNextSimulatedTick(company, current);
          snapshot.set(company.id, next);
          updates[company.id] = next;
        }

        cursor = (cursor + batchSize) % publicCompanies.length;
        onTick(updates);
      }, intervalMs);

      return () => window.clearInterval(timer);
    },
  };
}
