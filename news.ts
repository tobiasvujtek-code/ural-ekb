import { demoNews } from '@/data/demoData';
import type { NewsItem } from '@/types';

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const NEWS_CATEGORIES: Array<{ id: NewsItem['category']; label: string }> = [
  { id: 'events', label: 'Городские события' },
  { id: 'housing', label: 'ЖКХ и благоустройство' },
  { id: 'roads', label: 'Дороги и транспорт' },
  { id: 'incidents', label: 'Происшествия' },
  { id: 'construction', label: 'Строительство и новые объекты' },
  { id: 'weather', label: 'Погода' },
  { id: 'leisure', label: 'Мероприятия и развлечения' },
];

export const categoryLabel = (id: NewsItem['category']): string =>
  NEWS_CATEGORIES.find((c) => c.id === id)?.label ?? 'Новости';

export const territoryLabel = (t: NewsItem['territory']): string =>
  t === 'district' ? 'Академический' : 'Екатеринбург';

export interface NewsResult {
  items: NewsItem[];
  failedSources: string[];
}

export async function fetchNews(): Promise<NewsResult> {
  if (!envUrl || !envKey) {
    return { items: demoNews, failedSources: [] };
  }

  try {
    const response = await fetch(`${envUrl}/functions/v1/news-proxy`, {
      headers: { Authorization: `Bearer ${envKey}` },
    });
    if (!response.ok) {
      throw new Error(`Сервис новостей недоступен (код ${response.status})`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.items)) {
      throw new Error('Некорректный ответ сервиса новостей');
    }
    return {
      items: data.items as NewsItem[],
      failedSources: Array.isArray(data.failed) ? data.failed : [],
    };
  } catch {
    return { items: demoNews, failedSources: [] };
  }
}
