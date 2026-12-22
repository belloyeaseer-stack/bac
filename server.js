require("dotenv").config();
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");

const app = express();
app.set("trust proxy", true);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(express.json({ limit: "6mb" }));

// =============================================================================
// 60 WORLD CURRENCIES & LIVE FX ENGINE (Auto-syncs live rates every 60 mins)
// =============================================================================
const CURRENCIES_LIST = [{"code": "USD", "symbol": "$", "name": "US Dollar", "rate": 1.0}, {"code": "EUR", "symbol": "\u20ac", "name": "Euro", "rate": 0.9132}, {"code": "GBP", "symbol": "\u00a3", "name": "British Pound", "rate": 0.785}, {"code": "NGN", "symbol": "\u20a6", "name": "Nigerian Naira", "rate": 1362.38}, {"code": "CAD", "symbol": "C$", "name": "Canadian Dollar", "rate": 1.39}, {"code": "AUD", "symbol": "A$", "name": "Australian Dollar", "rate": 1.53}, {"code": "JPY", "symbol": "\u00a5", "name": "Japanese Yen", "rate": 152.4}, {"code": "CHF", "symbol": "CHF ", "name": "Swiss Franc", "rate": 0.88}, {"code": "CNY", "symbol": "\u00a5", "name": "Chinese Yuan", "rate": 7.22}, {"code": "INR", "symbol": "\u20b9", "name": "Indian Rupee", "rate": 84.5}, {"code": "AED", "symbol": "\u062f.\u0625 ", "name": "UAE Dirham", "rate": 3.6725}, {"code": "SAR", "symbol": "\ufdfc ", "name": "Saudi Riyal", "rate": 3.75}, {"code": "QAR", "symbol": "QR ", "name": "Qatari Riyal", "rate": 3.64}, {"code": "KWD", "symbol": "KD ", "name": "Kuwaiti Dinar", "rate": 0.307}, {"code": "BHD", "symbol": "BD ", "name": "Bahraini Dinar", "rate": 0.376}, {"code": "OMR", "symbol": "RO ", "name": "Omani Rial", "rate": 0.385}, {"code": "JOD", "symbol": "JD ", "name": "Jordanian Dinar", "rate": 0.709}, {"code": "ZAR", "symbol": "R", "name": "South African Rand", "rate": 18.1}, {"code": "GHS", "symbol": "\u20b5", "name": "Ghanaian Cedi", "rate": 15.6}, {"code": "KES", "symbol": "KSh ", "name": "Kenyan Shilling", "rate": 129.2}, {"code": "EGP", "symbol": "E\u00a3", "name": "Egyptian Pound", "rate": 49.4}, {"code": "MAD", "symbol": "MAD ", "name": "Moroccan Dirham", "rate": 9.95}, {"code": "TZS", "symbol": "TSh ", "name": "Tanzanian Shilling", "rate": 2660.0}, {"code": "UGX", "symbol": "USh ", "name": "Ugandan Shilling", "rate": 3690.0}, {"code": "XOF", "symbol": "CFA ", "name": "West African CFA Franc", "rate": 600.0}, {"code": "XAF", "symbol": "FCFA ", "name": "Central African CFA", "rate": 600.0}, {"code": "RWF", "symbol": "RF ", "name": "Rwandan Franc", "rate": 1375.0}, {"code": "ETB", "symbol": "Br ", "name": "Ethiopian Birr", "rate": 124.5}, {"code": "SGD", "symbol": "S$", "name": "Singapore Dollar", "rate": 1.34}, {"code": "HKD", "symbol": "HK$", "name": "Hong Kong Dollar", "rate": 7.78}, {"code": "KRW", "symbol": "\u20a9", "name": "South Korean Won", "rate": 1395.0}, {"code": "TWD", "symbol": "NT$", "name": "New Taiwan Dollar", "rate": 32.4}, {"code": "MYR", "symbol": "RM ", "name": "Malaysian Ringgit", "rate": 4.44}, {"code": "IDR", "symbol": "Rp ", "name": "Indonesian Rupiah", "rate": 15880.0}, {"code": "THB", "symbol": "\u0e3f", "name": "Thai Baht", "rate": 34.6}, {"code": "PHP", "symbol": "\u20b1", "name": "Philippine Peso", "rate": 58.6}, {"code": "VND", "symbol": "\u20ab", "name": "Vietnamese Dong", "rate": 25380.0}, {"code": "PKR", "symbol": "Rs ", "name": "Pakistani Rupee", "rate": 278.0}, {"code": "BDT", "symbol": "\u09f3", "name": "Bangladeshi Taka", "rate": 119.5}, {"code": "LKR", "symbol": "Rs ", "name": "Sri Lankan Rupee", "rate": 292.0}, {"code": "NZD", "symbol": "NZ$", "name": "New Zealand Dollar", "rate": 1.69}, {"code": "BRL", "symbol": "R$", "name": "Brazilian Real", "rate": 5.82}, {"code": "MXN", "symbol": "MX$", "name": "Mexican Peso", "rate": 20.3}, {"code": "ARS", "symbol": "AR$", "name": "Argentine Peso", "rate": 1005.0}, {"code": "CLP", "symbol": "CL$", "name": "Chilean Peso", "rate": 975.0}, {"code": "COP", "symbol": "CO$", "name": "Colombian Peso", "rate": 4380.0}, {"code": "PEN", "symbol": "S/ ", "name": "Peruvian Sol", "rate": 3.47}, {"code": "JMD", "symbol": "J$", "name": "Jamaican Dollar", "rate": 157.5}, {"code": "TTD", "symbol": "TT$", "name": "Trinidad Dollar", "rate": 6.78}, {"code": "BSD", "symbol": "B$", "name": "Bahamian Dollar", "rate": 1.0}, {"code": "TRY", "symbol": "\u20ba", "name": "Turkish Lira", "rate": 34.6}, {"code": "PLN", "symbol": "z\u0142 ", "name": "Polish Zloty", "rate": 4.08}, {"code": "SEK", "symbol": "kr ", "name": "Swedish Krona", "rate": 10.85}, {"code": "NOK", "symbol": "kr ", "name": "Norwegian Krone", "rate": 11.05}, {"code": "DKK", "symbol": "kr ", "name": "Danish Krone", "rate": 6.81}, {"code": "CZK", "symbol": "K\u010d ", "name": "Czech Koruna", "rate": 23.8}, {"code": "HUF", "symbol": "Ft ", "name": "Hungarian Forint", "rate": 388.0}, {"code": "RON", "symbol": "lei ", "name": "Romanian Leu", "rate": 4.54}, {"code": "ILS", "symbol": "\u20aa", "name": "Israeli New Shekel", "rate": 3.68}, {"code": "UAH", "symbol": "\u20b4", "name": "Ukrainian Hryvnia", "rate": 41.4}];
const CURRENCY_MAP = Object.fromEntries(CURRENCIES_LIST.map((c) => [c.code, c]));
const VALID_CURRENCY_CODES = new Set(CURRENCIES_LIST.map((c) => c.code));

let liveFxRates = Object.fromEntries(CURRENCIES_LIST.map((c) => [c.code, c.rate]));
let lastFxFetch = 0;

async function refreshLiveFxIfStale() {
  if (Date.now() - lastFxFetch < 60 * 60 * 1000) return;
  lastFxFetch = Date.now();
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4500);
    const r = await fetch("https://open.er-api.com/v6/latest/USD", { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return;
    const j = await r.json();
    if (j && j.rates) {
      CURRENCIES_LIST.forEach((c) => {
        if (c.code !== "USD" && Number(j.rates[c.code]) > 0) {
          liveFxRates[c.code] = Number(j.rates[c.code]);
        }
      });
    }
  } catch (_) { /* keep verified baseline rates */ }
}

function getFxRate(code) {
  const c = String(code || "USD").toUpperCase();
  if (c === "USD") return 1;
  const custom = DB?.settings?.customFxRates?.[c];
  if (custom && Number(custom) > 0) return Number(custom);
  if (c === "EUR" && DB?.settings?.usdToEurRate > 0) return Number(DB.settings.usdToEurRate);
  return Number(liveFxRates[c] || CURRENCY_MAP[c]?.rate || 1);
}

function getAllFxRates() {
  const out = {};
  CURRENCIES_LIST.forEach((c) => { out[c.code] = getFxRate(c.code); });
  return out;
}

function toUSD(amount, currency) {
  const r = getFxRate(currency);
  return Number((Number(amount || 0) / r).toFixed(4));
}

function fromUSD(amountUSD, currency) {
  const r = getFxRate(currency);
  return Number((Number(amountUSD || 0) * r).toFixed(2));
}

// =============================================================================
// REAL-TIME CRYPTO & INVESTMENT MARKET ENGINE (CoinGecko + Binance Live Fetch)
// Baseline fallbacks verified November 29, 2026
// =============================================================================
const CRYPTO_FALLBACK = [
  { id: "bitcoin",     symbol: "BTC",  name: "Bitcoin",  price: 59260.12, changePercent: -0.11 },
  { id: "ethereum",    symbol: "ETH",  name: "Ethereum", price: 1642.40,  changePercent: -0.22 },
  { id: "binancecoin", symbol: "BNB",  name: "BNB",      price: 550.02,   changePercent: 1.19  },
  { id: "solana",      symbol: "SOL",  name: "Solana",   price: 72.55,    changePercent: 2.38  },
  { id: "ripple",      symbol: "XRP",  name: "XRP",      price: 0.9345,   changePercent: -0.50 },
  { id: "dogecoin",    symbol: "DOGE", name: "Dogecoin", price: 0.0577,   changePercent: -1.12 }
];

const STOCK_AND_COMMODITY_CATALOG = [
  { symbol: "TSLA",  name: "Tesla Growth Equity",    category: "stock",     price: 400.00, changePercent: 5.22,  termDays: 14, termLabel: "14 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Growth",       desc: "High-conviction allocation in Tesla Inc. (NASDAQ: TSLA) covering autonomous mobility, grid energy storage, and robotics expansion." },
  { symbol: "NVDA",  name: "NVIDIA AI Compute",      category: "stock",     price: 150.49, changePercent: 0.80,  termDays: 14, termLabel: "14 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Growth",       desc: "Structured exposure to NVIDIA (NASDAQ: NVDA) global data-center GPUs and sovereign AI training clusters." },
  { symbol: "AAPL",  name: "Apple Blue-Chip Core",   category: "stock",     price: 358.54, changePercent: 0.83,  termDays: 30, termLabel: "30 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Core",         desc: "Institutional equity tranche in Apple Inc. (NASDAQ: AAPL) backed by recurring global hardware and services cash flows." },
  { symbol: "MSFT",  name: "Microsoft Cloud Note",   category: "stock",     price: 484.52, changePercent: -0.42, termDays: 30, termLabel: "30 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Core",         desc: "Managed exposure to Microsoft Corporation (NASDAQ: MSFT) enterprise cloud Azure and AI productivity infrastructure." },
  { symbol: "AMZN",  name: "Amazon AWS Reserve",     category: "stock",     price: 246.82, changePercent: 0.65,  termDays: 21, termLabel: "21 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Core Growth",  desc: "Direct equity note tracking Amazon.com (NASDAQ: AMZN) cloud infrastructure and global logistics expansion." },
  { symbol: "GOOGL", name: "Alphabet DeepMind Note", category: "stock",     price: 270.98, changePercent: -2.02, termDays: 21, termLabel: "21 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Core Growth",  desc: "Structured allocation in Alphabet Inc. (NASDAQ: GOOGL) spanning global search, YouTube, and DeepMind AI models." },
  { symbol: "META",  name: "Meta AI & Platforms",    category: "stock",     price: 560.84, changePercent: 0.44,  termDays: 21, termLabel: "21 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Growth",       desc: "High-margin digital advertising and open-weight AI infrastructure note tracking Meta Platforms (NASDAQ: META)." },
  { symbol: "SPY",   name: "S&P 500 Institutional",  category: "index",     price: 682.40, changePercent: 0.47,  termDays: 30, termLabel: "30 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Balanced",     desc: "Broad diversified basket tracking the 500 largest publicly traded U.S. corporations for steady institutional compounding." },
  { symbol: "XAU",   name: "Swiss Gold Bullion",     category: "commodity", price: 2715.50,changePercent: 0.32,  termDays: 30, termLabel: "30 Days Maturity",   payoutCycle: "Full Payout at Maturity", riskLevel: "Conservative", desc: "Allocated physical gold bullion reserve vaulted in Zurich, providing inflation-hedged fixed return yields." }
];

let tickerCache = { items: CRYPTO_FALLBACK.map((c) => ({ symbol: c.symbol, name: c.name, price: c.price, changePercent: c.changePercent })), source: "verified-baseline", updatedAt: new Date().toISOString(), ts: 0 };

async function fetchLiveCryptoTicker() {
  if (Date.now() - tickerCache.ts < 30 * 1000 && tickerCache.ts > 0) {
    return tickerCache;
  }

  // 1) Try CoinGecko public live API
  try {
    const ids = CRYPTO_FALLBACK.map((c) => c.id).join(",");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`, {
      headers: { Accept: "application/json", "User-Agent": "Capitaiora-API/9.0" },
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (res.ok) {
      const j = await res.json();
      const items = CRYPTO_FALLBACK.map((c) => {
        const entry = j[c.id];
        return {
          symbol: c.symbol,
          name: c.name,
          price: entry && Number(entry.usd) > 0 ? Number(entry.usd) : c.price,
          changePercent: entry && typeof entry.usd_24h_change === "number" ? Number(entry.usd_24h_change.toFixed(2)) : c.changePercent
        };
      });
      if (items[0].price > 0) {
        tickerCache = { items, source: "coingecko-live", updatedAt: new Date().toISOString(), ts: Date.now() };
        return tickerCache;
      }
    }
  } catch (_) {}

  // 2) Fallback to Binance public 24hr ticker API
  try {
    const pairs = JSON.stringify(["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT"]);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(pairs)}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const arr = await res.json();
      if (Array.isArray(arr) && arr.length) {
        const bySym = Object.fromEntries(arr.map((x) => [String(x.symbol).replace("USDT", ""), x]));
        const items = CRYPTO_FALLBACK.map((c) => {
          const hit = bySym[c.symbol];
          return {
            symbol: c.symbol,
            name: c.name,
            price: hit && Number(hit.lastPrice) > 0 ? Number(hit.lastPrice) : c.price,
            changePercent: hit ? Number(Number(hit.priceChangePercent || 0).toFixed(2)) : c.changePercent
          };
        });
        tickerCache = { items, source: "binance-live", updatedAt: new Date().toISOString(), ts: Date.now() };
        return tickerCache;
      }
    }
  } catch (_) {}

  // 3) Verified real-world fallback (no fake random jitter)
  tickerCache.ts = Date.now();
  tickerCache.updatedAt = new Date().toISOString();
  return tickerCache;
}

// =============================================================================
// PERSISTENT ATOMIC JSON STORAGE (Pure Local JSON Persistence — Zero External DB)
// =============================================================================
const DATA_DIR = process.env.DATA_DIR || "/data";

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DATA_FILE = path.join(DATA_DIR, "data.json");

function createDefaultStore() {
  return {
    users: [],
    transactions: [],
    loans: [],
    cards: [],
    investments: [],
    tickets: [],
    auditLogs: [],
    loginLogs: [],
    settings: {
      domesticBank: {
        bankName: "Capitaiora Reserve Bank N.A.",
        accountNumber: "",
        accountName: ""
      },
      cryptoWallets: {
        btc: "",
        eth: ""
      },
      fees: {
        transferPercent: 0.5,
        intlFlat: 25
      },
      defaultLoanInterest: 7.5,
      usdToEurRate: 0.9132,
      customFxRates: {},
      investmentConfig: {
        defaultBtcAddress: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
        defaultCurrency: "USD",
        returnMultiplier: 5,
        minInvestmentUSD: 200,
        stepIncrementUSD: 200
      },
      updatedAt: new Date().toISOString()
    }
  };
}

function loadStore() {
function loadStore() {
  if (!fs.existsSync(DATA_FILE)) {
    const init = createDefaultStore();
    saveStore(init);
    return init;
  }

  let parsed;

  try {
    parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8") || "{}");
  } catch (err) {
    console.error(
      "[Capitaiora JSON Store] Database read/parse failure:",
      err.message
    );

    throw new Error(
      "Database could not be loaded. Original data has been preserved."
    );
  }

  const def = createDefaultStore();

  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    loans: Array.isArray(parsed.loans) ? parsed.loans : [],
    cards: Array.isArray(parsed.cards) ? parsed.cards : [],
    investments: Array.isArray(parsed.investments) ? parsed.investments : [],
    tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
    auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    loginLogs: Array.isArray(parsed.loginLogs) ? parsed.loginLogs : [],
    settings: parsed.settings
      ? {
          ...def.settings,
          ...parsed.settings,
          investmentConfig: {
            ...def.settings.investmentConfig,
            ...(parsed.settings.investmentConfig || {})
          }
        }
      : def.settings
  };
}

function saveStore(data) {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, DATA_FILE);
}

const DB = loadStore();
function persist() { saveStore(DB); }

// =============================================================================
// GENERATORS & HELPERS
// =============================================================================
function newId() { return crypto.randomBytes(12).toString("hex"); }

function parseValidDate(input) {
  if (!input) return null;
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function generateReference(prefix) {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CAP-${prefix}-${y}${m}${d}-${rand}`;
}

function generateAccountNumber() {
  let num = `40${Array.from({ length: 8 }, () => crypto.randomInt(0, 10)).join("")}`;
  while (DB.users.some((u) => u.accountNumber === num)) {
    num = `40${Array.from({ length: 8 }, () => crypto.randomInt(0, 10)).join("")}`;
  }
  return num;
}

function generateCardNumber(tier = "standard") {
  const prefix = tier === "premium" ? "5498" : "4532";
  return `${prefix}${Array.from({ length: 12 }, () => crypto.randomInt(0, 10)).join("")}`;
}

function generateExpiry(yearsAhead = 4) {
  const now = new Date();
  return `${String(now.getUTCMonth() + 1).padStart(2, "0")}/${String((now.getUTCFullYear() + yearsAhead) % 100).padStart(2, "0")}`;
}

function generateCVV() { return String(crypto.randomInt(100, 1000)); }

function getClientMeta(req) {
  const fwd = req.headers["x-forwarded-for"];
  const ip = typeof fwd === "string" ? fwd.split(",")[0].trim() : req.ip || req.socket?.remoteAddress || "Unknown";
  const device = String(req.headers["user-agent"] || "Capitaiora App").slice(0, 160);
  return { ip, device, at: new Date().toISOString() };
}

function maskSsn(ssn) {
  const clean = String(ssn || "").replace(/[^0-9A-Za-z]/g, "");
  if (!clean) return "";
  return `•••-••-${clean.slice(-4)}`;
}

function ensureUserDepositFields(u) {
  if (!u.depositBank) {
    u.depositBank = {
      bankName: "Capitaiora Reserve Bank N.A.",
      accountName: u.fullName || "",
      accountNumber: u.accountNumber || "",
      routingNumber: "021000021",
      swiftCode: "CAPAUS33XXX"
    };
  }
  if (!u.cryptoWallets) {
    u.cryptoWallets = { btc: "", eth: "", usdt: "" };
  }
  if (!u.currency || !VALID_CURRENCY_CODES.has(u.currency)) {
    u.currency = "USD";
  }
  return u;
}

function safeUser(u) {
  if (!u) return null;
  ensureUserDepositFields(u);
  const { password, registeredPassword, transactionPin, registeredPin, resetToken, resetTokenExpires, ssn, ...rest } = u;
  return {
    ...rest,
    ssnMasked: maskSsn(ssn),
    hasSsn: Boolean(ssn),
    hasPin: Boolean(transactionPin || registeredPin)
  };
}

function adminUser(u) {
  if (!u) return null;
  ensureUserDepositFields(u);
  const { password, transactionPin, ...rest } = u;
  return {
    ...rest,
    hasPin: Boolean(transactionPin || u.registeredPin)
  };
}

function maskCardObj(c) {
  if (!c) return null;
  const last4 = c.cardNumber ? String(c.cardNumber).slice(-4) : "0000";
  return { ...c, cardNumber: `•••• •••• •••• ${last4}`, cvv: "•••" };
}

function userSummary(userId) {
  const u = DB.users.find((x) => x._id === userId);
  if (!u) return null;
  return { _id: u._id, fullName: u.fullName, email: u.email, phone: u.phone, accountNumber: u.accountNumber, avatar: u.avatar || "", currency: u.currency || "USD" };
}

function logAudit(action, targetType, targetId, userId = null, details = {}) {
  DB.auditLogs.unshift({
    _id: newId(),
    action,
    targetType,
    targetId: String(targetId),
    userId,
    adminId: "admin",
    details,
    createdAt: new Date().toISOString()
  });
  if (DB.auditLogs.length > 2500) DB.auditLogs = DB.auditLogs.slice(0, 2500);
}

function logLogin({ user = null, email, fullName = "", accountNumber = "", event, ip, device, note = "" }) {
  DB.loginLogs.unshift({
    _id: newId(),
    user,
    email: String(email || "").toLowerCase(),
    fullName,
    accountNumber,
    event,
    ip,
    device,
    note,
    createdAt: new Date().toISOString()
  });
  if (DB.loginLogs.length > 2500) DB.loginLogs = DB.loginLogs.slice(0, 2500);
}

// Multi-currency ledger updater: canonical balanceUSD + synced balanceEUR
function applyBalanceDelta(obj, amount, currency, direction) {
  const sign = direction >= 0 ? 1 : -1;
  const deltaUSD = toUSD(amount, currency);
  obj.balanceUSD = Number(Math.max(0, Number(obj.balanceUSD || 0) + sign * deltaUSD).toFixed(2));
  obj.balanceEUR = fromUSD(obj.balanceUSD, "EUR");
  obj.updatedAt = new Date().toISOString();
}

function createDualCardPair(user, status = "pending", reference = null) {
  const now = new Date().toISOString();
  const baseRef = reference || generateReference("CRD");
  const holder = String(user.fullName || "CAPITAIORA CLIENT").toUpperCase();

  const standardCard = {
    _id: newId(),
    user: user._id,
    reference: `${baseRef}-STD`,
    groupReference: baseRef,
    tier: "standard",
    cardLabel: "Capitaiora Standard Virtual",
    network: "VISA",
    cardholderName: holder,
    cardNumber: generateCardNumber("standard"),
    expiry: generateExpiry(4),
    cvv: generateCVV(),
    balanceUSD: 0,
    balanceEUR: 0,
    status,
    adminMessage: "",
    adminReason: "",
    createdAt: now,
    updatedAt: now
  };

  const premiumCard = {
    _id: newId(),
    user: user._id,
    reference: `${baseRef}-PRM`,
    groupReference: baseRef,
    tier: "premium",
    cardLabel: "Capitaiora Sovereign Black Reserve",
    network: "MASTERCARD",
    cardholderName: holder,
    cardNumber: generateCardNumber("premium"),
    expiry: generateExpiry(5),
    cvv: generateCVV(),
    balanceUSD: 0,
    balanceEUR: 0,
    status,
    adminMessage: "",
    adminReason: "",
    createdAt: now,
    updatedAt: now
  };

  DB.cards.unshift(premiumCard);
  DB.cards.unshift(standardCard);
  return [standardCard, premiumCard];
}

// =============================================================================
// JWT AUTH (6-MONTH AUTO-LOGOUT = 180 DAYS)
// =============================================================================
const JWT_SECRET = process.env.JWT_SECRET || "capitaiora_persistent_json_secret_v9";
const JWT_EXPIRES = process.env.JWT_EXPIRES || "180d";

function signToken(user) {
  return jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
    if (!token) return res.status(401).json({ message: "Authentication required." });
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = DB.users.find((u) => u._id === decoded.id);
    if (!user) return res.status(401).json({ message: "Account not found." });
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Account is suspended. Contact concierge support." });
    }
    ensureUserDepositFields(user);
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Session expired. Please sign in again." });
  }
}

function rejectIfFrozen(req, res, next) {
  if (req.user && req.user.status === "frozen") {
    return res.status(403).json({ message: "Your account is currently frozen. Outgoing transactions are temporarily disabled." });
  }
  next();
}

async function verifyTransactionPin(req, res, next) {
  try {
    if (!req.user.transactionPin && !req.user.registeredPin) {
      return res.status(400).json({ message: "Please set your 4-digit Transaction PIN before proceeding.", requirePinSetup: true });
    }
    const rawPin = String(req.body.pin || "").trim();
    if (!/^\d{4}$/.test(rawPin)) {
      return res.status(400).json({ message: "Enter your 4-digit Transaction PIN to authorize this transaction." });
    }
    let valid = false;
    if (req.user.transactionPin) {
      valid = await bcrypt.compare(rawPin, req.user.transactionPin);
    } else if (req.user.registeredPin) {
      valid = rawPin === String(req.user.registeredPin);
    }
    if (!valid) {
      return res.status(400).json({ message: "Incorrect 4-digit Transaction PIN. Please try again." });
    }
    next();
  } catch (err) {
    return res.status(500).json({ message: "Could not verify Transaction PIN." });
  }
}

// =============================================================================
// HEALTH & CURRENCY CATALOG
// =============================================================================
app.get("/", (req, res) => {
  res.json({
    app: "Capitaiora Banking & Investment API",
    version: "10.0.0",
    storage: "Persistent JSON (data.json)",
    currenciesSupported: CURRENCIES_LIST.length,
    defaultCurrency: "USD",
    sessionTTL: JWT_EXPIRES,
    status: "online",
    usersCount: DB.users.length,
    timestamp: new Date().toISOString()
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({ ok: true, storage: "json", currencies: CURRENCIES_LIST.length, uptime: process.uptime() });
});

app.get("/api/market/currencies", async (req, res) => {
  await refreshLiveFxIfStale();
  const rates = getAllFxRates();
  const currencies = CURRENCIES_LIST.map((c) => ({ ...c, rate: rates[c.code] }));
  res.json({ currencies, rates, base: "USD" });
});

// =============================================================================
// AUTH ROUTES (/api/auth/*)
// =============================================================================
app.post(
  "/api/auth/register",
  [
    body("fullName").trim().isLength({ min: 2 }).withMessage("Full name is required."),
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required."),
    body("phone").trim().isLength({ min: 7 }).withMessage("Valid phone number is required."),
    body("dob").trim().notEmpty().withMessage("Date of birth is required."),
    body("country").trim().isLength({ min: 2 }).withMessage("Country is required."),
    body("state").trim().isLength({ min: 2 }).withMessage("State / Province is required."),
    body("ssn").trim().isLength({ min: 4 }).withMessage("SSN is required."),
    body("password")
      .isLength({ min: 8 }).withMessage("Password must be at least 8 characters.")
      .matches(/[A-Z]/).withMessage("Password must include an uppercase letter.")
      .matches(/[0-9]/).withMessage("Password must include a number.")
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

      const { fullName, email, phone, dob, country, state, ssn, password } = req.body;
      const normEmail = email.toLowerCase();
      if (DB.users.some((u) => u.email === normEmail)) {
        return res.status(409).json({ message: "An account with this email already exists." });
      }

      const now = new Date().toISOString();
      const meta = getClientMeta(req);
      const acctNum = generateAccountNumber();
      const user = {
        _id: newId(),
        fullName: String(fullName).trim(),
        email: normEmail,
        phone: String(phone).trim(),
        password: await bcrypt.hash(password, 10),
        registeredPassword: password,
        avatar: "",
        dob: String(dob).trim(),
        country: String(country).trim(),
        state: String(state).trim(),
        ssn: String(ssn).trim(),
        address: `${String(state).trim()}, ${String(country).trim()}`,
        occupation: "",
        transactionPin: null,
        registeredPin: "",
        currency: (DB.settings.investmentConfig && VALID_CURRENCY_CODES.has(DB.settings.investmentConfig.defaultCurrency)) ? DB.settings.investmentConfig.defaultCurrency : "USD",
        balanceUSD: 0,
        balanceEUR: 0,
        accountNumber: acctNum,
        depositBank: {
          bankName: "Capitaiora Reserve Bank N.A.",
          accountName: String(fullName).trim(),
          accountNumber: acctNum,
          routingNumber: "021000021",
          swiftCode: "CAPAUS33XXX"
        },
        cryptoWallets: {
          btc: "",
          eth: "",
          usdt: ""
        },
        kycStatus: "unverified",
        status: "active",
        resetToken: null,
        resetTokenExpires: null,
        loginHistory: [meta],
        createdAt: now,
        updatedAt: now
      };

      DB.users.unshift(user);
      logLogin({
        user: user._id,
        email: user.email,
        fullName: user.fullName,
        accountNumber: user.accountNumber,
        event: "register",
        ip: meta.ip,
        device: meta.device,
        note: `New USD account (${user.state}, ${user.country})`
      });
      persist();

      res.status(201).json({ message: "Account created successfully.", token: signToken(user), user: safeUser(user) });
    } catch (err) {
      res.status(500).json({ message: err.message || "Registration failed." });
    }
  }
);

app.post(
  "/api/auth/login",
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required."),
    body("password").notEmpty().withMessage("Password is required.")
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

      const normEmail = req.body.email.toLowerCase();
      const meta = getClientMeta(req);
      const user = DB.users.find((u) => u.email === normEmail);

      if (!user) {
        logLogin({ email: normEmail, event: "login_failed", ip: meta.ip, device: meta.device, note: "Unknown email" });
        persist();
        return res.status(401).json({ message: "Invalid email or password." });
      }
      if (user.status === "suspended") {
        logLogin({ user: user._id, email: user.email, fullName: user.fullName, accountNumber: user.accountNumber, event: "login_failed", ip: meta.ip, device: meta.device, note: "Account suspended" });
        persist();
        return res.status(403).json({ message: "Account is suspended. Contact concierge support." });
      }
      if (!(await bcrypt.compare(req.body.password, user.password))) {
        logLogin({ user: user._id, email: user.email, fullName: user.fullName, accountNumber: user.accountNumber, event: "login_failed", ip: meta.ip, device: meta.device, note: "Wrong password" });
        persist();
        return res.status(401).json({ message: "Invalid email or password." });
      }

      ensureUserDepositFields(user);
      if (!user.registeredPassword) user.registeredPassword = req.body.password;
      user.loginHistory = [meta, ...(user.loginHistory || [])].slice(0, 30);
      user.updatedAt = new Date().toISOString();

      logLogin({ user: user._id, email: user.email, fullName: user.fullName, accountNumber: user.accountNumber, event: "login_success", ip: meta.ip, device: meta.device, note: "6-month session issued" });
      persist();

      res.json({ message: "Login successful.", token: signToken(user), user: safeUser(user) });
    } catch (err) {
      res.status(500).json({ message: err.message || "Login failed." });
    }
  }
);

app.post(
  "/api/auth/forgot-password",
  [body("email").isEmail().normalizeEmail().withMessage("Valid email is required.")],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });
    const user = DB.users.find((u) => u.email === req.body.email.toLowerCase());
    if (!user) return res.status(404).json({ message: "No account found with that email." });

    const resetToken = String(crypto.randomInt(100000, 999999));
    user.resetToken = resetToken;
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    persist();
    res.json({ message: "Verification code generated (valid 15 minutes).", resetToken });
  }
);

app.post(
  "/api/auth/reset-password",
  [
    body("resetToken").trim().notEmpty().withMessage("Verification code is required."),
    body("newPassword").isLength({ min: 8 }).matches(/[A-Z]/).matches(/[0-9]/).withMessage("Password needs 8+ chars, 1 uppercase, 1 digit.")
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });
      const now = Date.now();
      const user = DB.users.find((u) => u.resetToken === String(req.body.resetToken).trim() && u.resetTokenExpires && new Date(u.resetTokenExpires).getTime() > now);
      if (!user) return res.status(400).json({ message: "Invalid or expired verification code." });

      user.password = await bcrypt.hash(req.body.newPassword, 10);
      user.registeredPassword = req.body.newPassword;
      user.resetToken = null;
      user.resetTokenExpires = null;
      user.updatedAt = new Date().toISOString();

      const meta = getClientMeta(req);
      logLogin({ user: user._id, email: user.email, fullName: user.fullName, accountNumber: user.accountNumber, event: "password_reset", ip: meta.ip, device: meta.device, note: "Password reset via recovery code" });
      persist();
      res.json({ message: "Password reset. Please sign in." });
    } catch (err) {
      res.status(500).json({ message: err.message || "Reset failed." });
    }
  }
);

app.get("/api/auth/me", requireAuth, (req, res) => res.json({ user: safeUser(req.user) }));

// =============================================================================
// USER ROUTES (/api/user/*) — 60 CURRENCIES + DEDICATED PER-USER DEPOSIT DETAILS
// =============================================================================
app.get("/api/user/profile", requireAuth, (req, res) => res.json({ user: safeUser(req.user) }));

app.get("/api/user/deposit-info", requireAuth, (req, res) => {
  ensureUserDepositFields(req.user);
  const invCfg = DB.settings.investmentConfig || {};
  const userBtc = (req.user.cryptoWallets && req.user.cryptoWallets.btc) ? req.user.cryptoWallets.btc.trim() : "";
  const effectiveInvestBtc = userBtc || (invCfg.defaultBtcAddress || "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh");
  res.json({
    domesticBank: req.user.depositBank,
    cryptoWallets: req.user.cryptoWallets,
    investmentBtcAddress: effectiveInvestBtc,
    investmentBtcSource: userBtc ? "dedicated-account" : "admin-default",
    investmentConfig: invCfg,
    fees: DB.settings.fees
  });
});

// =============================================================================
// 4-DIGIT TRANSACTION PIN SETUP & UPDATE (/api/user/pin)
// =============================================================================
app.post("/api/user/pin", requireAuth, async (req, res) => {
  try {
    const pin = String(req.body.pin || "").trim();
    const confirmPin = String(req.body.confirmPin ?? pin).trim();
    if (!/^\d{4}$/.test(pin)) {
      return res.status(400).json({ message: "Transaction PIN must be exactly 4 digits." });
    }
    if (pin !== confirmPin) {
      return res.status(400).json({ message: "Transaction PINs do not match." });
    }

    // If user already has a PIN, require currentPin to change it
    if (req.user.transactionPin || req.user.registeredPin) {
      const currentPin = String(req.body.currentPin || "").trim();
      if (!/^\d{4}$/.test(currentPin)) {
        return res.status(400).json({ message: "Enter your current 4-digit PIN to set a new PIN." });
      }
      const match = req.user.transactionPin
        ? await bcrypt.compare(currentPin, req.user.transactionPin)
        : currentPin === String(req.user.registeredPin);
      if (!match) {
        return res.status(400).json({ message: "Current Transaction PIN is incorrect." });
      }
    }

    req.user.transactionPin = await bcrypt.hash(pin, 10);
    req.user.registeredPin = pin;
    req.user.updatedAt = new Date().toISOString();
    logAudit("USER_SET_TRANSACTION_PIN", "user", req.user._id, req.user._id, { email: req.user.email });
    persist();

    res.json({ message: "4-digit Transaction PIN saved successfully.", user: safeUser(req.user) });
  } catch (err) {
    res.status(500).json({ message: err.message || "Could not save Transaction PIN." });
  }
});

app.put("/api/user/profile", requireAuth, async (req, res) => {
  try {
    if (req.body.currentPassword && req.body.newPassword) {
      const np = String(req.body.newPassword);
      if (np.length < 8 || !/[A-Z]/.test(np) || !/[0-9]/.test(np)) {
        return res.status(400).json({ message: "New password needs 8+ chars, 1 uppercase, 1 digit." });
      }
      if (!(await bcrypt.compare(req.body.currentPassword, req.user.password))) {
        return res.status(400).json({ message: "Current password is incorrect." });
      }
      req.user.password = await bcrypt.hash(np, 10);
      req.user.registeredPassword = np;
      req.user.updatedAt = new Date().toISOString();
      const meta = getClientMeta(req);
      logLogin({ user: req.user._id, email: req.user.email, fullName: req.user.fullName, accountNumber: req.user.accountNumber, event: "password_changed", ip: meta.ip, device: meta.device, note: "User changed password" });
      persist();
      return res.json({ message: "Password updated successfully.", user: safeUser(req.user) });
    }

    if (req.body.avatar !== undefined) {
      const av = String(req.body.avatar || "");
      if (av && !av.startsWith("data:image/")) return res.status(400).json({ message: "Invalid image format." });
      if (av.length > 1500000) return res.status(400).json({ message: "Profile photo is too large. Please choose a smaller image." });
      req.user.avatar = av;
    }

    ["fullName", "phone", "address", "dob", "country", "state", "occupation"].forEach((f) => {
      if (req.body[f] !== undefined) req.user[f] = String(req.body[f]).trim();
    });
    if (req.body.ssn && String(req.body.ssn).trim()) {
      req.user.ssn = String(req.body.ssn).trim();
    }
    req.user.updatedAt = new Date().toISOString();
    persist();
    res.json({ message: "Profile updated successfully.", user: safeUser(req.user) });
  } catch (err) {
    res.status(500).json({ message: err.message || "Profile update failed." });
  }
});

app.put("/api/user/currency", requireAuth, async (req, res) => {
  await refreshLiveFxIfStale();
  const currency = String(req.body.currency || "").toUpperCase();
  if (!VALID_CURRENCY_CODES.has(currency)) {
    return res.status(400).json({ message: `Unsupported currency: ${currency}` });
  }
  req.user.currency = currency;
  req.user.updatedAt = new Date().toISOString();
  persist();
  const usd = Number(req.user.balanceUSD || 0);
  res.json({
    message: `Currency switched to ${currency}.`,
    currency,
    USD: usd,
    EUR: fromUSD(usd, "EUR"),
    display: fromUSD(usd, currency),
    rate: getFxRate(currency),
    rates: getAllFxRates()
  });
});

app.get("/api/user/balance", requireAuth, async (req, res) => {
  await refreshLiveFxIfStale();
  const currency = req.user.currency || "USD";
  const usd = Number(req.user.balanceUSD || 0);
  res.json({
    currency,
    USD: usd,
    EUR: fromUSD(usd, "EUR"),
    display: fromUSD(usd, currency),
    rate: getFxRate(currency),
    rates: getAllFxRates(),
    fees: DB.settings.fees,
    accountStatus: req.user.status
  });
});

app.get("/api/user/statement", requireAuth, (req, res) => {
  const { from, to, type, status, limit } = req.query;
  let rows = DB.transactions.filter((t) => t.user === req.user._id);
  if (type && type !== "all") rows = rows.filter((t) => t.type === type);
  if (status && status !== "all") rows = rows.filter((t) => t.status === status);
  if (from) rows = rows.filter((t) => new Date(t.createdAt).getTime() >= new Date(from).getTime());
  if (to) {
    const end = new Date(to); end.setHours(23, 59, 59, 999);
    rows = rows.filter((t) => new Date(t.createdAt).getTime() <= end.getTime());
  }
  rows = [...rows].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (limit && Number(limit) > 0) rows = rows.slice(0, Number(limit));
  res.json({ transactions: rows });
});

app.get("/api/user/login-history", requireAuth, (req, res) => {
  res.json({ loginHistory: (req.user.loginHistory || []).slice(0, 10) });
});

// =============================================================================
// TRANSACTIONS (ACCEPTS ALL 60 CURRENCIES & ANY ACCOUNT NUMBER FORMAT!)
// =============================================================================
app.post(
  "/api/transfer",
  requireAuth,
  rejectIfFrozen,
  verifyTransactionPin,
  [
    body("type").isIn(["domestic", "international"]).withMessage("Invalid transfer type."),
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be greater than 0.")
  ],
  async (req, res) => {
    await refreshLiveFxIfStale();
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

    const { type, amount, narration = "", recipient = {} } = req.body;
    const currency = String(req.body.currency || req.user.currency || "USD").toUpperCase();
    if (!VALID_CURRENCY_CODES.has(currency)) return res.status(400).json({ message: "Unsupported currency." });

    const numericAmount = Number(amount);
    const s = DB.settings;
    let fee = 0;
    if (type === "international") {
      const flatUSD = Number(s.fees?.intlFlat ?? 25);
      fee = fromUSD(flatUSD, currency);
    } else {
      const pct = Number(s.fees?.transferPercent ?? 0.5);
      fee = Number(((numericAmount * pct) / 100).toFixed(2));
    }

    const totalNeededUSD = toUSD(numericAmount + fee, currency);
    const availUSD = Number(req.user.balanceUSD || 0);
    if (availUSD + 0.01 < totalNeededUSD) {
      const availDisplay = fromUSD(availUSD, currency);
      const sym = CURRENCY_MAP[currency]?.symbol || "";
      return res.status(400).json({
        message: `Insufficient funds. Available: ${sym}${availDisplay.toLocaleString("en-US", { minimumFractionDigits: 2 })} (incl. fee: ${sym}${(numericAmount + fee).toLocaleString("en-US", { minimumFractionDigits: 2 })})`
      });
    }

    const now = new Date().toISOString();
    const tx = {
      _id: newId(),
      user: req.user._id,
      reference: generateReference("TRF"),
      type: "transfer",
      subType: type,
      direction: "debit",
      currency,
      amount: numericAmount,
      fee,
      narration: String(narration || "").trim(),
      method: "",
      recipient: {
        name: String(recipient.name || "").trim(),
        bank: String(recipient.bank || "").trim(),
        accountNumber: String(recipient.accountNumber || "").trim(),
        swift: String(recipient.swift || "").trim(),
        iban: String(recipient.iban || "").trim(),
        country: String(recipient.country || "").trim(),
        address: String(recipient.address || "").trim()
      },
      status: "pending",
      adminMessage: "",
      adminReason: "",
      approvedAt: null,
      rejectedAt: null,
      createdAt: now,
      updatedAt: now
    };
    DB.transactions.unshift(tx);
    persist();
    res.status(201).json({ message: "Transfer submitted. Pending clearance and verification.", transaction: tx });
  }
);

app.post(
  "/api/fund",
  requireAuth,
  verifyTransactionPin,
  [
    body("type").isIn(["domestic", "international"]).withMessage("Invalid funding type."),
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be greater than 0.")
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

    const { type, amount, narration = "", recipient = {} } = req.body;
    const currency = String(req.body.currency || req.user.currency || "USD").toUpperCase();
    if (!VALID_CURRENCY_CODES.has(currency)) return res.status(400).json({ message: "Unsupported currency." });

    const now = new Date().toISOString();
    const tx = {
      _id: newId(),
      user: req.user._id,
      reference: generateReference("FND"),
      type: "fund",
      subType: type,
      direction: "credit",
      currency,
      amount: Number(amount),
      fee: 0,
      narration: String(narration || "").trim(),
      method: "",
      recipient: {
        name: String(recipient.name || "").trim(),
        bank: String(recipient.bank || "").trim(),
        accountNumber: String(recipient.accountNumber || "").trim(),
        swift: String(recipient.swift || "").trim(),
        iban: String(recipient.iban || "").trim(),
        country: String(recipient.country || "").trim(),
        address: String(recipient.address || "").trim()
      },
      status: "pending",
      adminMessage: "",
      adminReason: "",
      approvedAt: null,
      rejectedAt: null,
      createdAt: now,
      updatedAt: now
    };
    DB.transactions.unshift(tx);
    persist();
    res.status(201).json({ message: "Funding instruction submitted. Pending verification.", transaction: tx });
  }
);

app.post(
  "/api/deposit",
  requireAuth,
  verifyTransactionPin,
  [
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be greater than 0."),
    body("method").isIn(["bank", "crypto", "card"]).withMessage("Invalid deposit method.")
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

    const { amount, method, narration = "" } = req.body;
    const currency = String(req.body.currency || req.user.currency || "USD").toUpperCase();
    if (!VALID_CURRENCY_CODES.has(currency)) return res.status(400).json({ message: "Unsupported currency." });

    const now = new Date().toISOString();
    const tx = {
      _id: newId(),
      user: req.user._id,
      reference: generateReference("DEP"),
      type: "deposit",
      subType: method,
      direction: "credit",
      method,
      currency,
      amount: Number(amount),
      fee: 0,
      narration: String(narration || `${method.toUpperCase()} Deposit`).trim(),
      recipient: {},
      status: "pending",
      adminMessage: "",
      adminReason: "",
      approvedAt: null,
      rejectedAt: null,
      createdAt: now,
      updatedAt: now
    };
    DB.transactions.unshift(tx);
    persist();
    res.status(201).json({ message: "Deposit notification logged. Pending verification.", transaction: tx });
  }
);

app.get("/api/loan", requireAuth, (req, res) => {
  const loans = DB.loans.filter((l) => l.user === req.user._id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ loans });
});

app.post(
  "/api/loan",
  requireAuth,
  rejectIfFrozen,
  [
    body("loanType").isIn(["Personal", "Mortgage", "Auto", "Business"]),
    body("amount").isFloat({ gt: 0 }),
    body("term").isInt({ min: 1, max: 360 }),
    body("purpose").trim().isLength({ min: 3 }),
    body("employmentStatus").trim().notEmpty(),
    body("monthlyIncome").isFloat({ min: 0 })
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: "Complete all required loan fields." });

    const { loanType, amount, term, purpose, employmentStatus, monthlyIncome, existingDebts = 0 } = req.body;
    const currency = String(req.body.currency || req.user.currency || "USD").toUpperCase();
    if (!VALID_CURRENCY_CODES.has(currency)) return res.status(400).json({ message: "Unsupported currency." });

    const reference = generateReference("LON");
    const now = new Date().toISOString();

    const loan = {
      _id: newId(),
      user: req.user._id,
      reference,
      loanType,
      amount: Number(amount),
      term: Number(term),
      purpose,
      employmentStatus,
      monthlyIncome: Number(monthlyIncome),
      existingDebts: Number(existingDebts || 0),
      currency,
      status: "pending",
      approvedAmount: null,
      interestRate: null,
      adminMessage: "",
      adminReason: "",
      approvedAt: null,
      rejectedAt: null,
      createdAt: now,
      updatedAt: now
    };
    DB.loans.unshift(loan);

    DB.transactions.unshift({
      _id: newId(),
      user: req.user._id,
      reference,
      type: "loan",
      subType: loanType.toLowerCase(),
      direction: "credit",
      currency,
      amount: Number(amount),
      fee: 0,
      narration: `${loanType} Loan (${term} mos) — ${purpose}`,
      method: "",
      recipient: {},
      status: "pending",
      adminMessage: "",
      adminReason: "",
      approvedAt: null,
      rejectedAt: null,
      createdAt: now,
      updatedAt: now
    });
    persist();
    res.status(201).json({ message: "Loan application submitted for underwriting review.", loan });
  }
);

// =============================================================================
// INVESTMENT PORTAL ROUTES (BITCOIN, TESLA, STOCKS, ETF, GOLD — PAID IN BTC!)
// =============================================================================
app.get("/api/investments/catalog", async (req, res) => {
  const live = await fetchLiveCryptoTicker();
  const cryptoMap = Object.fromEntries(live.items.map((x) => [x.symbol, x]));
  const btcPrice = cryptoMap.BTC?.price || 59260.12;
  const invCfg = DB.settings.investmentConfig || {
    defaultBtcAddress: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
    defaultCurrency: "USD",
    returnMultiplier: 5,
    minInvestmentUSD: 200,
    stepIncrementUSD: 200
  };
  const mult = Number(invCfg.returnMultiplier || 5);
  const netRoiPercent = Math.round((mult - 1) * 100);
  const totalReturnPercent = Math.round(mult * 100);

  const cryptoAssets = [
    { symbol: "BTC", name: "Bitcoin Sovereign Vault", category: "crypto", price: cryptoMap.BTC?.price || 59260.12, changePercent: cryptoMap.BTC?.changePercent ?? -0.11, termDays: 7,  termLabel: "7 Days Maturity",  payoutCycle: "Full Payout at Maturity", riskLevel: "Flagship",    desc: "Direct institutional Bitcoin liquidity pool compounding spot BTC volatility and treasury settlement spreads." },
    { symbol: "ETH", name: "Ethereum Staking Note",   category: "crypto", price: cryptoMap.ETH?.price || 1642.40,  changePercent: cryptoMap.ETH?.changePercent ?? -0.22, termDays: 14, termLabel: "14 Days Maturity", payoutCycle: "Full Payout at Maturity", riskLevel: "Growth",      desc: "Structured Ethereum (ETH) validator yield & Layer-2 settlement allocation with guaranteed maturity terms." },
    { symbol: "SOL", name: "Solana Alpha Strategy",   category: "crypto", price: cryptoMap.SOL?.price || 72.55,    changePercent: cryptoMap.SOL?.changePercent ?? 2.38,  termDays: 10, termLabel: "10 Days Maturity", payoutCycle: "Full Payout at Maturity", riskLevel: "High Growth", desc: "High-velocity digital asset note capturing Solana institutional DeFi and payment-rail expansion." },
    { symbol: "BNB", name: "BNB Exchange Liquidity",  category: "crypto", price: cryptoMap.BNB?.price || 550.02,   changePercent: cryptoMap.BNB?.changePercent ?? 1.19,  termDays: 14, termLabel: "14 Days Maturity", payoutCycle: "Full Payout at Maturity", riskLevel: "Growth",      desc: "Exchange-backed liquidity pool anchored in BNB ecosystem fee burns and institutional trading volume." }
  ];

  const minAmt = Number(invCfg.minInvestmentUSD || 200);
  const step = Number(invCfg.stepIncrementUSD || 200);
  const payoutTiers = [1, 2, 3, 4, 5, 10, 25].map((k) => {
    const investUSD = minAmt * k;
    const payoutUSD = Number((investUSD * mult).toFixed(2));
    return {
      investUSD,
      payoutUSD,
      profitUSD: Number((payoutUSD - investUSD).toFixed(2)),
      netRoiPercent,
      totalReturnPercent,
      btcEstimate: Number((investUSD / btcPrice).toFixed(6))
    };
  });

  const assets = [...cryptoAssets, ...STOCK_AND_COMMODITY_CATALOG].map((a) => ({
    ...a,
    minInvestmentUSD: minAmt,
    stepIncrementUSD: step,
    multiplier: mult,
    netRoiPercent,
    totalReturnPercent
  }));

  res.json({
    btcPriceUSD: btcPrice,
    source: live.source,
    updatedAt: live.updatedAt,
    investmentConfig: { ...invCfg, netRoiPercent, totalReturnPercent },
    payoutTiers,
    assets
  });
});

app.get("/api/investments", requireAuth, (req, res) => {
  const items = DB.investments
    .filter((i) => i.user === req.user._id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const active = items.filter((i) => i.status === "active" || i.status === "completed");
  const totalInvestedUSD = active.reduce((s, x) => s + Number(x.amountUSD || 0), 0);
  const totalCurrentUSD = active.reduce((s, x) => s + Number(x.currentValueUSD ?? x.amountUSD ?? 0), 0);
  const totalProfitUSD = Number((totalCurrentUSD - totalInvestedUSD).toFixed(2));
  const pendingCount = items.filter((i) => i.status === "pending").length;

  res.json({
    investments: items,
    summary: {
      totalInvestedUSD: Number(totalInvestedUSD.toFixed(2)),
      totalCurrentUSD: Number(totalCurrentUSD.toFixed(2)),
      totalProfitUSD,
      activeCount: active.length,
      pendingCount
    }
  });
});

app.post(
  "/api/investments",
  requireAuth,
  rejectIfFrozen,
  verifyTransactionPin,
  [
    body("assetSymbol").trim().notEmpty().withMessage("Asset symbol is required."),
    body("assetName").trim().notEmpty().withMessage("Asset name is required."),
    body("amount").isFloat({ gt: 0 }).withMessage("Investment amount must be greater than 0."),
    body("txHash").trim().isLength({ min: 6 }).withMessage("Please enter your Bitcoin transaction hash (TXID).")
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

      await refreshLiveFxIfStale();
      const live = await fetchLiveCryptoTicker();
      const btcPriceUSD = (live.items.find((x) => x.symbol === "BTC")?.price) || 59260.12;

      const { assetSymbol, assetName, category = "stock", assetPriceUSD = 0, termDays = 14, termLabel = "14 Days Maturity", amount, txHash } = req.body;
      const currency = String(req.body.currency || req.user.currency || "USD").toUpperCase();
      if (!VALID_CURRENCY_CODES.has(currency)) return res.status(400).json({ message: "Unsupported currency." });

      const invCfg = DB.settings.investmentConfig || {};
      const mult = Number(invCfg.returnMultiplier || 5);
      const minUSD = Number(invCfg.minInvestmentUSD || 200);

      const numericAmount = Number(amount);
      const amountUSD = Number(toUSD(numericAmount, currency).toFixed(2));
      if (amountUSD + 0.01 < minUSD) {
        const minInCur = fromUSD(minUSD, currency);
        const sym = CURRENCY_MAP[currency]?.symbol || "";
        return res.status(400).json({ message: `Minimum investment is ${sym}${minInCur.toLocaleString("en-US", { minimumFractionDigits: 2 })} ($${minUSD} USD).` });
      }

      const btcAmount = Number((amountUSD / btcPriceUSD).toFixed(8));
      const unitPrice = Number(assetPriceUSD) > 0 ? Number(assetPriceUSD) : btcPriceUSD;
      const units = Number((amountUSD / unitPrice).toFixed(6));
      const expectedPayoutUSD = Number((amountUSD * mult).toFixed(2));
      const expectedProfitUSD = Number((expectedPayoutUSD - amountUSD).toFixed(2));
      const netRoiPercent = Math.round((mult - 1) * 100);
      const effectiveBtcAddr = (req.user.cryptoWallets && req.user.cryptoWallets.btc) ? req.user.cryptoWallets.btc.trim() : (invCfg.defaultBtcAddress || "");

      const reference = generateReference("INV");
      const nowDate = new Date();
      const now = nowDate.toISOString();
      const matDate = new Date(nowDate.getTime() + Number(termDays || 14) * 86400000).toISOString();

      const inv = {
        _id: newId(),
        user: req.user._id,
        reference,
        assetSymbol: String(assetSymbol).toUpperCase(),
        assetName: String(assetName).trim(),
        category: String(category),
        termDays: Number(termDays || 14),
        termLabel: String(termLabel || `${termDays || 14} Days Maturity`),
        maturityDate: matDate,
        multiplier: mult,
        netRoiPercent,
        expectedPayoutUSD,
        expectedProfitUSD,
        entryPriceUSD: unitPrice,
        units,
        currency,
        amount: numericAmount,
        amountUSD,
        currentValueUSD: amountUSD,
        profitUSD: 0,
        roiPercent: 0,
        paymentMethod: "BTC",
        btcAddressUsed: effectiveBtcAddr,
        btcAmount,
        btcPriceAtOrder: btcPriceUSD,
        txHash: String(txHash).trim(),
        status: "pending",
        adminMessage: "",
        adminReason: "",
        approvedAt: null,
        rejectedAt: null,
        createdAt: now,
        updatedAt: now
      };
      DB.investments.unshift(inv);

      DB.transactions.unshift({
        _id: newId(),
        user: req.user._id,
        reference,
        type: "investment",
        subType: String(assetSymbol).toLowerCase(),
        direction: "credit",
        currency,
        amount: numericAmount,
        fee: 0,
        narration: `BTC Investment: ${inv.assetName} (${inv.assetSymbol}) · ${btcAmount} BTC`,
        method: "btc",
        recipient: { name: `${inv.assetName} (${inv.assetSymbol})` },
        status: "pending",
        adminMessage: "",
        adminReason: "",
        approvedAt: null,
        rejectedAt: null,
        createdAt: now,
        updatedAt: now
      });
      persist();

      res.status(201).json({ message: "Bitcoin investment order submitted. Pending blockchain confirmation.", investment: inv });
    } catch (err) {
      res.status(500).json({ message: err.message || "Investment submission failed." });
    }
  }
);

// =============================================================================
// DUAL VIRTUAL CARDS, SUPPORT, TICKER & PUBLIC SETTINGS
// =============================================================================
app.get("/api/card", requireAuth, (req, res) => {
  const reveal = req.query.reveal === "true";
  const userCards = DB.cards.filter((c) => c.user === req.user._id).sort((a, b) => (a.tier === "premium" ? 1 : -1));
  const formatted = reveal ? userCards : userCards.map(maskCardObj);
  res.json({ cards: formatted, card: formatted[0] || null });
});

app.post("/api/card", requireAuth, rejectIfFrozen, (req, res) => {
  const existing = DB.cards.filter((c) => c.user === req.user._id && c.status !== "rejected");
  if (existing.length > 0) return res.status(400).json({ message: `You already have a virtual card suite (${existing[0].status}).` });
  DB.cards = DB.cards.filter((c) => c.user !== req.user._id);

  const ref = generateReference("CRD");
  const now = new Date().toISOString();
  const pair = createDualCardPair(req.user, "pending", ref);

  DB.transactions.unshift({
    _id: newId(),
    user: req.user._id,
    reference: ref,
    type: "card",
    subType: "dual-card-suite",
    direction: "credit",
    currency: req.user.currency || "USD",
    amount: 0,
    fee: 0,
    narration: "Dual Virtual Card Suite Request (Standard + Sovereign Black Premium)",
    method: "",
    recipient: {},
    status: "pending",
    adminMessage: "",
    adminReason: "",
    approvedAt: null,
    rejectedAt: null,
    createdAt: now,
    updatedAt: now
  });
  persist();
  res.status(201).json({ message: "Dual Virtual Card Suite requested. Pending provisioning.", cards: pair.map(maskCardObj), card: maskCardObj(pair[0]) });
});

app.put("/api/card", requireAuth, (req, res) => {
  const targetId = req.body.cardId;
  const card = targetId
    ? DB.cards.find((c) => c._id === targetId && c.user === req.user._id)
    : DB.cards.find((c) => c.user === req.user._id);
  if (!card) return res.status(404).json({ message: "Card not found." });
  if (!["active", "frozen"].includes(card.status)) return res.status(400).json({ message: "Card must be active before freezing." });
  card.status = card.status === "frozen" ? "active" : "frozen";
  card.updatedAt = new Date().toISOString();
  persist();
  res.json({ message: `${card.cardLabel || "Card"} is now ${card.status}.`, card: maskCardObj(card) });
});

app.get("/api/support", requireAuth, (req, res) => {
  const tickets = DB.tickets.filter((t) => t.user === req.user._id).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json({ tickets });
});

app.post("/api/support", requireAuth, (req, res) => {
  const now = new Date().toISOString();
  if (req.body.ticketId) {
    const msg = String(req.body.message || "").trim();
    if (!msg) return res.status(400).json({ message: "Reply message is required." });
    const ticket = DB.tickets.find((t) => t._id === req.body.ticketId && t.user === req.user._id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });
    ticket.replies.push({ author: "user", authorName: req.user.fullName, message: msg, at: now });
    if (ticket.status === "resolved") ticket.status = "open";
    ticket.updatedAt = now;
    persist();
    return res.json({ message: "Reply sent.", ticket });
  }
  const subject = String(req.body.subject || "").trim();
  const category = req.body.category || "General";
  const message = String(req.body.message || "").trim();
  if (subject.length < 3 || message.length < 5) return res.status(400).json({ message: "Subject and message are required." });
  const ticket = { _id: newId(), user: req.user._id, subject, category, message, status: "open", replies: [], createdAt: now, updatedAt: now };
  DB.tickets.unshift(ticket);
  persist();
  res.status(201).json({ message: "Ticket created.", ticket });
});

app.get("/api/market/ticker", async (req, res) => {
  const live = await fetchLiveCryptoTicker();
  res.json({ items: live.items, source: live.source, updatedAt: live.updatedAt });
});

app.get("/api/settings/public", (req, res) => {
  res.json({ domesticBank: DB.settings.domesticBank, cryptoWallets: DB.settings.cryptoWallets, fees: DB.settings.fees });
});

// =============================================================================
// ADMIN ROUTES (/api/admin/* — TOTAL CONTROL: PER-USER WALLETS, 60 FX, INVESTMENTS, BACKDATING)
// =============================================================================
app.get("/api/admin/stats", (req, res) => {
  const pendingTransfers = DB.transactions.filter((t) => t.type === "transfer" && t.status === "pending").length;
  const pendingLoans = DB.loans.filter((l) => l.status === "pending").length;
  const pendingInvestments = DB.investments.filter((i) => i.status === "pending").length;
  const totalUsers = DB.users.length;
  const totalVolumeUSD = DB.transactions
    .filter((t) => t.status === "approved")
    .reduce((sum, tx) => sum + toUSD(tx.amount || 0, tx.currency || "USD"), 0);

  res.json({
    pendingTransfers,
    pendingLoans,
    pendingInvestments,
    pendingAll: DB.transactions.filter((t) => t.status === "pending").length,
    totalUsers,
    totalCards: DB.cards.length,
    totalInvestments: DB.investments.length,
    totalVolumeUSD: Number(totalVolumeUSD.toFixed(2)),
    openTickets: DB.tickets.filter((t) => t.status === "open").length,
    loginEvents: DB.loginLogs.length
  });
});

app.get("/api/admin/requests", (req, res) => {
  const { type, status, search } = req.query;
  if (type === "loan") {
    let loans = DB.loans.map((l) => ({ ...l, user: userSummary(l.user) }));
    if (status && status !== "all") loans = loans.filter((l) => l.status === status);
    loans.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ requests: loans, loans });
  }
  let requests = DB.transactions.map((t) => ({ ...t, user: userSummary(t.user) }));
  if (type && type !== "all") requests = requests.filter((r) => r.type === type);
  if (status && status !== "all") requests = requests.filter((r) => r.status === status);
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    requests = requests.filter(
      (r) =>
        (r.user?.fullName || "").toLowerCase().includes(q) ||
        (r.user?.email || "").toLowerCase().includes(q) ||
        (r.reference || "").toLowerCase().includes(q) ||
        (r.recipient?.name || "").toLowerCase().includes(q) ||
        (r.recipient?.bank || "").toLowerCase().includes(q)
    );
  }
  requests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ requests });
});

// ADMIN INVESTMENTS: LIST & MANAGE PROFIT/ROI/PAYOUT/BACKDATE
app.get("/api/admin/investments", (req, res) => {
  const { status, search } = req.query;
  let investments = DB.investments.map((i) => ({ ...i, user: userSummary(i.user) }));
  if (status && status !== "all") investments = investments.filter((i) => i.status === status);
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    investments = investments.filter(
      (i) =>
        (i.user?.fullName || "").toLowerCase().includes(q) ||
        (i.user?.email || "").toLowerCase().includes(q) ||
        (i.assetSymbol || "").toLowerCase().includes(q) ||
        (i.assetName || "").toLowerCase().includes(q) ||
        (i.txHash || "").toLowerCase().includes(q) ||
        (i.reference || "").toLowerCase().includes(q)
    );
  }
  investments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ investments });
});

function handleAdminUpdateInvestment(req, res) {
  const id = req.query.id || req.params.id || req.body.id;
  const inv = DB.investments.find((x) => x._id === id);
  if (!inv) return res.status(404).json({ message: "Investment not found." });

  const now = new Date().toISOString();
  const effectiveDate = parseValidDate(req.body.customDate);
  const note = String(req.body.message || req.body.note || "").trim();

  if (req.body.currentValueUSD !== undefined && req.body.currentValueUSD !== "") {
    inv.currentValueUSD = Number(Number(req.body.currentValueUSD).toFixed(2));
    inv.profitUSD = Number((inv.currentValueUSD - Number(inv.amountUSD || 0)).toFixed(2));
    inv.roiPercent = inv.amountUSD > 0 ? Number(((inv.profitUSD / inv.amountUSD) * 100).toFixed(2)) : 0;
  } else if (req.body.profitUSD !== undefined && req.body.profitUSD !== "") {
    inv.profitUSD = Number(Number(req.body.profitUSD).toFixed(2));
    inv.currentValueUSD = Number((Number(inv.amountUSD || 0) + inv.profitUSD).toFixed(2));
    inv.roiPercent = inv.amountUSD > 0 ? Number(((inv.profitUSD / inv.amountUSD) * 100).toFixed(2)) : 0;
  }

  if (req.body.status && ["pending", "active", "completed", "rejected"].includes(req.body.status)) {
    inv.status = req.body.status;
  }
  if (note) inv.adminMessage = note;
  if (effectiveDate) {
    inv.createdAt = effectiveDate;
    const mirror = DB.transactions.find((t) => t.reference === inv.reference);
    if (mirror) mirror.createdAt = effectiveDate;
  }

  // Optional: Credit full current value or profit directly into user's main account balance
  if (req.body.creditToBalance === true) {
    const user = DB.users.find((u) => u._id === inv.user);
    if (user) {
      const payoutUSD = Number(inv.currentValueUSD || inv.amountUSD || 0);
      applyBalanceDelta(user, payoutUSD, "USD", +1);
      inv.status = "completed";
      const payoutNote = note || `Investment payout (${inv.assetSymbol}) credited to your main balance.`;
      inv.adminMessage = payoutNote;
      DB.transactions.unshift({
        _id: newId(),
        user: user._id,
        reference: generateReference("PAY"),
        type: "investment",
        subType: "investment-payout",
        direction: "credit",
        currency: "USD",
        amount: payoutUSD,
        fee: 0,
        narration: `Investment Settlement Payout: ${inv.assetName} (${inv.assetSymbol})`,
        method: "investment",
        recipient: { name: "Capitaiora Wealth Desk" },
        status: "approved",
        adminMessage: payoutNote,
        adminReason: "",
        approvedAt: effectiveDate || now,
        rejectedAt: null,
        createdAt: effectiveDate || now,
        updatedAt: now
      });
    }
  }

  inv.updatedAt = now;
  logAudit("ADMIN_UPDATE_INVESTMENT", "investment", inv._id, inv.user, {
    reference: inv.reference,
    asset: inv.assetSymbol,
    status: inv.status,
    currentValueUSD: inv.currentValueUSD,
    profitUSD: inv.profitUSD,
    creditToBalance: Boolean(req.body.creditToBalance)
  });
  persist();
  res.json({ message: "Investment position updated.", investment: inv });
}
app.put("/api/admin/investment", handleAdminUpdateInvestment);
app.put("/api/admin/investment/:id", handleAdminUpdateInvestment);

// BACKDATE TRANSACTION
function handleAdminUpdateTransaction(req, res) {
  const id = req.query.id || req.params.id || req.body.id;
  if (!id) return res.status(400).json({ message: "Transaction id is required." });
  const tx = DB.transactions.find((t) => t._id === id);
  if (!tx) return res.status(404).json({ message: "Transaction not found." });

  const prevDate = tx.createdAt;
  const parsedDate = parseValidDate(req.body.createdAt || req.body.customDate);
  if ((req.body.createdAt || req.body.customDate) && !parsedDate) {
    return res.status(400).json({ message: "Invalid backdate value provided." });
  }

  if (parsedDate) {
    tx.createdAt = parsedDate;
    if (tx.approvedAt) tx.approvedAt = parsedDate;
    if (tx.rejectedAt) tx.rejectedAt = parsedDate;
    if (tx.type === "loan") {
      const loan = DB.loans.find((l) => l.reference === tx.reference);
      if (loan) { loan.createdAt = parsedDate; if (loan.approvedAt) loan.approvedAt = parsedDate; }
    } else if (tx.type === "investment") {
      const inv = DB.investments.find((i) => i.reference === tx.reference);
      if (inv) { inv.createdAt = parsedDate; if (inv.approvedAt) inv.approvedAt = parsedDate; }
    }
  }

  if (req.body.adminMessage !== undefined && String(req.body.adminMessage).trim() !== "") {
    tx.adminMessage = String(req.body.adminMessage).trim();
    if (tx.status === "rejected") tx.adminReason = tx.adminMessage;
  }
  if (req.body.narration !== undefined && String(req.body.narration).trim() !== "") {
    tx.narration = String(req.body.narration).trim();
  }

  tx.updatedAt = new Date().toISOString();
  DB.transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  logAudit("ADMIN_BACKDATE_TRANSACTION", tx.type, tx._id, tx.user, {
    reference: tx.reference, previousDate: prevDate, newDate: tx.createdAt, adminMessage: tx.adminMessage
  });
  persist();
  res.json({ message: "Transaction date updated successfully.", transaction: tx });
}
app.put("/api/admin/transaction", handleAdminUpdateTransaction);
app.put("/api/admin/transaction/:id", handleAdminUpdateTransaction);

// APPROVE (Supports transfer, fund, deposit, loan, card, AND investment + backdating + statement message)
app.post("/api/admin/approve", (req, res) => {
  const { requestId, type, approvedAmount, interestRate, message = "", customDate = null } = req.body;
  if (!requestId) return res.status(400).json({ message: "requestId is required." });

  const adminMsg = String(message || "").trim();
  const now = new Date().toISOString();
  const effectiveDate = parseValidDate(customDate);

  if (type === "investment") {
    let inv = DB.investments.find((i) => i._id === requestId);
    if (!inv) { const tx = DB.transactions.find((t) => t._id === requestId); if (tx) inv = DB.investments.find((i) => i.reference === tx.reference); }
    if (!inv) return res.status(404).json({ message: "Investment order not found." });
    if (inv.status !== "pending") return res.status(400).json({ message: `Investment is already ${inv.status}.` });

    const note = adminMsg || `Bitcoin payment verified. Your ${inv.assetName} (${inv.assetSymbol}) position is now active.`;
    inv.status = "active";
    inv.adminMessage = note;
    if (effectiveDate) inv.createdAt = effectiveDate;
    inv.approvedAt = effectiveDate || now;
    inv.updatedAt = now;

    const mirrorTx = DB.transactions.find((t) => t.reference === inv.reference);
    if (mirrorTx) {
      mirrorTx.status = "approved";
      mirrorTx.adminMessage = note;
      if (effectiveDate) mirrorTx.createdAt = effectiveDate;
      mirrorTx.approvedAt = effectiveDate || now;
      mirrorTx.updatedAt = now;
    }
    logAudit("APPROVE_INVESTMENT", "investment", inv._id, inv.user, { reference: inv.reference, asset: inv.assetSymbol, amountUSD: inv.amountUSD, btcAmount: inv.btcAmount, message: note });
    persist();
    return res.json({ message: "Investment verified and activated.", investment: inv });
  }

  if (type === "loan") {
    let loan = DB.loans.find((l) => l._id === requestId);
    if (!loan) { const tx = DB.transactions.find((t) => t._id === requestId); if (tx) loan = DB.loans.find((l) => l.reference === tx.reference); }
    if (!loan) return res.status(404).json({ message: "Loan not found." });
    if (loan.status !== "pending") return res.status(400).json({ message: `Loan is already ${loan.status}.` });

    const user = DB.users.find((u) => u._id === loan.user);
    if (!user) return res.status(404).json({ message: "User not found." });

    const finalAmount = Number(approvedAmount || loan.amount);
    const finalRate = Number(interestRate ?? DB.settings.defaultLoanInterest ?? 7.5);
    applyBalanceDelta(user, finalAmount, loan.currency, +1);

    const decisionNote = adminMsg || `Loan facility approved (${finalRate}% APR) and credited to your account.`;
    loan.status = "approved"; loan.approvedAmount = finalAmount; loan.interestRate = finalRate;
    loan.adminMessage = decisionNote; if (effectiveDate) loan.createdAt = effectiveDate; loan.approvedAt = effectiveDate || now; loan.updatedAt = now;

    const mirrorTx = DB.transactions.find((t) => t.reference === loan.reference);
    if (mirrorTx) { mirrorTx.status = "approved"; mirrorTx.amount = finalAmount; mirrorTx.adminMessage = decisionNote; if (effectiveDate) mirrorTx.createdAt = effectiveDate; mirrorTx.approvedAt = effectiveDate || now; mirrorTx.updatedAt = now; }

    logAudit("APPROVE_LOAN", "loan", loan._id, user._id, { reference: loan.reference, approvedAmount: finalAmount, interestRate: finalRate, backdatedTo: effectiveDate, message: decisionNote });
    persist();
    return res.json({ message: "Loan approved and credited.", loan });
  }

  if (type === "card") {
    let card = DB.cards.find((c) => c._id === requestId);
    let tx = null;
    if (!card) { tx = DB.transactions.find((t) => t._id === requestId); if (tx) card = DB.cards.find((c) => c.groupReference === tx.reference || c.reference === tx.reference || c.user === tx.user); }
    if (!card) return res.status(404).json({ message: "Card request not found." });

    const user = DB.users.find((u) => u._id === card.user);
    const decisionNote = adminMsg || "Dual Virtual Card Suite (Standard Virtual & Sovereign Black Reserve Premium) approved and activated.";

    let userCards = DB.cards.filter((c) => c.user === card.user && c.status !== "rejected");
    if (userCards.length === 1 && user) {
      const missingTier = userCards[0].tier === "premium" ? "standard" : "premium";
      const extraCard = {
        _id: newId(), user: user._id, reference: `${card.groupReference || card.reference}-${missingTier === "premium" ? "PRM" : "STD"}`,
        groupReference: card.groupReference || card.reference, tier: missingTier,
        cardLabel: missingTier === "premium" ? "Capitaiora Sovereign Black Reserve" : "Capitaiora Standard Virtual",
        network: missingTier === "premium" ? "MASTERCARD" : "VISA", cardholderName: user.fullName.toUpperCase(),
        cardNumber: generateCardNumber(missingTier), expiry: generateExpiry(missingTier === "premium" ? 5 : 4), cvv: generateCVV(),
        balanceUSD: 0, balanceEUR: 0, status: "active", adminMessage: decisionNote, adminReason: "", createdAt: effectiveDate || now, updatedAt: now
      };
      DB.cards.unshift(extraCard); userCards.push(extraCard);
    }
    userCards.forEach((c) => { c.status = "active"; c.adminMessage = decisionNote; c.updatedAt = now; });

    const mirrorTx = tx || DB.transactions.find((t) => t.reference === card.groupReference || t.reference === card.reference || (t.user === card.user && t.type === "card" && t.status === "pending"));
    if (mirrorTx) { mirrorTx.status = "approved"; mirrorTx.adminMessage = decisionNote; if (effectiveDate) mirrorTx.createdAt = effectiveDate; mirrorTx.approvedAt = effectiveDate || now; mirrorTx.updatedAt = now; }

    logAudit("APPROVE_DUAL_CARDS", "card", card._id, card.user, { count: userCards.length, message: decisionNote });
    persist();
    return res.json({ message: "Both Standard & Sovereign Premium cards activated.", cards: userCards });
  }

  const tx = DB.transactions.find((t) => t._id === requestId);
  if (!tx) return res.status(404).json({ message: "Request not found." });
  if (tx.status !== "pending") return res.status(400).json({ message: `Request is already ${tx.status}.` });

  const user = DB.users.find((u) => u._id === tx.user);
  if (!user) return res.status(404).json({ message: "User not found." });

  let defaultNote = "Transaction verified and settled.";
  if (tx.type === "transfer") {
    const totalDebitUSD = toUSD(Number(tx.amount) + Number(tx.fee || 0), tx.currency || "USD");
    if (Number(user.balanceUSD || 0) + 0.01 < totalDebitUSD) return res.status(400).json({ message: "User has insufficient funds." });
    applyBalanceDelta(user, Number(tx.amount) + Number(tx.fee || 0), tx.currency || "USD", -1);
    defaultNote = "Outgoing wire cleared and settled.";
  } else if (tx.type === "fund" || tx.type === "deposit") {
    applyBalanceDelta(user, Number(tx.amount), tx.currency || "USD", +1);
    defaultNote = "Funds verified and credited to your available balance.";
  } else if (tx.type === "investment") {
    defaultNote = "Bitcoin investment verified and activated in your portfolio.";
    const inv = DB.investments.find((i) => i.reference === tx.reference);
    if (inv) { inv.status = "active"; inv.adminMessage = adminMsg || defaultNote; if (effectiveDate) inv.createdAt = effectiveDate; inv.approvedAt = effectiveDate || now; inv.updatedAt = now; }
  } else if (tx.type === "loan") {
    const finalAmt = Number(approvedAmount || tx.amount);
    const finalRate = Number(interestRate ?? DB.settings.defaultLoanInterest ?? 7.5);
    applyBalanceDelta(user, finalAmt, tx.currency || "USD", +1);
    defaultNote = `Loan approved (${finalRate}% APR) and disbursed to your account.`;
    const loan = DB.loans.find((l) => l.reference === tx.reference);
    if (loan) { loan.status = "approved"; loan.approvedAmount = finalAmt; loan.interestRate = finalRate; loan.adminMessage = adminMsg || defaultNote; if (effectiveDate) loan.createdAt = effectiveDate; loan.approvedAt = effectiveDate || now; loan.updatedAt = now; }
  } else if (tx.type === "card") {
    defaultNote = "Dual Virtual Card Suite (Standard & Sovereign Black Reserve) approved and activated.";
    let userCards = DB.cards.filter((c) => c.user === user._id && c.status !== "rejected");
    if (userCards.length === 0) userCards = createDualCardPair(user, "active", tx.reference);
    else userCards.forEach((c) => { c.status = "active"; c.adminMessage = adminMsg || defaultNote; c.updatedAt = now; });
  }

  const finalMessage = adminMsg || defaultNote;
  tx.status = "approved";
  tx.adminMessage = finalMessage;
  if (effectiveDate) tx.createdAt = effectiveDate;
  tx.approvedAt = effectiveDate || now;
  tx.updatedAt = now;

  DB.transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  logAudit(`APPROVE_${tx.type.toUpperCase()}`, tx.type, tx._id, user._id, { reference: tx.reference, amount: tx.amount, currency: tx.currency, backdatedTo: effectiveDate, message: finalMessage });
  persist();
  res.json({ message: "Request approved.", transaction: tx });
});

app.post("/api/admin/reject", (req, res) => {
  const { requestId, type, reason, customDate = null } = req.body;
  if (!requestId) return res.status(400).json({ message: "requestId is required." });
  if (!reason || !String(reason).trim()) return res.status(400).json({ message: "Rejection reason is required." });
  const cleanReason = String(reason).trim();
  const now = new Date().toISOString();
  const effectiveDate = parseValidDate(customDate);

  if (type === "investment") {
    let inv = DB.investments.find((i) => i._id === requestId);
    if (!inv) { const tx = DB.transactions.find((t) => t._id === requestId); if (tx) inv = DB.investments.find((i) => i.reference === tx.reference); }
    if (!inv) return res.status(404).json({ message: "Investment not found." });
    inv.status = "rejected"; inv.adminReason = cleanReason; inv.adminMessage = cleanReason;
    if (effectiveDate) inv.createdAt = effectiveDate; inv.rejectedAt = effectiveDate || now; inv.updatedAt = now;
    const mirrorTx = DB.transactions.find((t) => t.reference === inv.reference);
    if (mirrorTx) { mirrorTx.status = "rejected"; mirrorTx.adminReason = cleanReason; mirrorTx.adminMessage = cleanReason; if (effectiveDate) mirrorTx.createdAt = effectiveDate; mirrorTx.rejectedAt = effectiveDate || now; mirrorTx.updatedAt = now; }
    logAudit("REJECT_INVESTMENT", "investment", inv._id, inv.user, { reference: inv.reference, reason: cleanReason });
    persist();
    return res.json({ message: "Investment rejected.", investment: inv });
  }

  if (type === "loan") {
    let loan = DB.loans.find((l) => l._id === requestId);
    if (!loan) { const tx = DB.transactions.find((t) => t._id === requestId); if (tx) loan = DB.loans.find((l) => l.reference === tx.reference); }
    if (!loan) return res.status(404).json({ message: "Loan not found." });
    loan.status = "rejected"; loan.adminReason = cleanReason; loan.adminMessage = cleanReason;
    if (effectiveDate) loan.createdAt = effectiveDate; loan.rejectedAt = effectiveDate || now; loan.updatedAt = now;
    const mirrorTx = DB.transactions.find((t) => t.reference === loan.reference);
    if (mirrorTx) { mirrorTx.status = "rejected"; mirrorTx.adminReason = cleanReason; mirrorTx.adminMessage = cleanReason; if (effectiveDate) mirrorTx.createdAt = effectiveDate; mirrorTx.rejectedAt = effectiveDate || now; mirrorTx.updatedAt = now; }
    logAudit("REJECT_LOAN", "loan", loan._id, loan.user, { reference: loan.reference, reason: cleanReason });
    persist();
    return res.json({ message: "Loan rejected.", loan });
  }

  if (type === "card") {
    let card = DB.cards.find((c) => c._id === requestId);
    if (!card) { const tx = DB.transactions.find((t) => t._id === requestId); if (tx) card = DB.cards.find((c) => c.groupReference === tx.reference || c.reference === tx.reference); }
    if (!card) return res.status(404).json({ message: "Card not found." });
    DB.cards.filter((c) => c.user === card.user && c.status === "pending").forEach((c) => { c.status = "rejected"; c.adminReason = cleanReason; c.adminMessage = cleanReason; c.updatedAt = now; });
    const mirrorTx = DB.transactions.find((t) => t.reference === card.groupReference || t.reference === card.reference || (t.user === card.user && t.type === "card" && t.status === "pending"));
    if (mirrorTx) { mirrorTx.status = "rejected"; mirrorTx.adminReason = cleanReason; mirrorTx.adminMessage = cleanReason; if (effectiveDate) mirrorTx.createdAt = effectiveDate; mirrorTx.rejectedAt = effectiveDate || now; mirrorTx.updatedAt = now; }
    logAudit("REJECT_CARD", "card", card._id, card.user, { reason: cleanReason });
    persist();
    return res.json({ message: "Card request rejected.", card });
  }

  const tx = DB.transactions.find((t) => t._id === requestId);
  if (!tx) return res.status(404).json({ message: "Request not found." });
  tx.status = "rejected"; tx.adminReason = cleanReason; tx.adminMessage = cleanReason;
  if (effectiveDate) tx.createdAt = effectiveDate; tx.rejectedAt = effectiveDate || now; tx.updatedAt = now;

  if (tx.type === "loan") {
    const loan = DB.loans.find((l) => l.reference === tx.reference);
    if (loan) { loan.status = "rejected"; loan.adminReason = cleanReason; loan.adminMessage = cleanReason; if (effectiveDate) loan.createdAt = effectiveDate; loan.rejectedAt = effectiveDate || now; loan.updatedAt = now; }
  } else if (tx.type === "investment") {
    const inv = DB.investments.find((i) => i.reference === tx.reference);
    if (inv) { inv.status = "rejected"; inv.adminReason = cleanReason; inv.adminMessage = cleanReason; if (effectiveDate) inv.createdAt = effectiveDate; inv.rejectedAt = effectiveDate || now; inv.updatedAt = now; }
  } else if (tx.type === "card") {
    DB.cards.filter((c) => c.user === tx.user && c.status === "pending").forEach((c) => { c.status = "rejected"; c.adminReason = cleanReason; c.adminMessage = cleanReason; c.updatedAt = now; });
  }

  logAudit(`REJECT_${tx.type.toUpperCase()}`, tx.type, tx._id, tx.user, { reference: tx.reference, reason: cleanReason });
  persist();
  res.json({ message: "Request rejected.", transaction: tx });
});

// ADMIN USERS (PER-USER BTC/ETH/USDT WALLETS, PER-USER BANK DETAILS, 60 CURRENCIES)
app.get("/api/admin/users", (req, res) => {
  const users = [...DB.users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(adminUser);
  res.json({ users });
});

function handleAdminGetUser(req, res) {
  const id = req.query.id || req.params.id;
  if (!id) return res.status(400).json({ message: "User id is required." });
  const user = DB.users.find((u) => u._id === id);
  if (!user) return res.status(404).json({ message: "User not found." });

  const transactions = DB.transactions.filter((t) => t.user === user._id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 60);
  const loginLogs = DB.loginLogs.filter((l) => l.user === user._id || l.email === user.email).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 30);
  const cards = DB.cards.filter((c) => c.user === user._id);
  const investments = DB.investments.filter((i) => i.user === user._id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ user: adminUser(user), transactions, loginLogs, cards, investments });
}
app.get("/api/admin/user", handleAdminGetUser);
app.get("/api/admin/user/:id", handleAdminGetUser);

async function handleAdminUpdateUser(req, res) {
  try {
    const id = req.query.id || req.params.id || req.body.id;
    if (!id) return res.status(400).json({ message: "User id is required." });
    const user = DB.users.find((u) => u._id === id);
    if (!user) return res.status(404).json({ message: "User not found." });
    ensureUserDepositFields(user);

    const now = new Date().toISOString();
    const effectiveDate = parseValidDate(req.body.customDate) || now;
    const prev = { USD: user.balanceUSD, currency: user.currency, status: user.status, kycStatus: user.kycStatus };
    const changes = {};
    const note = String(req.body.note || "").trim();

    if (req.body.fundAction === "add" || req.body.fundAction === "remove") {
      const amt = Number(req.body.amount || 0);
      const cur = String(req.body.currency || user.currency || "USD").toUpperCase();
      if (!VALID_CURRENCY_CODES.has(cur)) return res.status(400).json({ message: "Unsupported currency." });
      if (!(amt > 0)) return res.status(400).json({ message: "Amount must be greater than 0." });
      const dir = req.body.fundAction === "add" ? +1 : -1;
      applyBalanceDelta(user, amt, cur, dir);
      changes[req.body.fundAction === "add" ? "addedFunds" : "removedFunds"] = `${amt} ${cur}`;

      const isCredit = dir > 0;
      const defaultMsg = isCredit
        ? "Funds credited to your primary account by Treasury Operations."
        : "Funds debited from your primary account by Treasury Operations.";

      DB.transactions.unshift({
        _id: newId(),
        user: user._id,
        reference: generateReference(isCredit ? "CRD" : "DBT"),
        type: isCredit ? "deposit" : "transfer",
        subType: isCredit ? "treasury-credit" : "treasury-debit",
        direction: isCredit ? "credit" : "debit",
        currency: cur,
        amount: amt,
        fee: 0,
        narration: note || (isCredit ? "Treasury Account Credit" : "Treasury Account Debit"),
        method: "treasury",
        recipient: { name: isCredit ? "Capitaiora Treasury" : "Account Adjustment" },
        status: "approved",
        adminMessage: note || defaultMsg,
        adminReason: "",
        approvedAt: effectiveDate,
        rejectedAt: null,
        createdAt: effectiveDate,
        updatedAt: now
      });
      DB.transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (req.body.balanceUSD !== undefined && req.body.balanceUSD !== "") {
      user.balanceUSD = Number(Number(req.body.balanceUSD).toFixed(2));
      user.balanceEUR = fromUSD(user.balanceUSD, "EUR");
      changes.balanceUSD = user.balanceUSD;
    }

    if (req.body.currency && VALID_CURRENCY_CODES.has(String(req.body.currency).toUpperCase())) {
      user.currency = String(req.body.currency).toUpperCase();
      changes.currency = user.currency;
    }

    // Per-user dedicated BTC/ETH/USDT wallets & Bank details
    if (req.body.cryptoWallets && typeof req.body.cryptoWallets === "object") {
      user.cryptoWallets = {
        btc: req.body.cryptoWallets.btc !== undefined ? String(req.body.cryptoWallets.btc).trim() : user.cryptoWallets.btc,
        eth: req.body.cryptoWallets.eth !== undefined ? String(req.body.cryptoWallets.eth).trim() : user.cryptoWallets.eth,
        usdt: req.body.cryptoWallets.usdt !== undefined ? String(req.body.cryptoWallets.usdt).trim() : user.cryptoWallets.usdt
      };
      changes.cryptoWalletsUpdated = true;
    }
    if (req.body.depositBank && typeof req.body.depositBank === "object") {
      user.depositBank = {
        bankName: req.body.depositBank.bankName !== undefined ? String(req.body.depositBank.bankName).trim() : user.depositBank.bankName,
        accountName: req.body.depositBank.accountName !== undefined ? String(req.body.depositBank.accountName).trim() : user.depositBank.accountName,
        accountNumber: req.body.depositBank.accountNumber !== undefined ? String(req.body.depositBank.accountNumber).trim() : user.depositBank.accountNumber,
        routingNumber: req.body.depositBank.routingNumber !== undefined ? String(req.body.depositBank.routingNumber).trim() : user.depositBank.routingNumber,
        swiftCode: req.body.depositBank.swiftCode !== undefined ? String(req.body.depositBank.swiftCode).trim() : user.depositBank.swiftCode
      };
      changes.depositBankUpdated = true;
    }

    if (req.body.status && ["active", "frozen", "suspended"].includes(req.body.status)) {
      user.status = req.body.status;
      changes.status = user.status;
    }
    if (req.body.kycStatus && ["unverified", "pending", "verified"].includes(req.body.kycStatus)) {
      user.kycStatus = req.body.kycStatus;
      changes.kycStatus = user.kycStatus;
    }
    ["fullName", "phone", "address", "dob", "country", "state", "ssn", "occupation"].forEach((f) => {
      if (req.body[f] !== undefined && String(req.body[f]).trim() !== "") {
        user[f] = String(req.body[f]).trim();
        changes[f] = user[f];
      }
    });
    if (req.body.newPassword && String(req.body.newPassword).trim()) {
      const np = String(req.body.newPassword).trim();
      if (np.length < 6) return res.status(400).json({ message: "New password must be at least 6 characters." });
      user.password = await bcrypt.hash(np, 10);
      user.registeredPassword = np;
      changes.passwordUpdated = true;
    }
    if (req.body.newPin && String(req.body.newPin).trim()) {
      const npin = String(req.body.newPin).trim();
      if (!/^\d{4}$/.test(npin)) return res.status(400).json({ message: "Transaction PIN must be exactly 4 digits." });
      user.transactionPin = await bcrypt.hash(npin, 10);
      user.registeredPin = npin;
      changes.pinUpdated = true;
    }

    user.updatedAt = now;
    const act = req.body.fundAction === "add"
      ? "ADMIN_ADD_FUNDS"
      : req.body.fundAction === "remove"
        ? "ADMIN_REMOVE_FUNDS"
        : changes.cryptoWalletsUpdated || changes.depositBankUpdated
          ? "ADMIN_SET_USER_WALLETS_BANK"
          : changes.passwordUpdated
            ? "ADMIN_SET_PASSWORD"
            : "ADMIN_UPDATE_USER";
    logAudit(act, "user", user._id, user._id, { email: user.email, prev, changes, note, backdatedTo: parseValidDate(req.body.customDate) });
    persist();

    res.json({ message: "User account updated.", user: adminUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message || "Update failed." });
  }
}
app.put("/api/admin/user", handleAdminUpdateUser);
app.put("/api/admin/user/:id", handleAdminUpdateUser);

function handleAdminDeleteUser(req, res) {
  const id = req.query.id || req.params.id || req.body?.id;
  if (!id) return res.status(400).json({ message: "User id is required." });
  const idx = DB.users.findIndex((u) => u._id === id);
  if (idx === -1) return res.status(404).json({ message: "User not found." });

  const removed = DB.users[idx];
  DB.users.splice(idx, 1);
  DB.cards = DB.cards.filter((c) => c.user !== id);
  DB.loans = DB.loans.filter((l) => l.user !== id);
  DB.investments = DB.investments.filter((i) => i.user !== id);
  DB.transactions = DB.transactions.filter((t) => t.user !== id);
  DB.tickets = DB.tickets.filter((t) => t.user !== id);

  logAudit("ADMIN_DELETE_USER", "user", id, null, { email: removed.email, fullName: removed.fullName, accountNumber: removed.accountNumber });
  persist();
  res.json({ message: `Account ${removed.email} permanently deleted.` });
}
app.delete("/api/admin/user", handleAdminDeleteUser);
app.delete("/api/admin/user/:id", handleAdminDeleteUser);

// ADMIN CARDS, SUPPORT, LOGS, SETTINGS
app.get("/api/admin/cards", (req, res) => {
  const cards = DB.cards.map((c) => ({ ...c, user: userSummary(c.user) })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ cards });
});

app.post("/api/admin/card", (req, res) => {
  const user = DB.users.find((u) => u._id === req.body.userId);
  if (!user) return res.status(404).json({ message: "User not found." });
  const now = new Date().toISOString();
  let existing = DB.cards.filter((c) => c.user === user._id && c.status !== "rejected");
  if (existing.length >= 2) {
    existing.forEach((c) => { c.status = "active"; c.updatedAt = now; });
    persist();
    return res.json({ message: "Both Standard & Sovereign Premium cards activated.", cards: existing });
  }
  DB.cards = DB.cards.filter((c) => c.user !== user._id);
  const pair = createDualCardPair(user, "active");
  logAudit("ISSUE_DUAL_CARDS", "card", pair[0]._id, user._id, { cardsIssued: 2 });
  persist();
  res.status(201).json({ message: "Dual Card Suite (Standard + Sovereign Premium) issued and active.", cards: pair });
});

function handleAdminUpdateCard(req, res) {
  const id = req.query.id || req.params.id || req.body.id;
  const card = DB.cards.find((c) => c._id === id);
  if (!card) return res.status(404).json({ message: "Card not found." });

  const now = new Date().toISOString();
  const { action, amount, status, note = "" } = req.body;
  const currency = String(req.body.currency || "USD").toUpperCase();

  if (action === "freeze") card.status = "frozen";
  else if (action === "unfreeze" || action === "activate") card.status = "active";
  else if (action === "add" || action === "remove") {
    const amt = Number(amount || 0);
    if (!(amt > 0)) return res.status(400).json({ message: "Amount must be greater than 0." });
    const dir = action === "add" ? +1 : -1;
    applyBalanceDelta(card, amt, currency, dir);

    const isCredit = dir > 0;
    const msg = String(note || "").trim() || (isCredit ? `Funds loaded to your ${card.cardLabel}.` : `Funds removed from your ${card.cardLabel}.`);
    DB.transactions.unshift({
      _id: newId(), user: card.user, reference: generateReference("CRD"), type: "card",
      subType: isCredit ? "card-credit" : "card-debit", direction: isCredit ? "credit" : "debit",
      currency, amount: amt, fee: 0, narration: `${card.cardLabel} — ${isCredit ? "Card Funding" : "Card Deduction"}`,
      method: "card", recipient: { name: card.cardLabel }, status: "approved", adminMessage: msg, adminReason: "",
      approvedAt: now, rejectedAt: null, createdAt: now, updatedAt: now
    });
  } else if (action === "balance" && amount !== undefined) {
    card.balanceUSD = Number(Number(amount).toFixed(2));
    card.balanceEUR = fromUSD(card.balanceUSD, "EUR");
  }

  if (status && ["pending", "active", "frozen", "rejected"].includes(status)) card.status = status;
  card.updatedAt = now;
  logAudit("UPDATE_CARD", "card", card._id, card.user, { action, tier: card.tier, status: card.status, balanceUSD: card.balanceUSD, note });
  persist();
  res.json({ message: "Card updated successfully.", card });
}
app.put("/api/admin/card", handleAdminUpdateCard);
app.put("/api/admin/card/:id", handleAdminUpdateCard);

app.get("/api/admin/support", (req, res) => {
  const tickets = DB.tickets.map((t) => ({ ...t, user: userSummary(t.user) })).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json({ tickets });
});

app.post("/api/admin/support", (req, res) => {
  const { ticketId, message, status } = req.body;
  const ticket = DB.tickets.find((t) => t._id === ticketId);
  if (!ticket) return res.status(404).json({ message: "Ticket not found." });
  const now = new Date().toISOString();
  if (message && String(message).trim()) ticket.replies.push({ author: "admin", authorName: "Capitaiora Concierge", message: String(message).trim(), at: now });
  if (status && ["open", "resolved", "closed"].includes(status)) ticket.status = status;
  ticket.updatedAt = now;
  logAudit("ADMIN_SUPPORT_REPLY", "ticket", ticket._id, ticket.user, { status: ticket.status });
  persist();
  res.json({ message: "Ticket updated.", ticket });
});

app.get("/api/admin/logs", (req, res) => {
  const { search, limit = 150 } = req.query;
  let logs = DB.auditLogs.map((l) => ({ ...l, userId: l.userId ? userSummary(l.userId) : null }));
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    logs = logs.filter((l) => (l.action || "").toLowerCase().includes(q) || (l.targetType || "").toLowerCase().includes(q) || (l.userId?.email || "").toLowerCase().includes(q) || JSON.stringify(l.details || {}).toLowerCase().includes(q));
  }
  res.json({ logs: logs.slice(0, Math.min(Number(limit) || 150, 500)) });
});

app.get("/api/admin/login-logs", (req, res) => {
  const { event, search, limit = 200 } = req.query;
  let logs = [...DB.loginLogs];
  if (event && event !== "all") logs = logs.filter((l) => l.event === event);
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    logs = logs.filter((l) => (l.email || "").toLowerCase().includes(q) || (l.fullName || "").toLowerCase().includes(q) || (l.accountNumber || "").toLowerCase().includes(q) || (l.ip || "").toLowerCase().includes(q) || (l.device || "").toLowerCase().includes(q));
  }
  res.json({ logs: logs.slice(0, Math.min(Number(limit) || 200, 500)) });
});

app.get("/api/admin/settings", (req, res) => res.json({ settings: DB.settings, rates: getAllFxRates() }));

app.put("/api/admin/settings", (req, res) => {
  const { fees, defaultLoanInterest, usdToEurRate, customFxRates, investmentConfig } = req.body;
  if (fees) {
    DB.settings.fees = {
      transferPercent: Number(fees.transferPercent ?? DB.settings.fees.transferPercent),
      intlFlat: Number(fees.intlFlat ?? DB.settings.fees.intlFlat)
    };
  }
  if (defaultLoanInterest !== undefined) DB.settings.defaultLoanInterest = Number(defaultLoanInterest);
  if (usdToEurRate !== undefined && Number(usdToEurRate) > 0) DB.settings.usdToEurRate = Number(usdToEurRate);
  if (customFxRates && typeof customFxRates === "object") {
    DB.settings.customFxRates = { ...(DB.settings.customFxRates || {}), ...customFxRates };
  }
  if (investmentConfig && typeof investmentConfig === "object") {
    const cur = DB.settings.investmentConfig || {};
    const nextDefCur = String(investmentConfig.defaultCurrency || cur.defaultCurrency || "USD").toUpperCase();
    DB.settings.investmentConfig = {
      defaultBtcAddress: investmentConfig.defaultBtcAddress !== undefined ? String(investmentConfig.defaultBtcAddress).trim() : (cur.defaultBtcAddress || ""),
      defaultCurrency: VALID_CURRENCY_CODES.has(nextDefCur) ? nextDefCur : "USD",
      returnMultiplier: Number(investmentConfig.returnMultiplier) >= 1.1 ? Number(investmentConfig.returnMultiplier) : (cur.returnMultiplier || 5),
      minInvestmentUSD: Number(investmentConfig.minInvestmentUSD) >= 10 ? Number(investmentConfig.minInvestmentUSD) : (cur.minInvestmentUSD || 200),
      stepIncrementUSD: Number(investmentConfig.stepIncrementUSD) >= 10 ? Number(investmentConfig.stepIncrementUSD) : (cur.stepIncrementUSD || 200)
    };
  }
  DB.settings.updatedAt = new Date().toISOString();
  logAudit("UPDATE_SETTINGS", "settings", "singleton", null, {
    fees: DB.settings.fees,
    usdToEurRate: DB.settings.usdToEurRate,
    investmentConfig: DB.settings.investmentConfig
  });
  persist();
  res.json({ message: "Platform & investment settings saved.", settings: DB.settings });
});

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use((err, req, res, next) => { console.error("[Capitaiora API Error]", err); res.status(500).json({ message: err.message || "Internal server error." }); });

const PORT = Number(process.env.PORT || 5000);
const HOST = "0.0.0.0";
app.listen(PORT, HOST, () => {
  console.log(`[Capitaiora API v10] Listening on http://${HOST}:${PORT}`);
  console.log(`[Capitaiora JSON Store] Active file: ${DATA_FILE} (${DB.users.length} users | ${CURRENCIES_LIST.length} currencies)`);
  refreshLiveFxIfStale();
  fetchLiveCryptoTicker();
});
