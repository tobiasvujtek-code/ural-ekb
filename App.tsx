import { useEffect, useState } from 'react';
import {
  RefreshCw,
  MapPin,
  Fuel,
  Newspaper,
  Home,
  Settings,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Navigation,
  LocateFixed,
  CheckCircle2,
} from 'lucide-react';
import { fetchCbrRates, FALLBACK_RATES } from '@/api/cbr';
import NewsFeed from '@/components/NewsFeed';
import { formatRate } from '@/utils/format';
import type { CurrencyRate } from '@/types';

const BG_URL =
  'https://images.pexels.com/photos/11253980/pexels-photo-11253980.jpeg?auto=compress&cs=tinysrgb&w=1200';

type Tab = 'home' | 'news' | 'stations' | 'settings';

type StationState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'denied'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; lat: number; lon: number };

const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Главная', icon: <Home size={20} /> },
  { id: 'news', label: 'Новости', icon: <Newspaper size={20} /> },
  { id: 'stations', label: 'Заправки', icon: <Fuel size={20} /> },
  { id: 'settings', label: 'Настройки', icon: <Settings size={20} /> },
];

function RefreshButton({ onClick, loading, label }: { onClick: () => void; loading: boolean; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 border border-white/10 px-3 py-1.5 text-xs text-white/80 transition-all duration-200"
    >
      <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
      Обновить
    </button>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-white/15 bg-white/[0.09] backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </div>
  );
}

function CurrencyRates({
  rates,
  updatedAt,
  loading,
  error,
  onUpdate,
}: {
  rates: CurrencyRate[];
  updatedAt: string | null;
  loading: boolean;
  error: string | null;
  onUpdate: () => void;
}) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Курсы валют</h2>
        <RefreshButton onClick={onUpdate} loading={loading} label="Обновить курсы валют" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {rates.map((r) => {
          const diff = r.value - r.previous;
          const trend =
            r.value === 0 || r.previous === 0 ? 'flat' : diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
          const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
          const trendColor =
            trend === 'up' ? 'text-rose-300' : trend === 'down' ? 'text-emerald-300' : 'text-white/40';
          return (
            <div key={r.code} className="rounded-xl bg-white/5 border border-white/10 p-2.5">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-white/80">{r.code}</span>
                <span className="text-sm text-white/50">{r.symbol}</span>
              </div>
              {r.value > 0 ? (
                <>
                  <div className="text-base font-semibold text-white tabular-nums">{formatRate(r.value)} ₽</div>
                  <div className={`mt-0.5 flex items-center gap-0.5 text-[10px] ${trendColor}`}>
                    <TrendIcon size={10} />
                    {trend !== 'flat' && `${diff > 0 ? '+' : ''}${formatRate(diff)}`}
                  </div>
                </>
              ) : (
                <div className="py-2 text-center text-[11px] text-white/40">нет данных</div>
              )}
            </div>
          );
        })}
      </div>
      {error ? (
        <p className="mt-2 text-[11px] leading-snug text-amber-200/80">
          {error} Нажмите «Обновить», чтобы повторить попытку.
        </p>
      ) : updatedAt ? (
        <p className="mt-2 flex items-center gap-1 text-[11px] text-white/45">
          <CheckCircle2 size={11} className="text-emerald-400" />
          Данные Банка России, обновлены {updatedAt}
        </p>
      ) : null}
    </Card>
  );
}

function StationCard({
  state,
  onRequest,
}: {
  state: StationState;
  onRequest: () => void;
}) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">Ближайшая АЗС Газпромнефть</h2>
        <Fuel size={16} className="text-white/40" />
      </div>

      {state.status === 'idle' && (
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-center">
          <LocateFixed size={20} className="mx-auto mb-2 text-emerald-300" />
          <p className="mb-3 text-[13px] leading-relaxed text-white/65">
            Чтобы найти ближайшую заправку и расстояние до неё, разрешите доступ к геолокации.
          </p>
          <button
            onClick={onRequest}
            className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-medium text-white transition-all duration-200 hover:bg-emerald-400 active:scale-95"
          >
            Определить моё местоположение
          </button>
        </div>
      )}

      {state.status === 'locating' && (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-white/5 border border-white/10 p-4 text-[13px] text-white/60">
          <RefreshCw size={14} className="animate-spin" />
          Определяем местоположение…
        </div>
      )}

      {state.status === 'denied' && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 p-4">
          <div className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-amber-200">
            <AlertTriangle size={14} />
            Геолокация недоступна
          </div>
          <p className="text-[12px] leading-relaxed text-amber-100/70">{state.message}</p>
        </div>
      )}

      {state.status === 'error' && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-400/25 p-4">
          <div className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-rose-200">
            <AlertTriangle size={14} />
            Не удалось определить местоположение
          </div>
          <p className="mb-3 text-[12px] leading-relaxed text-rose-100/70">{state.message}</p>
          <button
            onClick={onRequest}
            className="rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs text-white/80 transition-all duration-200 active:scale-95"
          >
            Повторить
          </button>
        </div>
      )}

      {state.status === 'ready' && (
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-center">
          <Navigation size={18} className="mx-auto mb-2 text-emerald-300" />
          <p className="text-[13px] leading-snug text-white/70">
            Местоположение определено. Поиск ближайшей АЗС появится после подключения источника
            данных о заправках.
          </p>
          <p className="mt-2 text-[11px] text-white/40">
            Координаты: {state.lat.toFixed(4)}, {state.lon.toFixed(4)}
          </p>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-snug text-white/40">
        Названия заправок, адреса, расстояния, статусы работы и цены на топливо появятся только из
        реального источника данных — выдуманные значения не показываются.
      </p>
    </Card>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-[12px] text-amber-200">
      <AlertTriangle size={14} />
      {message}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [rates, setRates] = useState<CurrencyRate[]>(FALLBACK_RATES);
  const [ratesUpdated, setRatesUpdated] = useState<string | null>(null);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [stationState, setStationState] = useState<StationState>({ status: 'idle' });

  const loadRates = async () => {
    setRatesLoading(true);
    setRatesError(null);
    try {
      const { rates: fresh, date } = await fetchCbrRates();
      setRates(fresh);
      setRatesUpdated(formatRateDate(date));
    } catch (e) {
      setRatesError(e instanceof Error ? e.message : 'Не удалось загрузить курсы');
      setRates(FALLBACK_RATES);
      setRatesUpdated(null);
    } finally {
      setRatesLoading(false);
    }
  };

  const requestGeolocation = () => {
    if (!('geolocation' in navigator)) {
      setStationState({
        status: 'denied',
        message: 'Ваш браузер не поддерживает определение местоположения.',
      });
      return;
    }
    setStationState({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setStationState({
          status: 'ready',
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        }),
      (err) =>
        setStationState({
          status: err.code === err.PERMISSION_DENIED ? 'denied' : 'error',
          message:
            err.code === err.PERMISSION_DENIED
              ? 'Доступ к геолокации запрещён. Разрешите его в настройках браузера и попробуйте снова.'
              : 'Не удалось получить координаты. Проверьте, что геолокация включена, и попробуйте снова.',
        }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    loadRates();
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <div className="relative min-h-screen text-white font-sans">
      <div
        className="fixed inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: `url(${BG_URL})` }}
      />
      <div className="fixed inset-0 -z-10 bg-[#0b120e]/70 backdrop-blur-xl" />

      <div className="mx-auto flex min-h-screen max-w-md flex-col">
        <header className="sticky top-0 z-10 px-4 pt-5 pb-3 bg-[#0b120e]/50 backdrop-blur-lg border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/30">
              <span className="text-lg">🌲</span>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide leading-none">УРАЛ</h1>
              <p className="text-[11px] text-white/50 mt-0.5">Екатеринбург · помощник</p>
            </div>
          </div>
        </header>

        <main className="flex-1 space-y-4 px-4 py-4 pb-24">
          {tab === 'home' && (
            <>
              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Новости Академического</h2>
                  <button
                    onClick={() => setTab('news')}
                    className="text-[11px] text-emerald-300 hover:text-emerald-200 transition-colors"
                  >
                    Все новости
                  </button>
                </div>
                <div className="space-y-3">
                  <NewsFeed compact />
                </div>
              </Card>

              <CurrencyRates
                rates={rates}
                updatedAt={ratesUpdated}
                loading={ratesLoading}
                error={ratesError}
                onUpdate={loadRates}
              />

              <StationCard state={stationState} onRequest={requestGeolocation} />
            </>
          )}

          {tab === 'news' && <NewsFeed />}

          {tab === 'stations' && (
            <>
              <ErrorBanner message="Цены на топливо появятся после подключения реального API — выдуманные значения не показываются." />
              <StationCard state={stationState} onRequest={requestGeolocation} />
              <Card className="p-4">
                <h2 className="mb-2 text-sm font-semibold text-white">Как это работает</h2>
                <p className="text-[13px] leading-relaxed text-white/60">
                  Разрешите доступ к геолокации — приложение определит ваши координаты. Когда будет
                  подключён источник данных о заправках, здесь появятся ближайшие АЗС
                  «Газпромнефть» с адресами, расстояниями и актуальными ценами на АИ-92, АИ-95,
                  АИ-100 и дизель.
                </p>
              </Card>
            </>
          )}

          {tab === 'settings' && (
            <>
              <Card className="p-4">
                <h2 className="mb-2 text-sm font-semibold text-white">О приложении</h2>
                <p className="text-[13px] leading-relaxed text-white/60">
                  «УРАЛ» — персональный помощник жителя Екатеринбурга: новости Академического района
                  и города, курсы валют Банка России и информация о ближайших заправках.
                </p>
              </Card>
              <Card className="p-4 space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-white/70">Курсы валют</span>
                  <span className="text-emerald-300/80">Банк России · реальные</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-white/70">Новости</span>
                  <span className="text-emerald-300/80">URA.RU · реальные</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-white/70">АЗС и цены на топливо</span>
                  <span className="text-amber-200/80">Не подключено</span>
                </div>
              </Card>
              <Card className="p-4">
                <h2 className="mb-2 text-sm font-semibold text-white">Источники данных</h2>
                <p className="text-[13px] leading-relaxed text-white/60">
                  Курсы валют загружаются напрямую из открытых данных Банка России. Новости —
                  из реальной ленты URA.RU через сервер-прокси; если источник недоступен,
                  приложение показывает уведомление. Данные о заправках появятся после
                  подключения реального источника: выдуманные адреса, расстояния и цены не
                  показываются.
                </p>
              </Card>
              <Card className="p-4">
                <h2 className="mb-2 text-sm font-semibold text-white">Установка на телефон</h2>
                <p className="text-[13px] leading-relaxed text-white/60">
                  Откройте меню браузера (⋮ в Chrome на Android) и выберите «Установить приложение»
                  или «Добавить на главный экран».
                </p>
              </Card>
            </>
          )}
        </main>

        <nav className="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-white/10 bg-[#0b120e]/80 backdrop-blur-2xl pb-[env(safe-area-inset-bottom)]">
          <div className="flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] transition-colors duration-200 ${
                  tab === item.id ? 'text-emerald-300' : 'text-white/50 hover:text-white/75'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                <span
                  className={`h-0.5 w-8 rounded-full transition-all duration-300 ${
                    tab === item.id ? 'bg-emerald-400' : 'bg-transparent'
                  }`}
                />
              </button>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}

function formatRateDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}
