import { useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Search,
  AlertTriangle,
  ExternalLink,
  MapPin,
  Tag,
} from 'lucide-react';
import { fetchNews, NEWS_CATEGORIES, categoryLabel, territoryLabel } from '@/api/news';
import type { NewsCategory, NewsItem, NewsTerritory } from '@/types';

type TerritoryFilter = 'all' | NewsTerritory;

const territoryFilters: Array<{ id: TerritoryFilter; label: string }> = [
  { id: 'all', label: 'Все новости' },
  { id: 'district', label: 'Академический' },
  { id: 'city', label: 'Екатеринбург' },
];

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'дата неизвестна';
  return d.toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function NewsCard({ item }: { item: NewsItem }) {
  const content = (
    <article className="rounded-2xl border border-white/15 bg-white/[0.09] p-3.5 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.3)] transition-transform duration-200 active:scale-[0.98]">
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-emerald-500/15 border border-emerald-400/25 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
          {territoryLabel(item.territory)}
        </span>
        <span className="rounded-full bg-white/10 border border-white/10 px-2 py-0.5 text-[10px] text-white/70">
          {categoryLabel(item.category)}
        </span>
        {item.isDemo && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-300/30 px-2 py-0.5 text-[10px] font-semibold text-amber-200 uppercase tracking-wide">
            <AlertTriangle size={10} />
            Демо
          </span>
        )}
      </div>

      <h3 className="mb-1 text-[15px] font-semibold leading-snug text-white">{item.title}</h3>
      {item.summary && (
        <p className="mb-2 line-clamp-3 text-[13px] leading-relaxed text-white/65">{item.summary}</p>
      )}

      <div className="flex items-center justify-between gap-2 text-[11px] text-white/45">
        <span className="truncate">
          {item.source} · {formatDateTime(item.publishedAt)}
        </span>
        {!item.isDemo && item.url && (
          <span className="flex shrink-0 items-center gap-1 text-emerald-300">
            Открыть
            <ExternalLink size={11} />
          </span>
        )}
      </div>
    </article>
  );

  return !item.isDemo && item.url ? (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className="block">
      {content}
    </a>
  ) : (
    content
  );
}

export default function NewsFeed({ compact = false }: { compact?: boolean }) {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [territory, setTerritory] = useState<TerritoryFilter>('all');
  const [category, setCategory] = useState<NewsCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchNews();
      setItems(result.items);
      setFailedSources(result.failedSources);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить новости');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items;
    if (compact) {
      list = list.filter((n) => n.territory === 'district');
    } else if (territory !== 'all') {
      list = list.filter((n) => n.territory === territory);
    }
    if (category !== 'all') {
      list = list.filter((n) => n.category === category);
    }
    if (q) {
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q) ||
          n.source.toLowerCase().includes(q)
      );
    }
    // Приоритет: сначала Академический, затем остальные Екатеринбург; внутри — по дате.
    const byTerritory = (n: NewsItem) => (n.territory === 'district' ? 0 : 1);
    return [...list].sort((a, b) => {
      const t = byTerritory(a) - byTerritory(b);
      if (t !== 0) return t;
      return (b.publishedAt || '').localeCompare(a.publishedAt || '');
    });
  }, [items, territory, category, query, compact]);

  if (compact) {
    return (
      <div className="space-y-3">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-4 text-[13px] text-white/50">
            <RefreshCw size={14} className="animate-spin" />
            Загружаем новости…
          </div>
        )}
        {!loading && visible.length === 0 && (
          <p className="py-2 text-center text-[13px] text-white/50">
            Свежих новостей района пока нет.
          </p>
        )}
        {visible.slice(0, 2).map((n) => (
          <NewsCard key={n.id} item={n} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по новостям"
          className="w-full rounded-full border border-white/15 bg-white/[0.09] py-2.5 pl-9 pr-4 text-[13px] text-white placeholder-white/40 outline-none backdrop-blur-md transition-colors focus:border-emerald-400/50"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {territoryFilters.map((f) => (
          <button
            key={f.id}
            onClick={() => setTerritory(f.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-95 ${
              territory === f.id
                ? 'bg-emerald-500 text-white'
                : 'bg-white/10 text-white/70 hover:bg-white/15'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          onClick={() => setCategory('all')}
          className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] transition-all duration-200 active:scale-95 ${
            category === 'all'
              ? 'bg-emerald-500/90 text-white'
              : 'bg-white/10 text-white/70 hover:bg-white/15'
          }`}
        >
          Все категории
        </button>
        {NEWS_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] transition-all duration-200 active:scale-95 ${
              category === c.id
                ? 'bg-emerald-500/90 text-white'
                : 'bg-white/10 text-white/70 hover:bg-white/15'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between px-1">
        <p className="text-[11px] text-white/45">
          Найдено: {visible.length}
          {territory === 'all' && !category && ' · сначала Академический'}
        </p>
        <button
          onClick={load}
          className="flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 border border-white/10 px-3 py-1.5 text-xs text-white/80 transition-all duration-200"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Обновить
        </button>
      </div>

      {failedSources.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-[12px] text-amber-200">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Часть источников недоступна: {failedSources.join(', ')}. Показаны доступные новости.
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-[12px] text-rose-200">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-6 text-[13px] text-white/50">
          <RefreshCw size={14} className="animate-spin" />
          Загружаем новости…
        </div>
      )}

      {!loading && visible.length === 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-6 text-center backdrop-blur-md">
          <Search size={20} className="mx-auto mb-2 text-white/40" />
          <p className="text-[13px] text-white/55">
            {query
              ? 'По запросу ничего не найдено. Попробуйте изменить формулировку.'
              : 'Новостей в этой категории пока нет.'}
          </p>
        </div>
      )}

      {!loading && visible.map((n) => (
        <NewsCard key={n.id} item={n} />
      ))}

      <p className="flex items-start gap-1.5 px-1 pt-1 text-[11px] leading-snug text-white/40">
        <Tag size={11} className="mt-0.5 shrink-0" />
        Новости берутся из реальных источников (URA.RU и другие). Публикации, помеченные «ДЕМО», —
        демонстрационные примеры, не выдаются за реальные.
      </p>
    </div>
  );
}
