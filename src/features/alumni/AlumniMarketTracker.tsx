"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

import { getCompanyInitials } from "./company-logos";
import { MarketSpotlightChart, Sparkline } from "./MarketChart";
import {
  formatCadPrice,
  formatCompactCad,
  formatSignedCad,
  formatSignedPct,
  getPrivateGrowthPct,
  getPrivateSeriesForTimeframe,
  PRIVATE_TIMEFRAMES,
  PUBLIC_TIMEFRAMES,
  type ChartPoint,
  type MarketDataset,
  type PrivateTimeframe,
  type PublicTimeframe,
  type TrackedCompany,
} from "./market-data";
import {
  createSimulatedMarketProvider,
  type MarketQuoteProvider,
  type QuoteMap,
} from "./market-tracker-service";
import styles from "./MarketTracker.module.css";

interface AlumniMarketTrackerProps {
  dataset: MarketDataset;
  quoteProvider?: MarketQuoteProvider;
}

function getCompanySubtitle(company: TrackedCompany) {
  if (company.kind === "public" && company.ticker) {
    return `${company.exchange}: ${company.ticker}`;
  }
  return company.kind === "partnership" ? "Partnership · Est." : "Private";
}

function getStatusBadgeLabel(company: TrackedCompany) {
  if (company.kind === "public") return "LIVE · SIMULATED";
  if (company.kind === "partnership") return "PARTNERSHIP EST.";
  return "PRIVATE VALUATION";
}

function CompanyMark({
  company,
  size,
}: {
  company: TrackedCompany;
  size: "sm" | "lg";
}) {
  const px = size === "lg" ? 26 : 20;
  return (
    <span
      className={size === "lg" ? styles.spotlightLogo : styles.watchlistLogo}
      aria-hidden="true"
    >
      {company.logoPath ? (
        <Image
          src={company.logoPath}
          alt=""
          width={px}
          height={px}
          unoptimized={
            company.logoPath.endsWith(".svg") || company.logoPath.endsWith(".ico")
          }
        />
      ) : (
        <span>{getCompanyInitials(company.name)}</span>
      )}
    </span>
  );
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function AlumniMarketTracker({
  dataset,
  quoteProvider,
}: AlumniMarketTrackerProps) {
  const provider = useMemo(
    () => quoteProvider ?? createSimulatedMarketProvider(),
    [quoteProvider],
  );
  const { companies, excludedCount } = dataset;

  const [selectedId, setSelectedId] = useState<string>(companies[0]?.id ?? "");
  const [publicTimeframe, setPublicTimeframe] = useState<PublicTimeframe>("1D");
  const [privateTimeframe, setPrivateTimeframe] = useState<PrivateTimeframe>("ALL");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [quotes, setQuotes] = useState<QuoteMap>(() =>
    provider.createInitialQuotes(companies),
  );

  useEffect(() => {
    setQuotes(provider.createInitialQuotes(companies));
    return provider.subscribe(companies, (updates) => {
      setQuotes((current) => ({ ...current, ...updates }));
    });
  }, [companies, provider]);

  const selectedCompany =
    companies.find((company) => company.id === selectedId) ?? companies[0];

  if (!selectedCompany) {
    return null;
  }

  const selectedQuote = quotes[selectedCompany.id] ?? {
    priceCad: selectedCompany.currentPriceCad,
    dayChangePct: selectedCompany.dayChangePct,
    tickDirection: "flat" as const,
    updatedAt: 0,
  };

  const isPublic = selectedCompany.kind === "public";

  const chartPoints: readonly ChartPoint[] = (() => {
    if (!isPublic) {
      return getPrivateSeriesForTimeframe(
        selectedCompany.milestones,
        privateTimeframe,
      );
    }

    const baseSeries = selectedCompany.publicSeries[publicTimeframe];
    if (publicTimeframe !== "1D" || baseSeries.length === 0) {
      return baseSeries;
    }

    const lastIndex = baseSeries.length - 1;
    return [
      ...baseSeries.slice(0, lastIndex),
      {
        ...baseSeries[lastIndex],
        valueCad: selectedQuote.priceCad,
      },
    ];
  })();

  const startValue = chartPoints[0]?.valueCad ?? selectedCompany.currentPriceCad;
  const endValue =
    chartPoints[chartPoints.length - 1]?.valueCad ?? selectedCompany.currentPriceCad;
  const periodDelta = endValue - startValue;
  const periodPct = startValue > 0 ? (periodDelta / startValue) * 100 : 0;
  const isPositivePeriod = periodDelta >= 0;

  const activePoint =
    hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < chartPoints.length
      ? chartPoints[hoveredIndex]
      : null;

  const displayMainValue = activePoint ? activePoint.valueCad : endValue;
  const formattedMainValue = isPublic
    ? formatCadPrice(displayMainValue)
    : formatCompactCad(displayMainValue);

  const latestMilestone =
    selectedCompany.milestones[selectedCompany.milestones.length - 1];

  const handleSelectCompany = (companyId: string) => {
    setSelectedId(companyId);
    setHoveredIndex(null);
  };

  return (
    <section
      className={styles.marketSection}
      id="market-tracker"
      aria-labelledby="market-tracker-title"
    >
      <div className={styles.marketHeader}>
        <div>
          <p className={styles.sectionEyebrow}>01 / Market Tracker</p>
          <h2 id="market-tracker-title">Where alumni companies stand.</h2>
        </div>
        <p className={styles.marketDisclaimer}>
          Tracked across all ITC cohorts in CAD (TSX listings &amp; NASDAQ/NYSE
          conversions), with milestone estimates for private startups and consulting
          partnerships. Uses dummy historical data with simulated live public ticks
          {excludedCount > 0
            ? ` · Excludes ${excludedCount} funds, non-profits, stealth & unlisted placements.`
            : "."}
        </p>
      </div>

      <div className={styles.marketWorkspace}>
        <div className={styles.watchlistPanel}>
          <div className={styles.watchlistHeader}>
            <span>Watchlist ({companies.length})</span>
            <span>Sorted by Market Cap / Valuation</span>
          </div>

          <ul
            className={styles.watchlistList}
            aria-label="Alumni company stock and valuation watchlist"
          >
            {companies.map((company) => {
              const isSelected = company.id === selectedCompany.id;
              const quote = quotes[company.id];
              const isRowPublic = company.kind === "public";
              const sparkPoints = isRowPublic
                ? company.publicSeries["1M"]
                : getPrivateSeriesForTimeframe(company.milestones, "ALL");
              const rowPct = isRowPublic
                ? (quote?.dayChangePct ?? company.dayChangePct)
                : getPrivateGrowthPct(sparkPoints);
              const rowPositive = rowPct >= 0;
              const tickClass =
                isRowPublic && quote?.tickDirection === "up"
                  ? styles.tickUp
                  : isRowPublic && quote?.tickDirection === "down"
                    ? styles.tickDown
                    : "";

              return (
                <li key={company.id}>
                  <button
                    type="button"
                    className={`${styles.watchlistRow}${isSelected ? ` ${styles.watchlistRowSelected}` : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectCompany(company.id)}
                  >
                    <div className={styles.watchlistIdentity}>
                      <CompanyMark company={company} size="sm" />
                      <div className={styles.watchlistCopy}>
                        <strong>{company.name}</strong>
                        <span>
                          {getCompanySubtitle(company)} · {company.alumni.length}{" "}
                          {company.alumni.length === 1 ? "alum" : "alumni"}
                        </span>
                      </div>
                    </div>

                    <div className={styles.watchlistSpark}>
                      <Sparkline
                        points={sparkPoints}
                        positive={rowPositive}
                        stepped={!isRowPublic}
                        label={`${company.name} trend`}
                      />
                    </div>

                    <div className={`${styles.watchlistNumbers} ${tickClass}`}>
                      <strong>
                        {isRowPublic
                          ? formatCadPrice(quote?.priceCad ?? company.currentPriceCad)
                          : formatCompactCad(company.valuationCad)}
                      </strong>
                      <span
                        className={
                          rowPositive ? styles.deltaPositive : styles.deltaNegative
                        }
                      >
                        {formatSignedPct(rowPct)}
                      </span>
                      <span className={styles.watchlistCap}>
                        {isRowPublic
                          ? `MCap ${formatCompactCad(company.valuationCad)}`
                          : company.kind === "partnership"
                            ? "Est. Value"
                            : "Valuation"}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <article
          className={styles.spotlightPanel}
          aria-live="polite"
          aria-label={`${selectedCompany.name} market spotlight`}
        >
          <div className={styles.spotlightTop}>
            <div className={styles.spotlightIdentity}>
              <CompanyMark company={selectedCompany} size="lg" />
              <div>
                <h3>{selectedCompany.name}</h3>
                <p className={styles.spotlightMeta}>
                  {selectedCompany.parentNote ? `${selectedCompany.parentNote} · ` : ""}
                  {selectedCompany.stageOrIndex}
                  {selectedCompany.ticker ? ` · ${selectedCompany.ticker}` : ""} ·{" "}
                  {selectedCompany.sector}
                </p>
              </div>
            </div>

            <span
              className={
                isPublic ? styles.statusPillLive : styles.statusPillPrivate
              }
            >
              {isPublic ? (
                <span className={styles.liveDot} aria-hidden="true" />
              ) : null}
              {getStatusBadgeLabel(selectedCompany)}
            </span>
          </div>

          <div className={styles.spotlightMetricsRow}>
            <div>
              <p className={styles.spotlightPrice}>{formattedMainValue}</p>
              <p className={styles.spotlightDeltaRow}>
                {activePoint ? (
                  <>
                    <span className={styles.scrubTimestamp}>
                      {activePoint.timestamp}
                    </span>
                    {activePoint.note ? (
                      <span className={styles.milestoneNote}>
                        {" "}
                        — {activePoint.note}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <>
                    <span
                      className={
                        isPositivePeriod
                          ? styles.deltaPositive
                          : styles.deltaNegative
                      }
                    >
                      {isPublic
                        ? `${formatSignedCad(periodDelta)} (${formatSignedPct(periodPct)})`
                        : `${formatSignedPct(periodPct)} over window`}
                    </span>{" "}
                    <span className={styles.timeframeLabel}>
                      {isPublic ? publicTimeframe : privateTimeframe}
                    </span>
                    {!isPublic && latestMilestone ? (
                      <span className={styles.milestoneNote}>
                        {" "}
                        · {latestMilestone.label}: {latestMilestone.note}
                      </span>
                    ) : null}
                  </>
                )}
              </p>
              <p className={styles.spotlightSubMeta}>
                {isPublic
                  ? `Market Cap ${formatCompactCad(selectedCompany.valuationCad)} · ${
                      selectedCompany.nativeCurrency === "CAD"
                        ? "Native TSX CAD listing"
                        : `Converted to CAD from ${selectedCompany.exchange} (${selectedCompany.nativeCurrency})`
                    }`
                  : `Latest Valuation ${formatCompactCad(selectedCompany.valuationCad)} · ${
                      selectedCompany.nativeCurrency === "CAD"
                        ? "Native CAD estimate"
                        : "Converted from USD to CAD"
                    }`}
              </p>
            </div>

            <div
              className={styles.timeframeGroup}
              role="group"
              aria-label="Chart timeframe"
            >
              {(isPublic ? PUBLIC_TIMEFRAMES : PRIVATE_TIMEFRAMES).map((frame) => {
                const active = isPublic
                  ? publicTimeframe === frame
                  : privateTimeframe === frame;
                return (
                  <button
                    key={frame}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setHoveredIndex(null);
                      if (isPublic) {
                        setPublicTimeframe(frame as PublicTimeframe);
                      } else {
                        setPrivateTimeframe(frame as PrivateTimeframe);
                      }
                    }}
                  >
                    {frame}
                  </button>
                );
              })}
            </div>
          </div>

          <MarketSpotlightChart
            companyName={selectedCompany.name}
            kind={selectedCompany.kind}
            points={chartPoints}
            positive={isPositivePeriod}
            activeIndex={hoveredIndex}
            onActiveIndexChange={setHoveredIndex}
          />

          <div className={styles.placementsBlock}>
            <div className={styles.placementsHeader}>
              <h4>ITC Placements ({selectedCompany.alumni.length})</h4>
              <span>Across 2018–2027 cohorts</span>
            </div>

            <ul
              className={styles.placementsGrid}
              aria-label={`ITC alumni placed at ${selectedCompany.name}`}
            >
              {selectedCompany.alumni.map((alum) => {
                const cardContent = (
                  <>
                    <span className={styles.alumAvatar} aria-hidden="true">
                      {alum.image ? (
                        <Image
                          src={alum.image}
                          alt=""
                          width={38}
                          height={38}
                          unoptimized
                        />
                      ) : (
                        getInitials(alum.name)
                      )}
                    </span>
                    <span className={styles.alumCopy}>
                      <span className={styles.alumTopLine}>
                        <strong>{alum.name}</strong>
                        <span className={styles.alumCohort}>{alum.cohort}</span>
                      </span>
                      <span className={styles.alumRole}>{alum.role}</span>
                    </span>
                  </>
                );

                return (
                  <li key={alum.id}>
                    {alum.linkedin ? (
                      <a
                        className={styles.alumCard}
                        href={alum.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${alum.name} on LinkedIn`}
                      >
                        {cardContent}
                      </a>
                    ) : (
                      <div className={styles.alumCard}>{cardContent}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </article>
      </div>
    </section>
  );
}
