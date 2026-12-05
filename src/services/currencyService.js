// Base rates relative to 1 INR (indicative reference rates)
export const CURRENCY_RATES = {
  INR: { symbol: "₹", name: "Indian Rupee", rateFromINR: 1 },
  USD: { symbol: "$", name: "US Dollar", rateFromINR: 0.0117 },
  EUR: { symbol: "€", name: "Euro", rateFromINR: 0.0108 },
  GBP: { symbol: "£", name: "British Pound", rateFromINR: 0.0092 },
  AED: { symbol: "د.إ", name: "UAE Dirham", rateFromINR: 0.043 },
  SGD: { symbol: "S$", name: "Singapore Dollar", rateFromINR: 0.0157 },
  THB: { symbol: "฿", name: "Thai Baht", rateFromINR: 0.398 },
  JPY: { symbol: "¥", name: "Japanese Yen", rateFromINR: 1.76 },
  AUD: { symbol: "A$", name: "Australian Dollar", rateFromINR: 0.018 },
  CAD: { symbol: "C$", name: "Canadian Dollar", rateFromINR: 0.0163 },
};

export const CURRENCIES = Object.keys(CURRENCY_RATES);

export const convertCurrency = (amount, from = "INR", to = "USD") => {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }

  const fromRate = CURRENCY_RATES[from]?.rateFromINR || 1;
  const toRate = CURRENCY_RATES[to]?.rateFromINR || 1;

  const amountInINR = numeric / fromRate;
  return amountInINR * toRate;
};
