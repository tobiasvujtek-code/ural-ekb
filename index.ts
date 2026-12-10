const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const FEEDS = [
  { url: 'https://www.e1.ru/text/rss.xml', source: 'E1.RU' },
  { url: 'https://66.ru/news/rss/', source: '66.RU' },
  { url: 'https://www.justmedia.ru/rss', source: 'JustMedia' },
  { url: 'https://oblgazeta.ru/rss/', source: 'Областная газета' },
  { url: 'https://ura.news/rss/sverdlovsk', source: 'URA.RU' },
];

// Маркеры Академического района и ближайших границ
const ACADEMIC_REGEX =
  /академическ\w*|академ\b|краснолесь\w*|де\s*геннина|сахарова|шаманова|рябинина|парина|амундсена|преображенск\w*|широкая\s*речка|медгород\w*|уктус\w*/i;

// Явные маркеры других регионов, чтобы отсекать постороннюю повестку из общих лент
const EXCLUDE_REGION_REGEX =
  /\b(ямал|янао|югра|хмао|тюмен\w*|челябинск\w*|курган\w*|перм\w*|москв\w*|петербург\w*|сво\b|украин\w*)\b/i;

function unwrapCdata(value: string): string {
  return value.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1').trim();
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function stripHtml(html: string): string {
  const clean = unwrapCdata(html).replace(/<[^>]*>/g, ' ');
  return decodeEntities(clean).replace(/\s+/g, ' ').trim();
}

function pick(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? unwrapCdata(m[1].trim()) : '';
}

interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  link: string;
  publishedAt: string;
  district: 'academic' | 'ekb';
  isAcademic: boolean;
}

function parseRss(xml: string, source: string): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) ?? [];

  for (const block of blocks.slice(0, 40)) {
    const link = pick(block, 'link') || pick(block, 'guid');
    const title = stripHtml(pick(block, 'title'));
    const description = stripHtml(pick(block, 'description'));
    const pubDate = pick(block, 'pubDate');

    if (!link || !title) continue;

    const combinedText = `${title} ${description}`;
    const isAcademic = ACADEMIC_REGEX.test(combinedText);

    // Если новость не про Академический, отсекаем явные новости других регионов
    if (!isAcademic && EXCLUDE_REGION_REGEX.test(combinedText)) {
      continue;
    }

    const parsed = pubDate ? new Date(pubDate) : null;
    items.push({
      id: link,
      title,
      summary: description,
      source,
      link,
      publishedAt: parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : '',
      district: isAcademic ? 'academic' : 'ekb',
      isAcademic,
    });
  }

  return items;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const feeds = await Promise.allSettled(
      FEEDS.map(async ({ url, source }) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
          const res = await fetch(url, {
            signal: controller.signal,
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; UralApp/1.0; +https://ekb.local)',
              Accept: 'application/rss+xml, application/xml, text/xml, */*',
            },
          });
          if (!res.ok) throw new Error(`${source}: HTTP ${res.status}`);
          const xml = await res.text();
          return parseRss(xml, source);
        } finally {
          clearTimeout(timer);
        }
      })
    );

    const items: NewsItem[] = [];
    const failed: string[] = [];

    for (const f of feeds) {
      if (f.status === 'fulfilled') {
        items.push(...f.value);
      } else {
        failed.push(String(f.reason?.message ?? f.reason));
      }
    }

    const seen = new Set<string>();
    const unique = items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    // Сначала новости Академического, затем по свежести даты
    unique.sort((a, b) => {
      if (a.isAcademic !== b.isAcademic) {
        return a.isAcademic ? -1 : 1;
      }
      return (b.publishedAt || '').localeCompare(a.publishedAt || '');
    });

    return new Response(
      JSON.stringify({ items: unique.slice(0, 50), failed }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Неизвестная ошибка' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
