import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import AlumniMarketTracker from "./AlumniMarketTracker";
import { loadAlumni } from "./load-alumni";
import { buildMarketDataset } from "./market-data";
import { MarketSpotlightChart, Sparkline } from "./MarketChart";
import type { MarketQuoteProvider, QuoteMap } from "./market-tracker-service";

describe("AlumniMarketTracker", () => {
  it("renders the watchlist sorted by market cap without KPIs, search, or filters", async () => {
    const dataset = buildMarketDataset(await loadAlumni());
    render(<AlumniMarketTracker dataset={dataset} />);

    expect(
      screen.getByRole("heading", { name: "Where alumni companies stand." }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/search/i)).not.toBeInTheDocument();

    const spotlight = screen.getByRole("article", { name: "NVIDIA market spotlight" });
    expect(within(spotlight).getByRole("heading", { name: "NVIDIA" })).toBeInTheDocument();
    expect(within(spotlight).getByText("LIVE · SIMULATED")).toBeInTheDocument();
    expect(within(spotlight).getByText(/Converted to CAD from NASDAQ/)).toBeInTheDocument();
    expect(
      within(spotlight).getByRole("link", { name: "Katja Kirtavit on LinkedIn" }),
    ).toBeInTheDocument();
  });

  it("switches between public TSX, private startups, and partnership estimates with chart timeframes", async () => {
    const user = userEvent.setup();
    const dataset = buildMarketDataset(await loadAlumni());
    render(<AlumniMarketTracker dataset={dataset} />);

    const watchlist = screen.getByRole("list", {
      name: "Alumni company stock and valuation watchlist",
    });

    await user.click(within(watchlist).getByRole("button", { name: /RBC/i }));
    const rbcSpotlight = screen.getByRole("article", { name: "RBC market spotlight" });
    expect(within(rbcSpotlight).getByText(/TSX 60 · Native CAD · RY\.TO/)).toBeInTheDocument();
    expect(within(rbcSpotlight).getByText(/Native TSX CAD listing/)).toBeInTheDocument();
    expect(
      within(rbcSpotlight).getByRole("link", { name: "Stephanie Li on LinkedIn" }),
    ).toBeInTheDocument();

    await user.click(within(rbcSpotlight).getByRole("button", { name: "1Y" }));
    expect(
      within(rbcSpotlight).getByRole("button", { name: "1Y" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(within(watchlist).getByRole("button", { name: /Cohere/i }));
    const cohereSpotlight = screen.getByRole("article", {
      name: "Cohere market spotlight",
    });
    expect(within(cohereSpotlight).getByText("PRIVATE VALUATION")).toBeInTheDocument();
    expect(
      within(cohereSpotlight).getByRole("link", { name: "Ray Wang on LinkedIn" }),
    ).toBeInTheDocument();

    await user.click(within(cohereSpotlight).getByRole("button", { name: "3Y" }));
    expect(
      within(cohereSpotlight).getByRole("button", { name: "3Y" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(
      within(watchlist).getByRole("button", { name: /McKinsey & Company/i }),
    );
    const mckinseySpotlight = screen.getByRole("article", {
      name: "McKinsey & Company market spotlight",
    });
    expect(
      within(mckinseySpotlight).getByText("PARTNERSHIP EST."),
    ).toBeInTheDocument();
    expect(
      within(mckinseySpotlight).getByRole("link", { name: "Dapo Folami on LinkedIn" }),
    ).toBeInTheDocument();
  });

  it("supports keyboard and pointer scrubbing on the spotlight chart and reflects live quote updates", async () => {
    const dataset = buildMarketDataset(await loadAlumni());
    let tickCallback: ((updates: QuoteMap) => void) | null = null;

    const mockProvider: MarketQuoteProvider = {
      createInitialQuotes(companies) {
        return Object.fromEntries(
          companies.map((company) => [
            company.id,
            {
              priceCad: company.currentPriceCad,
              dayChangePct: company.dayChangePct,
              tickDirection: "flat" as const,
              updatedAt: 1,
            },
          ]),
        );
      },
      subscribe(_companies, onTick) {
        tickCallback = onTick;
        return vi.fn();
      },
    };

    render(<AlumniMarketTracker dataset={dataset} quoteProvider={mockProvider} />);

    const spotlight = screen.getByRole("article", { name: "NVIDIA market spotlight" });
    const chartRegion = within(spotlight).getByRole("region", {
      name: /NVIDIA historical stock price chart/i,
    });

    fireEvent.keyDown(chartRegion, { key: "ArrowRight" });
    expect(within(spotlight).getByText(/9:30 AM ET/)).toBeInTheDocument();

    fireEvent.keyDown(chartRegion, { key: "ArrowRight" });
    expect(within(spotlight).getByText(/9:45 AM ET/)).toBeInTheDocument();

    fireEvent.keyDown(chartRegion, { key: "ArrowLeft" });
    expect(within(spotlight).getByText(/9:30 AM ET/)).toBeInTheDocument();

    fireEvent.keyDown(chartRegion, { key: "Escape" });
    expect(within(spotlight).queryByText(/9:30 AM ET/)).not.toBeInTheDocument();

    const svg = chartRegion.querySelector("svg")!;
    vi.spyOn(svg, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 720,
      bottom: 256,
      width: 720,
      height: 256,
      toJSON: () => ({}),
    });

    fireEvent.mouseMove(svg, { clientX: 74 });
    expect(within(spotlight).getByText(/9:30 AM ET/)).toBeInTheDocument();
    fireEvent.mouseLeave(chartRegion);
    expect(within(spotlight).queryByText(/9:30 AM ET/)).not.toBeInTheDocument();

    act(() => {
      tickCallback?.({
        nvidia: {
          priceCad: 210.25,
          dayChangePct: 7.4,
          tickDirection: "up",
          updatedAt: 2,
        },
      });
    });

    expect(within(spotlight).getByText("C$210.25")).toBeInTheDocument();
  });

  it("handles empty datasets and minimal chart series gracefully", () => {
    const { container } = render(
      <AlumniMarketTracker dataset={{ companies: [], excludedCount: 0 }} />,
    );
    expect(container.firstChild).toBeNull();

    const { container: chartContainer } = render(
      <>
        <Sparkline points={[]} positive label="Empty sparkline" />
        <MarketSpotlightChart
          companyName="Empty"
          kind="private"
          points={[{ label: "Seed", timestamp: "2024", valueCad: 10e6 }]}
          positive
          activeIndex={null}
          onActiveIndexChange={() => {}}
        />
      </>,
    );

    expect(
      within(chartContainer).getByText("Historical valuation series unavailable."),
    ).toBeInTheDocument();
  });
});
