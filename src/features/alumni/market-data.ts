import type { AlumniProfile } from "./alumni-data";
import { getAlumniName, safeLinkedInUrl } from "./alumni-data";
import { getAlumniHeadshot } from "./alumni-headshots";
import { COHORT_ROSTERS } from "./cohort-rosters";
import { getCompanyLogo } from "./company-logos";

export const USD_TO_CAD = 1.4;
export const EUR_TO_CAD = 1.5;

export type MarketAssetKind = "public" | "private" | "partnership";
export type MarketExchange = "TSX" | "NASDAQ" | "NYSE" | "EURONEXT" | "PRIVATE";
export type NativeCurrency = "CAD" | "USD" | "EUR";
export type PublicTimeframe = "1D" | "1W" | "1M" | "1Y" | "5Y";
export type PrivateTimeframe = "1Y" | "3Y" | "ALL";
export type MarketTimeframe = PublicTimeframe | PrivateTimeframe;

export const PUBLIC_TIMEFRAMES: readonly PublicTimeframe[] = ["1D", "1W", "1M", "1Y", "5Y"];
export const PRIVATE_TIMEFRAMES: readonly PrivateTimeframe[] = ["1Y", "3Y", "ALL"];

export interface ValuationMilestone {
  date: string;
  label: string;
  valueCad: number;
  note: string;
}

export interface ChartPoint {
  label: string;
  timestamp: string;
  valueCad: number;
  note?: string;
}

export interface PlacedAlum {
  id: string;
  name: string;
  role: string;
  cohort: string;
  linkedin?: string;
  image?: string;
}

interface CompanyCatalogEntry {
  id: string;
  name: string;
  parentNote?: string;
  kind: MarketAssetKind;
  exchange: MarketExchange;
  ticker?: string;
  nativeCurrency: NativeCurrency;
  stageOrIndex: string;
  sector: string;
  valuationCad: number;
  priceCad?: number;
  dayChangePct?: number;
  volatility?: number;
  returnsByTimeframe?: Readonly<Record<Exclude<PublicTimeframe, "1D">, number>>;
  milestones?: readonly ValuationMilestone[];
}

export interface TrackedCompany {
  id: string;
  name: string;
  parentNote?: string;
  kind: MarketAssetKind;
  exchange: MarketExchange;
  ticker?: string;
  nativeCurrency: NativeCurrency;
  stageOrIndex: string;
  sector: string;
  logoPath: string | null;
  valuationCad: number;
  currentPriceCad: number;
  dayChangePct: number;
  publicSeries: Readonly<Record<PublicTimeframe, readonly ChartPoint[]>>;
  milestones: readonly ValuationMilestone[];
  alumni: readonly PlacedAlum[];
}

export interface MarketDataset {
  companies: readonly TrackedCompany[];
  excludedCount: number;
}

const COMPANY_KEY_ALIASES: Readonly<Record<string, string | null>> = {
  "amazon web services": "aws",
  aws: "aws",
  "nvidia corporation": "nvidia",
  nvidia: "nvidia",
  microsoft: "microsoft",
  google: "google",
  meta: "meta",
  tesla: "tesla",
  oracle: "oracle",
  amd: "amd",
  salesforce: "salesforce",
  mastercard: "mastercard",
  ibm: "ibm",
  "morgan stanley": "morgan-stanley",
  accenture: "accenture",
  rbc: "rbc",
  "rbc amplify": "rbc",
  "rbc capital markets": "rbc",
  "royal bank of canada": "rbc",
  "rbc royal bank": "rbc",
  uber: "uber",
  citi: "citi",
  shopify: "shopify",
  "oliver wyman": "oliver-wyman",
  td: "td",
  "td bank": "td",
  doordash: "doordash",
  "capital one": "capital-one",
  "capital one, n.a.": "capital-one",
  cibc: "cibc",
  manulife: "manulife",
  cloudflare: "cloudflare",
  roblox: "roblox",
  "burger king": "burger-king",
  bell: "bell",
  instacart: "instacart",
  lyft: "lyft",
  "pjt partners": "pjt-partners",
  ipsos: "ipsos",
  tiktok: "tiktok",
  "monitor deloitte": "deloitte",
  deloitte: "deloitte",
  pwc: "pwc",
  "pwc canada": "pwc",
  ey: "ey",
  kpmg: "kpmg",
  "kpmg canada": "kpmg",
  "mckinsey & company": "mckinsey",
  "mckinsey and company": "mckinsey",
  "mckinsey & co": "mckinsey",
  "boston consulting group (bcg)": "bcg",
  bcg: "bcg",
  crusoe: "crusoe",
  falconx: "falconx",
  wealthsimple: "wealthsimple",
  "wealthsimple financial": "wealthsimple",
  "wealthsimple inc.": "wealthsimple",
  cohere: "cohere",
  commure: "commure",
  patreon: "patreon",
  "aurora solar": "aurora-solar",
  stackadapt: "stackadapt",
  coda: "coda",
  statsig: "statsig",
  "super.com": "super-com",
  mark43: "mark43",
  netic: "netic",
  "scene+": "scene-plus",
  "scene plus": "scene-plus",
  konrad: "konrad",
  safetywing: "safetywing",
  "safety wing": "safetywing",
  "loop financial": "loop-financial",
  "isaac operations": "isaac-operations",
  "electric mind": "electric-mind",
  "guild ai": "guild-ai",
  "ensue, o1labs": "ensue-o1labs",
  "ensue, o1 labs": "ensue-o1labs",
  "ensue o1labs": "ensue-o1labs",
  "constellation data labs": "constellation-data-labs",
  "consetellation data labs": "constellation-data-labs",
  contrario: "contrario",
  "kiyoko beauty": "kiyoko-beauty",
  "interlude studio": "interlude-studio",
  // Omitted investment funds, non-profits, hospitals, clubs, and stealth placements.
  "bain capital ventures": null,
  lightrock: null,
  point72: null,
  "schmidt futures": null,
  "usc information sciences institute": null,
  "righton education": null,
  "london health sciences centre": null,
  "western transportation engineering club": null,
  svx: null,
  stealth: null,
};

function usd(amount: number) {
  return Math.round(amount * USD_TO_CAD * 100) / 100;
}

function eur(amount: number) {
  return Math.round(amount * EUR_TO_CAD * 100) / 100;
}

function roundBillionsCad(usdBillions: number) {
  return Math.round(usdBillions * USD_TO_CAD * 1e9);
}

function roundMillionsCad(usdMillions: number) {
  return Math.round(usdMillions * USD_TO_CAD * 1e6);
}

function partnershipMilestones(
  valuesCadBillions: readonly [number, number, number, number, number],
  note: string,
): readonly ValuationMilestone[] {
  const years = ["2022", "2023", "2024", "2025", "2026"] as const;
  return years.map((year, index) => ({
    date: `${year}-01-01`,
    label: `${year} Est.`,
    valueCad: Math.round(valuesCadBillions[index] * 1e9),
    note,
  }));
}

const COMPANY_CATALOG: readonly CompanyCatalogEntry[] = [
  {
    id: "nvidia",
    name: "NVIDIA",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "NVDA",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · S&P 500",
    sector: "Semiconductors & AI",
    valuationCad: roundBillionsCad(3420),
    priceCad: usd(139.8),
    dayChangePct: 2.14,
    volatility: 0.026,
    returnsByTimeframe: { "1W": 4.8, "1M": 11.6, "1Y": 64.2, "5Y": 1480 },
  },
  {
    id: "microsoft",
    name: "Microsoft",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "MSFT",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · S&P 500",
    sector: "Enterprise Cloud & AI",
    valuationCad: roundBillionsCad(3280),
    priceCad: usd(441.5),
    dayChangePct: 0.92,
    volatility: 0.014,
    returnsByTimeframe: { "1W": 1.9, "1M": 5.4, "1Y": 21.8, "5Y": 118 },
  },
  {
    id: "google",
    name: "Google",
    parentNote: "Alphabet Inc.",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "GOOGL",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · S&P 500",
    sector: "Search, Cloud & AI",
    valuationCad: roundBillionsCad(2340),
    priceCad: usd(191.4),
    dayChangePct: 1.28,
    volatility: 0.017,
    returnsByTimeframe: { "1W": 2.6, "1M": 7.1, "1Y": 28.4, "5Y": 124 },
  },
  {
    id: "aws",
    name: "Amazon Web Services",
    parentNote: "Amazon.com Inc.",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "AMZN",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · S&P 500",
    sector: "Cloud Infrastructure",
    valuationCad: roundBillionsCad(2290),
    priceCad: usd(218.2),
    dayChangePct: 1.05,
    volatility: 0.018,
    returnsByTimeframe: { "1W": 2.2, "1M": 6.8, "1Y": 32.1, "5Y": 92 },
  },
  {
    id: "meta",
    name: "Meta",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "META",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · S&P 500",
    sector: "Social & AI Platforms",
    valuationCad: roundBillionsCad(1540),
    priceCad: usd(610.2),
    dayChangePct: 0.74,
    volatility: 0.021,
    returnsByTimeframe: { "1W": 3.1, "1M": 8.9, "1Y": 44.5, "5Y": 135 },
  },
  {
    id: "tesla",
    name: "Tesla",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "TSLA",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · S&P 500",
    sector: "EVs, Energy & Robotics",
    valuationCad: roundBillionsCad(1110),
    priceCad: usd(349.1),
    dayChangePct: -1.36,
    volatility: 0.032,
    returnsByTimeframe: { "1W": -2.4, "1M": 9.4, "1Y": 38.0, "5Y": 108 },
  },
  {
    id: "oracle",
    name: "Oracle",
    kind: "public",
    exchange: "NYSE",
    ticker: "ORCL",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Database & Cloud",
    valuationCad: roundBillionsCad(510),
    priceCad: usd(184.5),
    dayChangePct: 0.68,
    volatility: 0.016,
    returnsByTimeframe: { "1W": 1.4, "1M": 4.2, "1Y": 48.2, "5Y": 182 },
  },
  {
    id: "mastercard",
    name: "Mastercard",
    kind: "public",
    exchange: "NYSE",
    ticker: "MA",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Payments Network",
    valuationCad: roundBillionsCad(484),
    priceCad: usd(530.4),
    dayChangePct: 0.45,
    volatility: 0.012,
    returnsByTimeframe: { "1W": 1.1, "1M": 3.6, "1Y": 19.2, "5Y": 68 },
  },
  {
    id: "tiktok",
    name: "TikTok",
    parentNote: "ByteDance Ltd.",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Late Stage",
    sector: "Consumer Social & AI",
    valuationCad: roundBillionsCad(300),
    milestones: [
      { date: "2020-03-01", label: "2020 Secondary", valueCad: roundBillionsCad(140), note: "Estimated ByteDance secondary mark" },
      { date: "2022-09-01", label: "2022 Buyback", valueCad: roundBillionsCad(215), note: "Employee share tender offer" },
      { date: "2024-06-01", label: "2024 Buyback", valueCad: roundBillionsCad(268), note: "Institutional tender valuation" },
      { date: "2026-04-01", label: "2026 Est.", valueCad: roundBillionsCad(300), note: "Estimated private market mark" },
    ],
  },
  {
    id: "salesforce",
    name: "Salesforce",
    kind: "public",
    exchange: "NYSE",
    ticker: "CRM",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Enterprise CRM & AI",
    valuationCad: roundBillionsCad(312),
    priceCad: usd(326.2),
    dayChangePct: 0.54,
    volatility: 0.017,
    returnsByTimeframe: { "1W": 1.3, "1M": 5.1, "1Y": 24.7, "5Y": 44 },
  },
  {
    id: "amd",
    name: "AMD",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "AMD",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · S&P 500",
    sector: "Semiconductors",
    valuationCad: roundBillionsCad(246),
    priceCad: usd(151.7),
    dayChangePct: 1.62,
    volatility: 0.025,
    returnsByTimeframe: { "1W": 3.5, "1M": -2.1, "1Y": 16.4, "5Y": 89 },
  },
  {
    id: "accenture",
    name: "Accenture",
    kind: "public",
    exchange: "NYSE",
    ticker: "ACN",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Technology Consulting",
    valuationCad: roundBillionsCad(220),
    priceCad: usd(351.8),
    dayChangePct: 0.31,
    volatility: 0.013,
    returnsByTimeframe: { "1W": 0.9, "1M": 2.4, "1Y": 11.8, "5Y": 46 },
  },
  {
    id: "ibm",
    name: "IBM",
    kind: "public",
    exchange: "NYSE",
    ticker: "IBM",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · Dow 30",
    sector: "Hybrid Cloud & AI",
    valuationCad: roundBillionsCad(211),
    priceCad: usd(227.8),
    dayChangePct: 0.42,
    volatility: 0.012,
    returnsByTimeframe: { "1W": 1.2, "1M": 4.7, "1Y": 31.4, "5Y": 84 },
  },
  {
    id: "morgan-stanley",
    name: "Morgan Stanley",
    kind: "public",
    exchange: "NYSE",
    ticker: "MS",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Investment Banking",
    valuationCad: roundBillionsCad(210),
    priceCad: usd(130.5),
    dayChangePct: 0.87,
    volatility: 0.015,
    returnsByTimeframe: { "1W": 2.1, "1M": 6.2, "1Y": 34.8, "5Y": 102 },
  },
  {
    id: "rbc",
    name: "RBC",
    kind: "public",
    exchange: "TSX",
    ticker: "RY.TO",
    nativeCurrency: "CAD",
    stageOrIndex: "TSX 60 · Native CAD",
    sector: "Banking & Capital Markets",
    valuationCad: 249e9,
    priceCad: 176.4,
    dayChangePct: 0.64,
    volatility: 0.01,
    returnsByTimeframe: { "1W": 1.5, "1M": 4.3, "1Y": 27.6, "5Y": 68 },
  },
  {
    id: "uber",
    name: "Uber",
    kind: "public",
    exchange: "NYSE",
    ticker: "UBER",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Mobility & Delivery",
    valuationCad: roundBillionsCad(156),
    priceCad: usd(74.7),
    dayChangePct: -0.48,
    volatility: 0.02,
    returnsByTimeframe: { "1W": -1.2, "1M": 3.9, "1Y": 18.6, "5Y": 61 },
  },
  {
    id: "shopify",
    name: "Shopify",
    kind: "public",
    exchange: "TSX",
    ticker: "SHOP.TO",
    nativeCurrency: "CAD",
    stageOrIndex: "TSX 60 · Native CAD",
    sector: "Commerce Infrastructure",
    valuationCad: 199e9,
    priceCad: 154.2,
    dayChangePct: 1.94,
    volatility: 0.024,
    returnsByTimeframe: { "1W": 4.1, "1M": 12.8, "1Y": 52.3, "5Y": 24 },
  },
  {
    id: "citi",
    name: "Citi",
    kind: "public",
    exchange: "NYSE",
    ticker: "C",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Global Banking",
    valuationCad: roundBillionsCad(137),
    priceCad: usd(73.1),
    dayChangePct: 0.56,
    volatility: 0.016,
    returnsByTimeframe: { "1W": 1.6, "1M": 5.5, "1Y": 29.4, "5Y": 38 },
  },
  {
    id: "oliver-wyman",
    name: "Oliver Wyman",
    parentNote: "Marsh McLennan",
    kind: "public",
    exchange: "NYSE",
    ticker: "MMC",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Management Consulting",
    valuationCad: roundBillionsCad(110),
    priceCad: usd(224.6),
    dayChangePct: 0.29,
    volatility: 0.011,
    returnsByTimeframe: { "1W": 0.7, "1M": 2.9, "1Y": 14.5, "5Y": 72 },
  },
  {
    id: "td",
    name: "TD",
    kind: "public",
    exchange: "TSX",
    ticker: "TD.TO",
    nativeCurrency: "CAD",
    stageOrIndex: "TSX 60 · Native CAD",
    sector: "Banking & Financial Services",
    valuationCad: 152e9,
    priceCad: 86.9,
    dayChangePct: 0.35,
    volatility: 0.011,
    returnsByTimeframe: { "1W": 0.8, "1M": 2.1, "1Y": 8.4, "5Y": 21 },
  },
  {
    id: "deloitte",
    name: "Monitor Deloitte",
    parentNote: "Deloitte Global Partnership",
    kind: "partnership",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Partnership · Est. CAD",
    sector: "Strategy Consulting",
    valuationCad: 110e9,
    milestones: partnershipMilestones([84, 92, 98, 104, 110], "Estimated enterprise value from global consulting revenue multiple"),
  },
  {
    id: "doordash",
    name: "DoorDash",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "DASH",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ 100",
    sector: "Local Commerce",
    valuationCad: roundBillionsCad(76),
    priceCad: usd(182.0),
    dayChangePct: 1.12,
    volatility: 0.022,
    returnsByTimeframe: { "1W": 2.9, "1M": 8.3, "1Y": 46.2, "5Y": 31 },
  },
  {
    id: "capital-one",
    name: "Capital One",
    kind: "public",
    exchange: "NYSE",
    ticker: "COF",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · S&P 500",
    sector: "Consumer Banking & Tech",
    valuationCad: roundBillionsCad(70),
    priceCad: usd(184.4),
    dayChangePct: 0.78,
    volatility: 0.016,
    returnsByTimeframe: { "1W": 1.8, "1M": 6.4, "1Y": 33.7, "5Y": 74 },
  },
  {
    id: "pwc",
    name: "PwC",
    kind: "partnership",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Partnership · Est. CAD",
    sector: "Advisory & Cloud Consulting",
    valuationCad: 92e9,
    milestones: partnershipMilestones([74, 79, 84, 88, 92], "Estimated partnership value from advisory & assurance scale"),
  },
  {
    id: "cibc",
    name: "CIBC",
    kind: "public",
    exchange: "TSX",
    ticker: "CM.TO",
    nativeCurrency: "CAD",
    stageOrIndex: "TSX 60 · Native CAD",
    sector: "Banking & Capital Markets",
    valuationCad: 87.2e9,
    priceCad: 92.3,
    dayChangePct: 0.51,
    volatility: 0.011,
    returnsByTimeframe: { "1W": 1.3, "1M": 4.9, "1Y": 39.2, "5Y": 62 },
  },
  {
    id: "ey",
    name: "EY",
    kind: "partnership",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Partnership · Est. CAD",
    sector: "Technology Consulting",
    valuationCad: 85e9,
    milestones: partnershipMilestones([68, 73, 77, 81, 85], "Estimated partnership value from global advisory revenue"),
  },
  {
    id: "manulife",
    name: "Manulife",
    kind: "public",
    exchange: "TSX",
    ticker: "MFC.TO",
    nativeCurrency: "CAD",
    stageOrIndex: "TSX 60 · Native CAD",
    sector: "Insurance & Wealth",
    valuationCad: 78.4e9,
    priceCad: 44.85,
    dayChangePct: 0.44,
    volatility: 0.01,
    returnsByTimeframe: { "1W": 1.0, "1M": 3.8, "1Y": 34.5, "5Y": 88 },
  },
  {
    id: "kpmg",
    name: "KPMG",
    kind: "partnership",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Partnership · Est. CAD",
    sector: "Risk & Digital Advisory",
    valuationCad: 64e9,
    milestones: partnershipMilestones([51, 55, 58, 61, 64], "Estimated partnership value from global audit & advisory scale"),
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    kind: "public",
    exchange: "NYSE",
    ticker: "NET",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · Large Cap",
    sector: "Edge Cloud & Security",
    valuationCad: roundBillionsCad(39.8),
    priceCad: usd(115.8),
    dayChangePct: 1.44,
    volatility: 0.024,
    returnsByTimeframe: { "1W": 3.2, "1M": 9.1, "1Y": 41.2, "5Y": 48 },
  },
  {
    id: "roblox",
    name: "Roblox",
    kind: "public",
    exchange: "NYSE",
    ticker: "RBLX",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · Mid-Large Cap",
    sector: "Interactive 3D Platforms",
    valuationCad: roundBillionsCad(39.4),
    priceCad: usd(60.35),
    dayChangePct: -0.72,
    volatility: 0.025,
    returnsByTimeframe: { "1W": -1.5, "1M": 4.4, "1Y": 31.8, "5Y": -12 },
  },
  {
    id: "mckinsey",
    name: "McKinsey & Company",
    kind: "partnership",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Partnership · Est. CAD",
    sector: "Management Consulting",
    valuationCad: 49e9,
    milestones: partnershipMilestones([38, 41, 44, 47, 49], "Estimated partnership value based on consulting revenue multiple"),
  },
  {
    id: "burger-king",
    name: "Burger King",
    parentNote: "Restaurant Brands International",
    kind: "public",
    exchange: "TSX",
    ticker: "QSR.TO",
    nativeCurrency: "CAD",
    stageOrIndex: "TSX 60 · Native CAD",
    sector: "Consumer & Digital QSR",
    valuationCad: 43.8e9,
    priceCad: 96.4,
    dayChangePct: -0.22,
    volatility: 0.01,
    returnsByTimeframe: { "1W": -0.4, "1M": 1.8, "1Y": 6.4, "5Y": 29 },
  },
  {
    id: "bcg",
    name: "Boston Consulting Group",
    kind: "partnership",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Partnership · Est. CAD",
    sector: "Strategy Consulting",
    valuationCad: 42e9,
    milestones: partnershipMilestones([31, 34, 37, 39.5, 42], "Estimated partnership value based on annual revenue scale"),
  },
  {
    id: "bell",
    name: "Bell",
    parentNote: "BCE Inc.",
    kind: "public",
    exchange: "TSX",
    ticker: "BCE.TO",
    nativeCurrency: "CAD",
    stageOrIndex: "TSX 60 · Native CAD",
    sector: "Telecom & AI Media",
    valuationCad: 34.5e9,
    priceCad: 37.8,
    dayChangePct: -0.34,
    volatility: 0.009,
    returnsByTimeframe: { "1W": -0.9, "1M": -2.4, "1Y": -14.2, "5Y": -31 },
  },
  {
    id: "instacart",
    name: "Instacart",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "CART",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · Mid Cap",
    sector: "Grocery Marketplace",
    valuationCad: roundBillionsCad(11.6),
    priceCad: usd(44.35),
    dayChangePct: 0.85,
    volatility: 0.021,
    returnsByTimeframe: { "1W": 2.4, "1M": 5.9, "1Y": 29.5, "5Y": 42 },
  },
  {
    id: "crusoe",
    name: "Crusoe",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series D",
    sector: "AI Cloud & Energy",
    valuationCad: roundBillionsCad(10.0),
    milestones: [
      { date: "2022-04-01", label: "Series C", valueCad: roundBillionsCad(1.75), note: "Clean compute infrastructure expansion" },
      { date: "2024-12-01", label: "Series D", valueCad: roundBillionsCad(2.8), note: "AI factory buildout round" },
      { date: "2025-10-01", label: "Series E", valueCad: roundBillionsCad(10.0), note: "Hyperscale AI data center valuation" },
    ],
  },
  {
    id: "falconx",
    name: "FalconX",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series D",
    sector: "Digital Asset Prime Brokerage",
    valuationCad: roundBillionsCad(8.0),
    milestones: [
      { date: "2021-03-01", label: "Series B", valueCad: roundMillionsCad(675), note: "Institutional prime brokerage growth" },
      { date: "2021-08-01", label: "Series C", valueCad: roundBillionsCad(3.75), note: "Tiger Global & Altimeter round" },
      { date: "2022-06-01", label: "Series D", valueCad: roundBillionsCad(8.0), note: "GIC & B Capital led round" },
    ],
  },
  {
    id: "wealthsimple",
    name: "Wealthsimple",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private · Growth CAD",
    sector: "Canadian Fintech",
    valuationCad: 10e9,
    milestones: [
      { date: "2021-05-01", label: "2021 Round", valueCad: 5.0e9, note: "CAD growth equity round" },
      { date: "2024-10-01", label: "Secondary", valueCad: 5.0e9, note: "Power Corp mark & secondary" },
      { date: "2025-10-01", label: "2025 Growth", valueCad: 10.0e9, note: "Latest CAD unicorn valuation mark" },
    ],
  },
  {
    id: "cohere",
    name: "Cohere",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series D+",
    sector: "Enterprise Foundation Models",
    valuationCad: roundBillionsCad(6.8),
    milestones: [
      { date: "2022-02-01", label: "Series B", valueCad: roundMillionsCad(500), note: "Enterprise NLP platform" },
      { date: "2023-06-01", label: "Series C", valueCad: roundBillionsCad(2.2), note: "Nvidia & Oracle strategic round" },
      { date: "2024-07-01", label: "Series D", valueCad: roundBillionsCad(5.5), note: "Canadian sovereign & PSP round" },
      { date: "2025-08-01", label: "Growth Ext.", valueCad: roundBillionsCad(6.8), note: "Enterprise AI expansion round" },
    ],
  },
  {
    id: "lyft",
    name: "Lyft",
    kind: "public",
    exchange: "NASDAQ",
    ticker: "LYFT",
    nativeCurrency: "USD",
    stageOrIndex: "NASDAQ · Mid Cap",
    sector: "Mobility Platforms",
    valuationCad: roundBillionsCad(6.6),
    priceCad: usd(16.25),
    dayChangePct: -0.91,
    volatility: 0.024,
    returnsByTimeframe: { "1W": -1.8, "1M": 4.2, "1Y": 12.6, "5Y": -58 },
  },
  {
    id: "commure",
    name: "Commure",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Growth",
    sector: "Healthcare AI Software",
    valuationCad: roundBillionsCad(6.0),
    milestones: [
      { date: "2021-09-01", label: "Series C", valueCad: roundBillionsCad(3.5), note: "Health system software scaleup" },
      { date: "2023-10-01", label: "Athelas Merger", valueCad: roundBillionsCad(6.0), note: "Combined healthcare AI platform" },
    ],
  },
  {
    id: "patreon",
    name: "Patreon",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series F",
    sector: "Creator Economy",
    valuationCad: roundBillionsCad(4.0),
    milestones: [
      { date: "2019-07-01", label: "Series D", valueCad: roundMillionsCad(900), note: "Creator membership expansion" },
      { date: "2020-09-01", label: "Series E", valueCad: roundBillionsCad(1.2), note: "Thrive Capital growth round" },
      { date: "2021-04-01", label: "Series F", valueCad: roundBillionsCad(4.0), note: "Tiger Global led Series F" },
    ],
  },
  {
    id: "aurora-solar",
    name: "Aurora Solar",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series D",
    sector: "Clean Energy SaaS",
    valuationCad: roundBillionsCad(4.0),
    milestones: [
      { date: "2020-11-01", label: "Series B", valueCad: roundMillionsCad(380), note: "Iconiq Growth round" },
      { date: "2021-05-01", label: "Series C", valueCad: roundBillionsCad(2.0), note: "Coatue led solar design platform" },
      { date: "2022-02-01", label: "Series D", valueCad: roundBillionsCad(4.0), note: "Coatue & Energize Ventures" },
    ],
  },
  {
    id: "pjt-partners",
    name: "PJT Partners",
    kind: "public",
    exchange: "NYSE",
    ticker: "PJT",
    nativeCurrency: "USD",
    stageOrIndex: "NYSE · Small-Mid Cap",
    sector: "Advisory & Restructuring",
    valuationCad: roundBillionsCad(3.9),
    priceCad: usd(160.0),
    dayChangePct: 0.72,
    volatility: 0.015,
    returnsByTimeframe: { "1W": 1.8, "1M": 5.4, "1Y": 44.1, "5Y": 116 },
  },
  {
    id: "stackadapt",
    name: "StackAdapt",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Growth",
    sector: "Programmatic AdTech",
    valuationCad: roundBillionsCad(2.5),
    milestones: [
      { date: "2022-10-01", label: "Growth Equity", valueCad: roundBillionsCad(1.2), note: "Summit Partners minority investment" },
      { date: "2025-02-01", label: "Series Growth", valueCad: roundBillionsCad(2.5), note: "Teachers' Venture Growth led round" },
    ],
  },
  {
    id: "ipsos",
    name: "Ipsos",
    kind: "public",
    exchange: "EURONEXT",
    ticker: "IPS.PA",
    nativeCurrency: "EUR",
    stageOrIndex: "Euronext Paris · SBF 120",
    sector: "Market Intelligence",
    valuationCad: roundBillionsCad(2.2),
    priceCad: eur(47.4),
    dayChangePct: 0.18,
    volatility: 0.012,
    returnsByTimeframe: { "1W": 0.4, "1M": 1.6, "1Y": -6.8, "5Y": 64 },
  },
  {
    id: "coda",
    name: "Coda",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series D / M&A",
    sector: "Collaborative Docs & AI",
    valuationCad: roundBillionsCad(1.4),
    milestones: [
      { date: "2020-07-01", label: "Series C", valueCad: roundMillionsCad(636), note: "Khosla & Greylock" },
      { date: "2021-07-01", label: "Series D", valueCad: roundBillionsCad(1.4), note: "Ontario Teachers' led round" },
      { date: "2024-12-01", label: "Grammarly Deal", valueCad: roundBillionsCad(1.4), note: "Strategic merger valuation mark" },
    ],
  },
  {
    id: "statsig",
    name: "Statsig",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series C / M&A",
    sector: "Product Experimentation",
    valuationCad: roundBillionsCad(1.1),
    milestones: [
      { date: "2021-09-01", label: "Series A", valueCad: roundMillionsCad(80), note: "Sequoia Capital seed/A scaleup" },
      { date: "2022-04-01", label: "Series B", valueCad: roundMillionsCad(400), note: "Madrona & Sequoia" },
      { date: "2025-05-01", label: "Series C", valueCad: roundBillionsCad(1.1), note: "ICONIQ Growth & OpenAI ecosystem" },
    ],
  },
  {
    id: "super-com",
    name: "Super.com",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series C",
    sector: "Consumer Fintech & Savings",
    valuationCad: roundMillionsCad(800),
    milestones: [
      { date: "2021-05-01", label: "Series B", valueCad: roundMillionsCad(380), note: "Snapcommerce growth round" },
      { date: "2023-03-01", label: "Series C", valueCad: roundMillionsCad(800), note: "Inovia Capital & consumer suite" },
    ],
  },
  {
    id: "mark43",
    name: "Mark43",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series E",
    sector: "Public Safety Cloud",
    valuationCad: roundMillionsCad(500),
    milestones: [
      { date: "2018-04-01", label: "Series C", valueCad: roundMillionsCad(180), note: "GovTech SaaS rollout" },
      { date: "2021-10-01", label: "Series E", valueCad: roundMillionsCad(500), note: "General Catalyst & Spark Capital" },
    ],
  },
  {
    id: "netic",
    name: "Netic",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series B",
    sector: "Applied AI Systems",
    valuationCad: roundMillionsCad(450),
    milestones: [
      { date: "2023-11-01", label: "Seed", valueCad: roundMillionsCad(55), note: "Founders Fund initial backing" },
      { date: "2025-04-01", label: "Series A/B", valueCad: roundMillionsCad(450), note: "Enterprise automation expansion" },
    ],
  },
  {
    id: "scene-plus",
    name: "Scene+",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private JV · Est. CAD",
    sector: "Canadian Loyalty Platform",
    valuationCad: 450e6,
    milestones: [
      { date: "2021-12-01", label: "JV Launch", valueCad: 300e6, note: "Scotiabank & Cineplex merger" },
      { date: "2023-06-01", label: "Empire Entry", valueCad: 410e6, note: "Sobeys / Empire national rollout" },
      { date: "2025-06-01", label: "2025 Est.", valueCad: 450e6, note: "Estimated Canadian loyalty JV mark" },
    ],
  },
  {
    id: "konrad",
    name: "Konrad",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private · Est. CAD",
    sector: "Digital Product Consultancy",
    valuationCad: 350e6,
    milestones: [
      { date: "2022-01-01", label: "2022 Est.", valueCad: 260e6, note: "Estimated studio valuation" },
      { date: "2024-01-01", label: "2024 Est.", valueCad: 310e6, note: "Enterprise design & engineering growth" },
      { date: "2026-01-01", label: "2026 Est.", valueCad: 350e6, note: "Estimated private consultancy mark" },
    ],
  },
  {
    id: "safetywing",
    name: "SafetyWing",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Series B",
    sector: "Global Remote Benefits",
    valuationCad: roundMillionsCad(230),
    milestones: [
      { date: "2020-07-01", label: "Series A", valueCad: roundMillionsCad(45), note: "Remote team insurance launch" },
      { date: "2022-04-01", label: "Series B", valueCad: roundMillionsCad(230), note: "Coatue led global benefits round" },
    ],
  },
  {
    id: "loop-financial",
    name: "Loop Financial",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private · Series A",
    sector: "Cross-Border Banking",
    valuationCad: 140e6,
    milestones: [
      { date: "2022-05-01", label: "Seed", valueCad: 28e6, note: "Canadian SMB banking launch" },
      { date: "2024-09-01", label: "Series A", valueCad: 140e6, note: "Estimated Series A valuation" },
    ],
  },
  {
    id: "isaac-operations",
    name: "Isaac Operations",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private · Est. CAD",
    sector: "Operations Consulting",
    valuationCad: 120e6,
    milestones: [
      { date: "2022-01-01", label: "2022 Est.", valueCad: 85e6, note: "Estimated mid-market advisory value" },
      { date: "2025-01-01", label: "2025 Est.", valueCad: 120e6, note: "North American industrial ops growth" },
    ],
  },
  {
    id: "electric-mind",
    name: "Electric Mind",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private · Est. CAD",
    sector: "Enterprise Engineering",
    valuationCad: 95e6,
    milestones: [
      { date: "2022-01-01", label: "2022 Est.", valueCad: 68e6, note: "Estimated digital engineering mark" },
      { date: "2025-01-01", label: "2025 Est.", valueCad: 95e6, note: "Estimated private consultancy mark" },
    ],
  },
  {
    id: "guild-ai",
    name: "Guild AI",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Seed / Series A Est.",
    sector: "AI Workflow Infrastructure",
    valuationCad: roundMillionsCad(46),
    milestones: [
      { date: "2023-06-01", label: "Pre-Seed", valueCad: roundMillionsCad(12), note: "Initial developer platform" },
      { date: "2025-04-01", label: "Seed / A Est.", valueCad: roundMillionsCad(46), note: "Estimated agentic tooling valuation" },
    ],
  },
  {
    id: "ensue-o1labs",
    name: "ensue, o1Labs",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Seed Est.",
    sector: "Applied AI Labs",
    valuationCad: roundMillionsCad(39),
    milestones: [
      { date: "2023-08-01", label: "Pre-Seed", valueCad: roundMillionsCad(10), note: "Founding research & product lab" },
      { date: "2025-05-01", label: "Seed Est.", valueCad: roundMillionsCad(39), note: "Estimated early-stage valuation" },
    ],
  },
  {
    id: "constellation-data-labs",
    name: "Constellation Data Labs",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Seed Est.",
    sector: "Data Infrastructure",
    valuationCad: roundMillionsCad(32),
    milestones: [
      { date: "2022-06-01", label: "Seed", valueCad: roundMillionsCad(16), note: "Data engineering seed round" },
      { date: "2025-01-01", label: "2025 Est.", valueCad: roundMillionsCad(32), note: "Estimated private growth mark" },
    ],
  },
  {
    id: "contrario",
    name: "Contrario",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "USD",
    stageOrIndex: "Private · Seed Est.",
    sector: "AI Talent & Recruiting",
    valuationCad: roundMillionsCad(30),
    milestones: [
      { date: "2024-02-01", label: "Seed", valueCad: roundMillionsCad(14), note: "Initial venture round" },
      { date: "2025-08-01", label: "Seed+ Est.", valueCad: roundMillionsCad(30), note: "Estimated startup valuation" },
    ],
  },
  {
    id: "kiyoko-beauty",
    name: "Kiyoko Beauty",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private · Est. CAD",
    sector: "E-Commerce Retail",
    valuationCad: 35e6,
    milestones: [
      { date: "2023-01-01", label: "2023 Est.", valueCad: 18e6, note: "Canadian DTC beauty expansion" },
      { date: "2025-06-01", label: "2025 Est.", valueCad: 35e6, note: "Estimated private retail valuation" },
    ],
  },
  {
    id: "interlude-studio",
    name: "Interlude Studio",
    kind: "private",
    exchange: "PRIVATE",
    nativeCurrency: "CAD",
    stageOrIndex: "Private · Est. CAD",
    sector: "Product Design Studio",
    valuationCad: 28e6,
    milestones: [
      { date: "2023-01-01", label: "2023 Est.", valueCad: 19e6, note: "Boutique digital product studio" },
      { date: "2025-06-01", label: "2025 Est.", valueCad: 28e6, note: "Estimated studio valuation" },
    ],
  },
];

function seedFromId(id: string) {
  let hash = 2166136261;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function nextRandom(state: number) {
  const updated = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return [updated, updated / 4294967296] as const;
}

function generateSeriesPoints(
  id: string,
  timeframe: PublicTimeframe,
  endValue: number,
  returnPct: number,
  volatility: number,
  labels: readonly { label: string; timestamp: string }[],
): readonly ChartPoint[] {
  const startValue = endValue / (1 + returnPct / 100);
  const count = labels.length;
  let rng = seedFromId(`${id}:${timeframe}`);
  const offsets: number[] = [0];

  for (let index = 1; index < count; index += 1) {
    let rand = 0.5;
    [rng, rand] = nextRandom(rng);
    const wave = Math.sin((index / count) * Math.PI * 3.1 + (seedFromId(id) % 5)) * volatility * 0.42;
    const step = (rand - 0.48) * volatility + wave;
    offsets.push(offsets[index - 1] + step);
  }

  const endOffset = offsets[count - 1] || 0;
  return labels.map((meta, index) => {
    const progress = count === 1 ? 1 : index / (count - 1);
    const bridgeNoise = offsets[index] - progress * endOffset;
    const trendValue = startValue + (endValue - startValue) * progress;
    const value = Math.max(1, trendValue * (1 + bridgeNoise));
    return {
      label: meta.label,
      timestamp: meta.timestamp,
      valueCad: Math.round(value * 100) / 100,
    };
  });
}

function buildIntradayLabels() {
  const labels: { label: string; timestamp: string }[] = [];
  for (let step = 0; step <= 26; step += 1) {
    const totalMinutes = 9 * 60 + 30 + step * 15;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const period = hours >= 12 ? "PM" : "AM";
    const displayHour = hours > 12 ? hours - 12 : hours;
    const padded = String(minutes).padStart(2, "0");
    labels.push({
      label: step % 8 === 0 || step === 26 ? `${displayHour}:${padded}` : "",
      timestamp: `${displayHour}:${padded} ${period} ET`,
    });
  }
  return labels;
}

const TIMEFRAME_LABELS: Readonly<Record<PublicTimeframe, readonly { label: string; timestamp: string }[]>> = {
  "1D": buildIntradayLabels(),
  "1W": [
    { label: "Mon", timestamp: "Mon · Open" },
    { label: "", timestamp: "Mon · Close" },
    { label: "Tue", timestamp: "Tue · Open" },
    { label: "", timestamp: "Tue · Close" },
    { label: "Wed", timestamp: "Wed · Open" },
    { label: "", timestamp: "Wed · Close" },
    { label: "Thu", timestamp: "Thu · Open" },
    { label: "", timestamp: "Thu · Close" },
    { label: "Fri", timestamp: "Fri · Open" },
    { label: "Now", timestamp: "Fri · Live" },
  ],
  "1M": Array.from({ length: 22 }, (_, index) => ({
    label: index === 0 ? "1M ago" : index === 10 ? "2W" : index === 21 ? "Today" : "",
    timestamp: `Trading day ${index + 1} of 22`,
  })),
  "1Y": [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ].map((month, index) => ({
    label: index % 3 === 0 || index === 11 ? month : "",
    timestamp: `${month} 2026`,
  })),
  "5Y": Array.from({ length: 21 }, (_, index) => {
    const year = 2022 + Math.floor(index / 4);
    const quarter = (index % 4) + 1;
    return {
      label: index % 4 === 0 ? `${year}` : "",
      timestamp: `Q${quarter} ${year}`,
    };
  }),
};

function buildPublicSeries(entry: CompanyCatalogEntry): Readonly<Record<PublicTimeframe, readonly ChartPoint[]>> {
  const price = entry.priceCad ?? 100;
  const dayPct = entry.dayChangePct ?? 0.5;
  const vol = entry.volatility ?? 0.015;
  const returns = entry.returnsByTimeframe ?? { "1W": 1.2, "1M": 4.0, "1Y": 18.0, "5Y": 60.0 };

  return {
    "1D": generateSeriesPoints(entry.id, "1D", price, dayPct, vol * 0.35, TIMEFRAME_LABELS["1D"]),
    "1W": generateSeriesPoints(entry.id, "1W", price, returns["1W"], vol * 0.65, TIMEFRAME_LABELS["1W"]),
    "1M": generateSeriesPoints(entry.id, "1M", price, returns["1M"], vol * 0.95, TIMEFRAME_LABELS["1M"]),
    "1Y": generateSeriesPoints(entry.id, "1Y", price, returns["1Y"], vol * 1.45, TIMEFRAME_LABELS["1Y"]),
    "5Y": generateSeriesPoints(entry.id, "5Y", price, returns["5Y"], vol * 2.1, TIMEFRAME_LABELS["5Y"]),
  };
}

export function getPrivateSeriesForTimeframe(
  milestones: readonly ValuationMilestone[],
  timeframe: PrivateTimeframe,
): readonly ChartPoint[] {
  if (!milestones.length) return [];

  const sorted = [...milestones].sort((left, right) => left.date.localeCompare(right.date));
  const latestYear = Number(sorted[sorted.length - 1].date.slice(0, 4)) || 2026;
  const cutoffYear = timeframe === "1Y" ? latestYear - 1 : timeframe === "3Y" ? latestYear - 3 : 0;

  const inside = sorted.filter((milestone) => Number(milestone.date.slice(0, 4)) >= cutoffYear);
  const prior = sorted.filter((milestone) => Number(milestone.date.slice(0, 4)) < cutoffYear);

  const selected =
    prior.length > 0 && cutoffYear > 0
      ? [{ ...prior[prior.length - 1], label: `${cutoffYear} Base` }, ...inside]
      : inside.length > 0
        ? inside
        : [sorted[sorted.length - 1]];

  if (selected.length === 1) {
    const only = selected[0];
    return [
      { label: only.date.slice(0, 4), timestamp: `${only.label} (${only.date.slice(0, 4)})`, valueCad: only.valueCad, note: only.note },
      { label: "Current", timestamp: `${only.label} · Current mark`, valueCad: only.valueCad, note: only.note },
    ];
  }

  return selected.map((milestone) => ({
    label: milestone.label,
    timestamp: `${milestone.label} (${milestone.date.slice(0, 4)})`,
    valueCad: milestone.valueCad,
    note: milestone.note,
  }));
}

function parseDescriptionPlacement(description?: string) {
  const trimmed = (description ?? "").trim();
  if (!trimmed) return { role: "", company: "" };

  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex === -1) {
    return { role: "", company: trimmed };
  }

  return {
    role: trimmed.slice(0, atIndex).trim(),
    company: trimmed.slice(atIndex + 1).trim(),
  };
}

function resolveCanonicalCompanyId(rawCompany: string): string | null | undefined {
  const normalized = rawCompany.trim().replace(/\s+/g, " ").toLowerCase();
  if (!normalized) return null;
  if (normalized in COMPANY_KEY_ALIASES) {
    return COMPANY_KEY_ALIASES[normalized];
  }
  return undefined;
}

function addPlacementToCompany(
  placementsByCompany: Map<string, Map<string, PlacedAlum>>,
  companyId: string,
  alum: PlacedAlum,
) {
  const existing = placementsByCompany.get(companyId) ?? new Map<string, PlacedAlum>();
  const personKey = alum.linkedin?.toLowerCase() || alum.name.toLowerCase();

  if (!existing.has(personKey)) {
    existing.set(personKey, alum);
  }
  placementsByCompany.set(companyId, existing);
}

export function buildMarketDataset(csvAlumni: readonly AlumniProfile[]): MarketDataset {
  const placementsByCompany = new Map<string, Map<string, PlacedAlum>>();
  let excludedCount = 0;

  for (const [cohort, members] of Object.entries(COHORT_ROSTERS)) {
    for (const member of members) {
      const parsed = parseDescriptionPlacement(member.description);
      const resolvedId = resolveCanonicalCompanyId(parsed.company);
      if (!resolvedId) {
        excludedCount += 1;
        continue;
      }

      const imageSrc =
        typeof member.image === "string" ? member.image : member.image?.src;

      addPlacementToCompany(placementsByCompany, resolvedId, {
        id: `${cohort}:${member.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: member.name,
        role: parsed.role || member.title,
        cohort,
        linkedin: safeLinkedInUrl(member.linkedin ?? "") || undefined,
        image: imageSrc,
      });
    }
  }

  for (const profile of csvAlumni) {
    const resolvedId = resolveCanonicalCompanyId(profile.company);
    if (!resolvedId) {
      excludedCount += 1;
      continue;
    }

    const name = getAlumniName(profile);
    addPlacementToCompany(placementsByCompany, resolvedId, {
      id: profile.id,
      name,
      role: profile.jobPosition || profile.role || "Executive",
      cohort: profile.cohorts.join(", ") || profile.yearOnITC,
      linkedin: safeLinkedInUrl(profile.linkedin) || undefined,
      image: getAlumniHeadshot(profile) ?? undefined,
    });
  }

  const companies: TrackedCompany[] = COMPANY_CATALOG.flatMap((entry) => {
    const alumniMap = placementsByCompany.get(entry.id);
    if (!alumniMap || alumniMap.size === 0) return [];

    const alumni = Array.from(alumniMap.values()).sort((left, right) =>
      right.cohort.localeCompare(left.cohort) || left.name.localeCompare(right.name),
    );
    const milestones = entry.milestones ?? [];
    const currentPriceCad =
      entry.kind === "public"
        ? entry.priceCad ?? 100
        : milestones[milestones.length - 1]?.valueCad ?? entry.valuationCad;

    return [
      {
        id: entry.id,
        name: entry.name,
        parentNote: entry.parentNote,
        kind: entry.kind,
        exchange: entry.exchange,
        ticker: entry.ticker,
        nativeCurrency: entry.nativeCurrency,
        stageOrIndex: entry.stageOrIndex,
        sector: entry.sector,
        logoPath: getCompanyLogo(entry.name) ?? getCompanyLogo(entry.id),
        valuationCad: entry.valuationCad,
        currentPriceCad,
        dayChangePct: entry.dayChangePct ?? 0,
        publicSeries:
          entry.kind === "public"
            ? buildPublicSeries(entry)
            : { "1D": [], "1W": [], "1M": [], "1Y": [], "5Y": [] },
        milestones,
        alumni,
      },
    ];
  }).sort((left, right) => right.valuationCad - left.valuationCad || left.name.localeCompare(right.name));

  return { companies, excludedCount };
}

export function formatCadPrice(value: number): string {
  return `C$${value.toLocaleString("en-CA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompactCad(value: number): string {
  if (value >= 1e12) return `C$${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `C$${(value / 1e9).toFixed(value >= 100e9 ? 0 : 1)}B`;
  if (value >= 1e6) return `C$${(value / 1e6).toFixed(0)}M`;
  return formatCadPrice(value);
}

export function formatSignedPct(pct: number): string {
  const prefix = pct > 0 ? "+" : "";
  return `${prefix}${pct.toFixed(2)}%`;
}

export function formatSignedCad(delta: number): string {
  const abs = formatCadPrice(Math.abs(delta));
  if (delta > 0) return `+${abs}`;
  if (delta < 0) return `-${abs}`;
  return abs;
}

export function getPrivateGrowthPct(series: readonly ChartPoint[]): number {
  if (series.length < 2) return 0;
  const start = series[0].valueCad;
  const end = series[series.length - 1].valueCad;
  if (!start) return 0;
  return ((end - start) / start) * 100;
}
