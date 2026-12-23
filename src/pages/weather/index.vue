<script>
import { DEFAULT_CITY, DEFAULT_LAT, DEFAULT_LON } from '../../config'
import { fetchWeather, searchCity, weatherText, travelAdvice } from '../../utils/weather'

const CITY_KEY = 'life_assistant_city'

export default {
  data() {
    return {
      cityName: DEFAULT_CITY,
      lat: DEFAULT_LAT,
      lon: DEFAULT_LON,
      keyword: '',
      searchResults: [],
      searched: false,
      weather: null,
      loading: false,
      error: ''
    }
  },
  onLoad() {
    const saved = uni.getStorageSync(CITY_KEY)
    if (saved && saved.lat && saved.lon) {
      this.cityName = saved.name
      this.lat = saved.lat
      this.lon = saved.lon
    }
    this.loadWeather()
  },
  methods: {
    async loadWeather() {
      this.loading = true
      this.error = ''
      try {
        const data = await fetchWeather({ lat: this.lat, lon: this.lon, days: 7 })
        this.weather = data
      } catch (e) {
        this.error = '天气接口暂不可用，请检查网络或稍后重试。'
        console.error('weather failed', e)
      } finally {
        this.loading = false
      }
    },
    async doSearch() {
      if (!this.keyword.trim()) return
      this.loading = true
      try {
        this.searchResults = await searchCity(this.keyword.trim())
        this.searched = true
      } catch (e) {
        this.searchResults = []
        this.searched = true
      } finally {
        this.loading = false
      }
    },
    chooseCity(item) {
      this.cityName = item.name
      this.lat = item.latitude
      this.lon = item.longitude
      uni.setStorageSync(CITY_KEY, { name: item.name, latitude: item.latitude, longitude: item.longitude })
      this.searchResults = []
      this.searched = false
      this.keyword = ''
      this.loadWeather()
    },
    weatherText,
    travelAdvice,
    dailyText(code) {
      return weatherText(code)
    }
  }
}
</script>

<template>
  <view class="page">
    <view class="page-title">天气出行</view>
    <view class="page-subtitle">当前城市：{{ cityName }} · 数据来自 Open-Meteo</view>

    <view class="card search-card">
      <view class="row search-row">
        <input v-model="keyword" class="input" placeholder="输入城市名，例如：广州" @confirm="doSearch" />
        <view class="btn btn-primary btn-sm" @tap="doSearch">搜索</view>
      </view>
      <view v-if="searched" class="city-results">
        <view v-if="searchResults.length" class="list">
          <view v-for="item in searchResults" :key="item.id" class="city-item" @tap="chooseCity(item)">
            <view>
              <view class="city-name">{{ item.name }}</view>
              <view class="hint">{{ item.admin1 }} · {{ item.country }}</view>
            </view>
            <text class="primary">{{ item.latitude.toFixed(2) }}, {{ item.longitude.toFixed(2) }}</text>
          </view>
        </view>
        <view v-else class="empty">未找到城市</view>
      </view>
    </view>

    <view v-if="loading" class="card empty">正在获取天气数据…</view>
    <view v-else-if="error" class="card empty danger">{{ error }}</view>

    <view v-else-if="weather" class="weather-content">
      <view class="card current-card">
        <view class="row-between">
          <view>
            <view class="current-temp">{{ weather.current.temperature_2m }}°</view>
            <view class="current-desc">{{ weatherText(weather.current.weather_code) }} · {{ cityName }}</view>
          </view>
          <view class="current-meta">
            <view>湿度 {{ weather.current.relative_humidity_2m }}%</view>
            <view>风速 {{ weather.current.wind_speed_10m }} km/h</view>
            <view class="hint">{{ weather.current.time }}</view>
          </view>
        </view>
        <view class="divider"></view>
        <view class="advice">{{ travelAdvice(weather) }}</view>
      </view>

      <view class="card">
        <view class="section-title">未来 7 天</view>
        <view v-for="(date, idx) in weather.daily.time" :key="date" class="daily-row">
          <view class="daily-date">{{ date.slice(5) }}</view>
          <view class="daily-weather">{{ dailyText(weather.daily.weather_code[idx]) }}</view>
          <view class="daily-temp">{{ weather.daily.temperature_2m_min[idx] }}° ~ {{ weather.daily.temperature_2m_max[idx] }}°</view>
        </view>
      </view>

      <view class="card">
        <view class="section-title">使用提示</view>
        <view class="hint">小程序正式版需在公众平台配置 request 合法域名：geocoding-api.open-meteo.com、api.open-meteo.com。当前开发阶段可在开发者工具中关闭域名校验。</view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.search-row { gap: 16rpx; }
.search-row .input { flex: 1; }
.city-results { margin-top: 20rpx; }
.city-item { display: flex; align-items: center; justify-content: space-between; padding: 18rpx 0; border-bottom: 1rpx solid var(--border); }
.city-name { font-size: 28rpx; }
.current-temp { font-size: 88rpx; font-weight: 600; color: var(--primary-dark); line-height: 1.1; }
.current-desc { font-size: 28rpx; color: var(--text-secondary); margin-top: 8rpx; }
.current-meta { text-align: right; font-size: 24rpx; color: var(--text-secondary); }
.advice { background: var(--primary-light); padding: 18rpx 20rpx; border-radius: 12rpx; color: #7a4a1f; font-size: 24rpx; }
.daily-row { display: flex; align-items: center; justify-content: space-between; padding: 18rpx 0; border-bottom: 1rpx solid var(--border); }
.daily-date { width: 120rpx; font-size: 26rpx; }
.daily-weather { flex: 1; font-size: 26rpx; }
.daily-temp { font-size: 24rpx; color: var(--text-secondary); }
</style>
