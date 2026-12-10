import type { CurrencyRate } from '@/types';

const CBR_DAILY_URL = 'https://www.cbr-xml-daily.ru/daily_json.js';

export const FALLBACK_RATES: CurrencyRate[] = [
  { code: 'USD', name: 'Доллар США', symbol: '$', value: 0, previous: 0, isDemo: true },
  { code: 'EUR', name: 'Евро', symbol: '€', value: 0, previous: 0, isDemo: true },
  { code: 'CNY', name: 'Юань', symbol: '¥', value: 0, previous: 0, isDemo: true },
];

export async function fetchCbrRates(): Promise<{ rates: CurrencyRate[]; date: string }> {
  const response = await fetch(CBR_DAILY_URL);
  if (!response.ok) {
    throw new Error(`ЦБ РФ недоступен (код ${response.status})`);
  }
  const data = await response.json();
  const valute = data?.Valute;
  if (!valute?.USD || !valute?.EUR || !valute?.CNY) {
    throw new Error('Некорректный ответ от ЦБ РФ');
  }

  const map: Record<string, { name: string; symbol: string }> = {
    USD: { name: 'Доллар США', symbol: '$' },
    EUR: { name: 'Евро', symbol: '€' },
    CNY: { name: 'Юань', symbol: '¥' },
  };

  const rates = (['USD', 'EUR', 'CNY'] as const).map((code) => ({
    code,
    name: map[code].name,
    symbol: map[code].symbol,
    value: valute[code].Value / valute[code].Nominal,
    previous: valute[code].Previous / valute[code].Nominal,
    isDemo: false,
  }));

  return { rates, date: data.Date ?? '' };
}
