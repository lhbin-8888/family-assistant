import { DEFAULT_CITY, DEFAULT_LAT, DEFAULT_LON } from '../config'

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

const weatherMap = {
  0: '晴',
  1: '基本晴',
  2: '局部多云',
  3: '阴',
  45: '雾',
  48: '冻雾',
  51: '小毛毛雨',
  53: '毛毛雨',
  55: '强毛毛雨',
  61: '小雨',
  63: '中雨',
  65: '大雨',
  71: '小雪',
  73: '中雪',
  75: '大雪',
  80: '阵雨',
  81: '强阵雨',
  82: '暴雨',
  95: '雷阵雨',
  96: '雷阵雨伴冰雹',
  99: '强雷阵雨伴冰雹'
}

export function weatherText(code) {
  return weatherMap[code] || '天气变化'
}

export function travelAdvice(data) {
  if (!data || !data.current) return '出行前请关注最新天气。'
  const code = data.current.weather_code
  const wind = data.current.wind_speed_10m || 0
  if ([65, 75, 82, 95, 96, 99].includes(code)) return '有强降水或雷雨，建议减少外出，驾车注意积水。'
  if ([61, 63, 71, 73, 80, 81].includes(code)) return '有雨雪或阵雨，出门带伞，注意路面湿滑。'
  if (wind >= 30) return '风力较大，骑行注意安全，高层窗户请关好。'
  if ([0, 1, 2].includes(code)) return '天气较好，适合户外活动和短途出行。'
  return '天气平稳，正常出行即可。'
}

function request(url) {
  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: 'GET',
      timeout: 15000,
      success: (res) => {
        if (res.statusCode === 200 && res.data) resolve(res.data)
        else reject(new Error(`请求失败：${res.statusCode}`))
      },
      fail: (err) => reject(err)
    })
  })
}

export async function searchCity(name) {
  if (!name) return []
  const url = `${GEO_URL}?name=${encodeURIComponent(name)}&count=5&language=zh&format=json`
  const data = await request(url)
  return data.results || []
}

export async function fetchWeather({ lat = DEFAULT_LAT, lon = DEFAULT_LON, days = 7 } = {}) {
  const url = `${FORECAST_URL}?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=Asia%2FShanghai&forecast_days=${days}`
  const data = await request(url)
  return { ...data, cityName: DEFAULT_CITY }
}
