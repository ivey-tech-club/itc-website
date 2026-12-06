"use client";

import { useId, useState } from "react";

import type { ChartPoint, MarketAssetKind } from "./market-data";
import { formatCadPrice, formatCompactCad } from "./market-data";
import styles from "./MarketTracker.module.css";

interface SparklineProps {
  points: readonly ChartPoint[];
  positive: boolean;
  stepped?: boolean;
  label: string;
}

export function Sparkline({ points, positive, stepped = false, label }: SparklineProps) {
  if (points.length < 2) {
    return <span className={styles.sparklineEmpty} aria-hidden="true" />;
  }

  const width = 68;
  const height = 24;
  const padY = 3;
  const values = points.map((point) => point.valueCad);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const coords = points.map((point, index) => {
    const x = (index / (points.length - 1)) * width;
    const y = padY + (1 - (point.valueCad - min) / span) * (height - padY * 2);
    return { x, y };
  });

  const pathData = coords.reduce((acc, coord, index) => {
    if (index === 0) return `M ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`;
    if (stepped) {
      const prev = coords[index - 1];
      return `${acc} L ${coord.x.toFixed(1)} ${prev.y.toFixed(1)} L ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`;
    }
    return `${acc} L ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`;
  }, "");

  return (
    <svg
      className={styles.sparkline}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={label}
    >
      <path
        d={pathData}
        fill="none"
        stroke={positive ? "#154d3c" : "#d97550"}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface MarketSpotlightChartProps {
  companyName: string;
  kind: MarketAssetKind;
  points: readonly ChartPoint[];
  positive: boolean;
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
}

const CHART_WIDTH = 720;
const CHART_HEIGHT = 256;
const PAD_LEFT = 74;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 30;

export function MarketSpotlightChart({
  companyName,
  kind,
  points,
  positive,
  activeIndex,
  onActiveIndexChange,
}: MarketSpotlightChartProps) {
  const gradientId = useId();
  const [focused, setFocused] = useState(false);

  if (points.length < 2) {
    return (
      <div className={styles.chartEmpty} role="status">
        Historical valuation series unavailable.
      </div>
    );
  }

  const isStepped = kind !== "public";
  const strokeColor = positive ? "#154d3c" : "#d97550";
  const innerWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const innerHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const values = points.map((point) => point.valueCad);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const rawSpan = rawMax - rawMin;
  const padding = rawSpan > 0 ? rawSpan * 0.14 : Math.max(rawMax * 0.08, 1);
  const minVal = Math.max(0, rawMin - padding);
  const maxVal = rawMax + padding;
  const span = maxVal - minVal || 1;

  const toX = (index: number) =>
    PAD_LEFT + (index / (points.length - 1)) * innerWidth;
  const toY = (value: number) =>
    PAD_TOP + (1 - (value - minVal) / span) * innerHeight;

  const coords = points.map((point, index) => ({
    x: toX(index),
    y: toY(point.valueCad),
    point,
  }));

  const linePath = coords.reduce((acc, coord, index) => {
    if (index === 0) return `M ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`;
    if (isStepped) {
      const prev = coords[index - 1];
      return `${acc} L ${coord.x.toFixed(1)} ${prev.y.toFixed(1)} L ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`;
    }
    return `${acc} L ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`;
  }, "");

  const baselineY = (PAD_TOP + innerHeight).toFixed(1);
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`;

  const formatAxisValue = (val: number) =>
    kind === "public" ? formatCadPrice(val) : formatCompactCad(val);

  const yTicks = [maxVal, minVal + span * 0.5, minVal];
  const referenceY = toY(points[0].valueCad);
  const xTickIndices = Array.from(
    new Set(
      points
        .map((point, index) => (point.label ? index : -1))
        .filter((index) => index >= 0),
    ),
  );
  const visibleXIndices =
    xTickIndices.length >= 2
      ? xTickIndices
      : [0, Math.floor((points.length - 1) / 2), points.length - 1];

  const activeCoord =
    activeIndex !== null && activeIndex >= 0 && activeIndex < coords.length
      ? coords[activeIndex]
      : null;

  const handlePointerMove = (clientX: number, rect: DOMRect) => {
    if (!rect.width) return;
    const svgX = ((clientX - rect.left) / rect.width) * CHART_WIDTH;
    const clamped = Math.min(PAD_LEFT + innerWidth, Math.max(PAD_LEFT, svgX));
    const ratio = (clamped - PAD_LEFT) / innerWidth;
    const nearest = Math.round(ratio * (points.length - 1));
    onActiveIndexChange(nearest);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = activeIndex === null ? 0 : Math.min(points.length - 1, activeIndex + 1);
      onActiveIndexChange(next);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const next =
        activeIndex === null ? points.length - 1 : Math.max(0, activeIndex - 1);
      onActiveIndexChange(next);
    } else if (event.key === "Escape") {
      onActiveIndexChange(null);
    }
  };

  return (
    <div
      className={`${styles.chartFrame}${focused ? ` ${styles.chartFrameFocused}` : ""}`}
      tabIndex={0}
      role="region"
      aria-label={`${companyName} historical ${kind === "public" ? "stock price" : "valuation"} chart. Use left and right arrow keys to inspect data points.`}
      onKeyDown={handleKeyDown}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        onActiveIndexChange(null);
      }}
      onMouseLeave={() => onActiveIndexChange(null)}
    >
      <svg
        className={styles.chartSvg}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        onMouseMove={(event) =>
          handlePointerMove(event.clientX, event.currentTarget.getBoundingClientRect())
        }
        onTouchMove={(event) => {
          const touch = event.touches[0];
          if (touch) {
            handlePointerMove(touch.clientX, event.currentTarget.getBoundingClientRect());
          }
        }}
        onTouchEnd={() => onActiveIndexChange(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tickVal, index) => {
          const y = toY(tickVal);
          return (
            <g key={index}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={y}
                stroke="rgba(24, 35, 29, 0.08)"
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT - 10}
                y={y + 3.5}
                textAnchor="end"
                className={styles.axisLabel}
              >
                {formatAxisValue(tickVal)}
              </text>
            </g>
          );
        })}

        <line
          x1={PAD_LEFT}
          y1={referenceY}
          x2={CHART_WIDTH - PAD_RIGHT}
          y2={referenceY}
          stroke="rgba(24, 35, 29, 0.2)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {isStepped
          ? coords.map((coord, index) => (
              <circle
                key={`${coord.point.timestamp}-${index}`}
                cx={coord.x}
                cy={coord.y}
                r={activeIndex === index ? 6 : 4.2}
                fill={activeIndex === index ? strokeColor : "#fff"}
                stroke={strokeColor}
                strokeWidth="2.2"
              />
            ))
          : null}

        {visibleXIndices.map((index) => {
          const coord = coords[index];
          const text = coord.point.label || coord.point.timestamp;
          const anchor =
            index === 0
              ? "start"
              : index === points.length - 1
                ? "end"
                : "middle";
          return (
            <text
              key={`${text}-${index}`}
              x={coord.x}
              y={CHART_HEIGHT - 8}
              textAnchor={anchor}
              className={styles.axisLabel}
            >
              {text}
            </text>
          );
        })}

        {activeCoord ? (
          <g>
            <line
              x1={activeCoord.x}
              y1={PAD_TOP}
              x2={activeCoord.x}
              y2={PAD_TOP + innerHeight}
              stroke="rgba(21, 77, 60, 0.32)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="5.5"
              fill={strokeColor}
              stroke="#fff"
              strokeWidth="2.5"
            />
          </g>
        ) : null}
      </svg>
    </div>
  );
}
