import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ExchangeRate, getExchangeRates, getSetting, saveExchangeRates, setSetting } from '@/database';

export const CURRENCIES = [
  { code: 'MXN', name: 'Peso mexicano' },
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'EUR', name: 'Euro' },
  { code: 'CAD', name: 'Dólar canadiense' },
  { code: 'GBP', name: 'Libra esterlina' },
  { code: 'JPY', name: 'Yen japonés' },
] as const;
export type CurrencyCode = typeof CURRENCIES[number]['code'];

type CurrencyContextValue = {
  currency: CurrencyCode;
  rates: Record<string, number>;
  rateDate: string;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
  refreshRates: () => Promise<Record<string, number>>;
  toBaseMinor: (majorAmount: number, currency: CurrencyCode) => number;
  fromBaseMajor: (baseMinor: number) => number;
  minorUnits: (currency: CurrencyCode) => number;
  formatBase: (baseMinor: number) => string;
  formatOriginal: (minorAmount: number, currency: CurrencyCode | string) => string;
};
const CurrencyContext = createContext<CurrencyContextValue | null>(null);
const CurrencyRefreshingContext = createContext<boolean | null>(null);
const numberFormatters = new Map<string, Intl.NumberFormat>();
const fractionDigitsCache = new Map<string, number>();
function getCurrencyFormatter(code: string) {
  let formatter = numberFormatters.get(code);
  if (!formatter) {
    formatter = new Intl.NumberFormat('es-MX', { style: 'currency', currency: code });
    numberFormatters.set(code, formatter);
  }
  return formatter;
}
// resolvedOptions() allocates a new object on every call, and this runs once per
// row in lists, so the digit count is resolved once per currency.
function getFractionDigits(code: string) {
  let digits = fractionDigitsCache.get(code);
  if (digits === undefined) {
    digits = getCurrencyFormatter(code).resolvedOptions().maximumFractionDigits ?? 2;
    fractionDigitsCache.set(code, digits);
  }
  return digits;
}
// Hermes ships Intl.NumberFormat.prototype.formatToParts on Android only
// (facebook/hermes doc/IntlAPIs.md), and calling it on iOS throws
// "undefined is not a function". The symbol is derived from format(), which
// both platforms implement, and cached because it is read once per option row.
const currencySymbols = new Map<string, string>();
export function currencySymbol(code: string): string {
  let symbol = currencySymbols.get(code);
  if (symbol === undefined) {
    try {
      symbol = getCurrencyFormatter(code).format(0).replace(/[\d\s.,-]/g, '') || code;
    } catch {
      symbol = code;
    }
    currencySymbols.set(code, symbol);
  }
  return symbol;
}
const rateUrl = `https://api.frankfurter.dev/v2/rates?base=MXN&quotes=${CURRENCIES.filter(item => item.code !== 'MXN').map(item => item.code).join(',')}`;

export function CurrencyProvider({ children }: PropsWithChildren) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('MXN');
  const [rates, setRates] = useState<Record<string, number>>({ MXN: 1 });
  const [rateDate, setRateDate] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const refreshRates = useCallback(async (): Promise<Record<string, number>> => {
    setRefreshing(true);
    try {
      const response = await fetch(rateUrl);
      if (!response.ok) throw new Error('No se pudieron consultar los tipos de cambio.');
      const records = await response.json() as { date: string; base: string; quote: string; rate: number }[];
      if (!records.length) throw new Error('La API no devolvió tipos de cambio.');
      const nextRates = Object.fromEntries(records.map(record => [record.quote.toUpperCase(), record.rate]));
      const date = records[0].date;
      await saveExchangeRates(date, nextRates);
      const refreshedRates = { MXN: 1, ...nextRates };
      setRates(refreshedRates);
      setRateDate(date);
      return refreshedRates;
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const initialize = async () => {
      const [savedCurrency, savedRates] = await Promise.all([getSetting('preferred_currency', 'MXN'), getExchangeRates()]);
      if (!mounted) return;
      const rateMap = Object.fromEntries(savedRates.map((rate: ExchangeRate) => [rate.currency, rate.rate]));
      setRates({ MXN: 1, ...rateMap });
      setRateDate(savedRates.find(rate => rate.currency !== 'MXN')?.date ?? '');
      if (CURRENCIES.some(item => item.code === savedCurrency) && (savedCurrency === 'MXN' || rateMap[savedCurrency])) setCurrencyState(savedCurrency as CurrencyCode);
      try {
        const refreshedRates = await refreshRates();
        if (mounted && CURRENCIES.some(item => item.code === savedCurrency) && (savedCurrency === 'MXN' || refreshedRates[savedCurrency])) setCurrencyState(savedCurrency as CurrencyCode);
      } catch { /* Use the latest rate saved on this device when offline. */ }
    };
    initialize().catch(() => {});
    return () => { mounted = false; };
  }, [refreshRates]);

  const setCurrency = useCallback(async (next: CurrencyCode) => {
    if (next !== 'MXN' && !rates[next]) throw new Error('El tipo de cambio de esta moneda aún no está disponible.');
    await setSetting('preferred_currency', next);
    setCurrencyState(next);
  }, [rates]);

  const value = useMemo<CurrencyContextValue>(() => {
    const fractionDigits = (code: string) => getFractionDigits(code);
    const minorUnits = (code: CurrencyCode) => 10 ** fractionDigits(code);
    return {
      currency, rates, rateDate, setCurrency, refreshRates, minorUnits,
      toBaseMinor: (majorAmount, code) => {
        const rate = code === 'MXN' ? 1 : rates[code];
        if (!rate) throw new Error(`No hay tipo de cambio disponible para ${code}.`);
        return Math.round(majorAmount / rate * 100);
      },
      fromBaseMajor: baseMinor => baseMinor / 100 * (currency === 'MXN' ? 1 : (rates[currency] ?? 1)),
      formatBase: baseMinor => getCurrencyFormatter(currency).format(baseMinor / 100 * (currency === 'MXN' ? 1 : (rates[currency] ?? 1))),
      formatOriginal: (minorAmount, code) => getCurrencyFormatter(code).format(minorAmount / (10 ** fractionDigits(code))),
    };
  }, [currency, rateDate, rates, refreshRates, setCurrency]);

  return <CurrencyContext.Provider value={value}>
    <CurrencyRefreshingContext.Provider value={refreshing}>{children}</CurrencyRefreshingContext.Provider>
  </CurrencyContext.Provider>;
}

export function useCurrency() {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error('useCurrency debe usarse dentro de CurrencyProvider.');
  return value;
}

export function useCurrencyRefreshing() {
  const value = useContext(CurrencyRefreshingContext);
  if (value === null) throw new Error('useCurrencyRefreshing debe usarse dentro de CurrencyProvider.');
  return value;
}
