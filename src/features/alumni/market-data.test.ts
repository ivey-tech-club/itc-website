import { afterEach, describe, expect, it, vi } from "vitest";

import { loadAlumni } from "./load-alumni";
import {
  buildMarketDataset,
  formatCadPrice,
  formatCompactCad,
  formatSignedCad,
  formatSignedPct,
  getPrivateGrowthPct,
  getPrivateSeriesForTimeframe,
} from "./market-data";
import {
  computeNextSimulatedTick,
  createSimulatedMarketProvider,
} from "./market-tracker-service";

describe("market-data", () => {
  it("builds a CAD-normalized company dataset sorted by market cap / valuation descending", async () => {
    const csvAlumni = await loadAlumni();
    const dataset = buildMarketDataset(csvAlumni);

    expect(dataset.companies.length).toBeGreaterThan(45);
    expect(dataset.excludedCount).toBe(13);

    expect(dataset.companies[0].name).toBe("NVIDIA");
    expect(dataset.companies[0].ticker).toBe("NVDA");
    expect(dataset.companies[0].nativeCurrency).toBe("USD");

    for (let index = 1; index < dataset.companies.length; index += 1) {
      expect(dataset.companies[index - 1].valuationCad).toBeGreaterThanOrEqual(
        dataset.companies[index].valuationCad,
      );
    }
  });

  it("uses TSX listings in native CAD for Canadian exchange companies and groups alumni across cohorts", async () => {
    const csvAlumni = await loadAlumni();
    const { companies } = buildMarketDataset(csvAlumni);

    const rbc = companies.find((company) => company.id === "rbc");
    expect(rbc).toBeDefined();
    expect(rbc?.exchange).toBe("TSX");
    expect(rbc?.ticker).toBe("RY.TO");
    expect(rbc?.nativeCurrency).toBe("CAD");
    expect(rbc?.alumni.map((alum) => alum.name)).toEqual(
      expect.arrayContaining([
        "Stephanie Li",
        "Jessica Wang",
        "Aaryan Joharapurkar",
        "Ana Balteanu",
        "Emily Lao",
      ]),
    );

    const shopify = companies.find((company) => company.id === "shopify");
    expect(shopify?.ticker).toBe("SHOP.TO");

    const burgerKing = companies.find((company) => company.id === "burger-king");
    expect(burgerKing?.ticker).toBe("QSR.TO");

    const microsoft = companies.find((company) => company.id === "microsoft");
    expect(microsoft?.alumni.length).toBe(8);

    const mckinsey = companies.find((company) => company.id === "mckinsey");
    expect(mckinsey?.kind).toBe("partnership");
    expect(mckinsey?.milestones.length).toBeGreaterThanOrEqual(3);

    const cohere = companies.find((company) => company.id === "cohere");
    expect(cohere?.kind).toBe("private");
    expect(cohere?.alumni[0]?.name).toBe("Ray Wang");
  });

  it("slices private milestones cleanly across 1Y, 3Y, and ALL timeframes", () => {
    const milestones = [
      { date: "2020-01-01", label: "Seed", valueCad: 10e6, note: "Seed" },
      { date: "2023-06-01", label: "Series A", valueCad: 60e6, note: "Series A" },
      { date: "2025-09-01", label: "Series B", valueCad: 180e6, note: "Series B" },
    ];

    expect(getPrivateSeriesForTimeframe([], "ALL")).toEqual([]);
    expect(getPrivateSeriesForTimeframe([milestones[0]], "ALL")).toHaveLength(2);
    expect(getPrivateSeriesForTimeframe(milestones, "ALL")).toHaveLength(3);
    expect(getPrivateSeriesForTimeframe(milestones, "3Y")[0].label).toBe("2022 Base");
    expect(getPrivateSeriesForTimeframe(milestones, "1Y")[0].label).toBe("2024 Base");
  });

  it("formats CAD prices, compact valuations, signed changes, and private growth", () => {
    expect(formatCadPrice(195.8)).toBe("C$195.80");
    expect(formatCompactCad(4.79e12)).toBe("C$4.79T");
    expect(formatCompactCad(249e9)).toBe("C$249B");
    expect(formatCompactCad(9.5e9)).toBe("C$9.5B");
    expect(formatCompactCad(350e6)).toBe("C$350M");
    expect(formatCompactCad(500)).toBe("C$500.00");
    expect(formatSignedPct(2.14)).toBe("+2.14%");
    expect(formatSignedPct(-0.5)).toBe("-0.50%");
    expect(formatSignedCad(12.3)).toBe("+C$12.30");
    expect(formatSignedCad(-4.1)).toBe("-C$4.10");
    expect(formatSignedCad(0)).toBe("C$0.00");
    expect(
      getPrivateGrowthPct([
        { label: "A", timestamp: "2021", valueCad: 100 },
        { label: "B", timestamp: "2025", valueCad: 250 },
      ]),
    ).toBe(150);
    expect(getPrivateGrowthPct([{ label: "A", timestamp: "2021", valueCad: 100 }])).toBe(0);
    expect(
      getPrivateGrowthPct([
        { label: "A", timestamp: "2021", valueCad: 0 },
        { label: "B", timestamp: "2025", valueCad: 100 },
      ]),
    ).toBe(0);
  });
});

describe("market-tracker-service", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("simulates bounded live ticks on public stocks and leaves private assets static", async () => {
    const { companies } = buildMarketDataset(await loadAlumni());
    const nvidia = companies.find((company) => company.id === "nvidia")!;
    const cohere = companies.find((company) => company.id === "cohere")!;

    const provider = createSimulatedMarketProvider();
    const initial = provider.createInitialQuotes([nvidia, cohere]);

    const upTick = computeNextSimulatedTick(nvidia, initial.nvidia, 0.99);
    expect(upTick.priceCad).toBeGreaterThan(initial.nvidia.priceCad);
    expect(upTick.tickDirection).toBe("up");

    const downTick = computeNextSimulatedTick(nvidia, initial.nvidia, 0.01);
    expect(downTick.priceCad).toBeLessThan(initial.nvidia.priceCad);
    expect(downTick.tickDirection).toBe("down");

    const flatPrivate = computeNextSimulatedTick(cohere, initial.cohere, 0.99);
    expect(flatPrivate).toBe(initial.cohere);
  });

  it("publishes interval updates for public companies and cleans up subscription", async () => {
    vi.useFakeTimers();
    const { companies } = buildMarketDataset(await loadAlumni());
    const subset = companies.slice(0, 3);
    const provider = createSimulatedMarketProvider();
    const onTick = vi.fn();

    const unsubscribe = provider.subscribe(subset, onTick, 1000);
    vi.advanceTimersByTime(1000);
    expect(onTick).toHaveBeenCalledTimes(1);

    unsubscribe();
    vi.advanceTimersByTime(2000);
    expect(onTick).toHaveBeenCalledTimes(1);

    const privateOnly = companies.filter((company) => company.kind !== "public").slice(0, 2);
    const stopPrivate = provider.subscribe(privateOnly, onTick, 1000);
    vi.advanceTimersByTime(2000);
    expect(onTick).toHaveBeenCalledTimes(1);
    stopPrivate();
  });
});
