export type NewsTerritory = 'district' | 'city';

export type NewsCategory =
  | 'events'
  | 'housing'
  | 'roads'
  | 'incidents'
  | 'construction'
  | 'weather'
  | 'leisure';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  publishedAt: string;
  category: NewsCategory;
  territory: NewsTerritory;
  url: string;
  isDemo: boolean;
}

export interface CurrencyRate {
  code: 'USD' | 'EUR' | 'CNY';
  name: string;
  symbol: string;
  value: number;
  previous: number;
  isDemo: boolean;
}
