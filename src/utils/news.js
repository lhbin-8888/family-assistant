// 全球资讯数据源：经实测可用的主流媒体 RSS，经 rss2json 转换为 JSON（支持跨域）。
// 免费接口存在调用频率限制，页面侧做 30 分钟本地缓存。

export const NEWS_CATEGORIES = [
  { key: 'all', label: '全部', feeds: [] },
  {
    key: 'economy',
    label: '经济',
    feeds: [
      { name: 'BBC 经济', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
      { name: 'CNBC 经济', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' }
    ]
  },
  {
    key: 'finance',
    label: '金融',
    feeds: [{ name: 'BBC 商业金融', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' }]
  },
  {
    key: 'health',
    label: '健康生活',
    feeds: [{ name: 'BBC 健康', url: 'https://feeds.bbci.co.uk/news/health/rss.xml' }]
  },
  {
    key: 'curious',
    label: '新奇事件',
    feeds: [
      { name: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/all.xml' },
      { name: 'BBC 科技', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' }
    ]
  }
]

const ALL_FEEDS = [
  { name: 'BBC 综合', url: 'https://feeds.bbci.co.uk/news/rss.xml', category: 'economy' },
  { name: 'BBC 经济', url: 'https://feeds.bbci.co.uk/news/business/rss.xml', category: 'finance' },
  { name: 'CNBC 经济', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', category: 'finance' },
  { name: 'BBC 健康', url: 'https://feeds.bbci.co.uk/news/health/rss.xml', category: 'health' },
  { name: 'BBC 科技', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', category: 'curious' },
  { name: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/all.xml', category: 'curious' }
]

const CACHE_KEY = 'life_assistant_news_cache'
const CACHE_TTL = 30 * 60 * 1000

export function stripHtml(text) {
  return String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export function formatPublishDate(raw) {
  if (!raw) return ''
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw).slice(0, 16)
  const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function readCache() {
  try {
    const raw = uni.getStorageSync(CACHE_KEY)
    const data = raw ? JSON.parse(raw) : null
    if (data && Date.now() - data.ts < CACHE_TTL) return data.items
  } catch (e) {
    // ignore
  }
  return null
}

function writeCache(items) {
  try {
    uni.setStorageSync(CACHE_KEY, JSON.stringify({ ts: Date.now(), items }))
  } catch (e) {
    // ignore
  }
}

async function fetchOne(feed) {
  const url = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}&count=10`
  const res = await uni.request({ url, method: 'GET', timeout: 15000 })
  const data = res.data || {}
  if (data.status !== 'ok') throw new Error(`${feed.name} 返回异常`)
  return (data.items || []).map((item) => ({
    id: item.guid || item.link || `${feed.name}_${item.title}`,
    title: stripHtml(item.title),
    link: item.link,
    summary: stripHtml(item.description).slice(0, 160),
    source: feed.name,
    category: feed.category,
    pubDate: formatPublishDate(item.pubDate),
    thumbnail: item.thumbnail || ''
  }))
}

export async function loadNews(force = false) {
  if (!force) {
    const cached = readCache()
    if (cached && cached.length) return cached
  }
  const settled = await Promise.allSettled(ALL_FEEDS.map(fetchOne))
  const items = []
  const errors = []
  settled.forEach((result, idx) => {
    if (result.status === 'fulfilled') items.push(...result.value)
    else errors.push(ALL_FEEDS[idx].name)
  })
  if (!items.length) {
    throw new Error(`资讯源暂不可用：${errors.join('、')}`)
  }
  items.sort((a, b) => (b.pubDate || '').localeCompare(a.pubDate || ''))
  writeCache(items)
  return items
}
