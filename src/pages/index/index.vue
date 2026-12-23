<script>
import { COLLECTIONS } from '../../config'
import { list } from '../../utils/cloud'
import { greeting, today, currentMonth, formatMoney } from '../../utils/format'
import { fetchWeather, weatherText, travelAdvice } from '../../utils/weather'

export default {
  data() {
    return {
      hello: greeting(),
      todayStr: today(),
      weather: null,
      weatherText: '',
      advice: '',
      todaySchedules: [],
      memberMap: {},
      monthIncome: 0,
      monthExpense: 0,
      memberCount: 0,
      modules: [
        { key: 'garden', icon: '园', title: '快乐家园', desc: '照片 · 趣闻 · 会议', url: '/pages/garden/index', tone: '#ed7d31' },
        { key: 'finance', icon: '财', title: '家庭财务', desc: '成员收支 · 汇总', url: '/pages/finance/list', tone: '#2ea121' },
        { key: 'health', icon: '健', title: '家庭健康', desc: '报告 · 作息 · 计划', url: '/pages/health/list', tone: '#d4537e' },
        { key: 'travel', icon: '旅', title: '旅游出行', desc: '计划 · 攻略 · 记录', url: '/pages/travel/index', tone: '#2f7de1' },
        { key: 'schedule', icon: '程', title: '家庭日程', desc: '成员安排 · 提醒', url: '/pages/schedule/list', tone: '#7a5af8' },
        { key: 'knowledge', icon: '书', title: '家庭知识库', desc: '太阳系书架 · 上传', url: '/pages/knowledge/index', tone: '#b8860b' },
        { key: 'news', icon: '讯', title: '全球资讯', desc: '经济 · 金融 · 健康', url: '/pages/news/index', tone: '#1a9aa8' },
        { key: 'member', icon: '员', title: '家庭成员', desc: '成员档案与权限', url: '/pages/member/list', tone: '#f08c3c' },
        { key: 'weather', icon: '天', title: '天气出行', desc: '天气与出行建议', url: '/pages/weather/index', tone: '#5b8ff9' }
      ]
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    formatMoney,
    memberName(id) {
      return this.memberMap[id] || '家庭'
    },
    async load() {
      try {
        const [schedules, finances, members] = await Promise.all([
          list(COLLECTIONS.schedules),
          list(COLLECTIONS.finances),
          list(COLLECTIONS.members)
        ])
        const map = {}
        members.forEach((row) => { map[row.id] = row.name })
        this.memberMap = map
        this.memberCount = members.length
        this.todaySchedules = schedules
          .filter((row) => row.date === this.todayStr)
          .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
          .slice(0, 5)
        const month = currentMonth()
        const monthRows = finances.filter((row) => (row.date || '').startsWith(month))
        this.monthIncome = monthRows.filter((row) => row.type === 'income').reduce((sum, row) => sum + Number(row.amount || 0), 0)
        this.monthExpense = monthRows.filter((row) => row.type === 'expense').reduce((sum, row) => sum + Number(row.amount || 0), 0)
      } catch (e) {
        console.error('home load failed', e)
      }
      try {
        const data = await fetchWeather({ days: 3 })
        this.weather = data
        this.weatherText = weatherText(data.current.weather_code)
        this.advice = travelAdvice(data)
      } catch (e) {
        this.weather = null
        this.advice = '天气接口暂不可用，请稍后重试。'
      }
    },
    go(url) {
      uni.navigateTo({ url })
    }
  }
}
</script>

<template>
  <view class="page">
    <view class="hero card">
      <view class="hello">{{ hello }}</view>
      <view class="muted">{{ todayStr }} · 家庭生活总览</view>
    </view>

    <view class="card dual-card">
      <view class="dual-col">
        <view class="row-between">
          <view class="section-title">今日天气</view>
          <text class="badge" @tap="go('/pages/weather/index')">详情</text>
        </view>
        <view v-if="weather" class="weather-box">
          <view class="temp">{{ weather.current.temperature_2m }}°</view>
          <view class="weather-info">
            <view class="weather-desc">{{ weatherText }} · 中山</view>
            <view class="hint">湿度 {{ weather.current.relative_humidity_2m }}% · 风速 {{ weather.current.wind_speed_10m }} km/h</view>
          </view>
        </view>
        <view v-else class="hint">天气数据加载中</view>
        <view class="advice">{{ advice }}</view>
      </view>
      <view class="dual-sep"></view>
      <view class="dual-col">
        <view class="row-between">
          <view class="section-title">今日日程</view>
          <text class="badge" @tap="go('/pages/schedule/list')">全部</text>
        </view>
        <view v-if="todaySchedules.length" class="list">
          <view v-for="row in todaySchedules" :key="row.id" class="schedule-item">
            <view class="time">{{ row.time || '全天' }}</view>
            <view class="grow schedule-body">
              <view class="schedule-title">{{ row.title }}</view>
              <view class="hint schedule-note">{{ memberName(row.memberId) }} · {{ row.note || '无备注' }}</view>
            </view>
            <view :class="row.done ? 'done' : 'pending'">{{ row.done ? '已完成' : '待办' }}</view>
          </view>
        </view>
        <view v-else class="empty">今天没有日程</view>
      </view>
    </view>

    <view class="card">
      <view class="row-between">
        <view class="section-title">本月收支</view>
        <text class="badge" @tap="go('/pages/finance/list')">记账</text>
      </view>
      <view class="stat-grid">
        <view class="stat-box">
          <view class="stat-value">{{ formatMoney(monthIncome) }}</view>
          <view class="stat-label">收入</view>
        </view>
        <view class="stat-box expense-box">
          <view class="stat-value">{{ formatMoney(monthExpense) }}</view>
          <view class="stat-label">支出</view>
        </view>
      </view>
      <view class="hint summary">当前家庭成员 {{ memberCount }} 人 · 数据仅保存在本机或你的云环境</view>
    </view>

    <view class="section-title">常用功能</view>
    <view class="module-grid">
      <view v-for="item in modules" :key="item.key" class="module-card" @tap="go(item.url)">
        <view class="module-icon" :style="{ background: item.tone }">{{ item.icon }}</view>
        <view class="module-title">{{ item.title }}</view>
        <view class="module-desc">{{ item.desc }}</view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.hello { font-size: 40rpx; font-weight: 600; }
.hero { background: linear-gradient(135deg, #ed7d31 0%, #f6a35e 100%); border: none; color: #fff; }
.hero .muted { color: rgba(255,255,255,0.82); }
.dual-card { display: flex; align-items: stretch; padding: 24rpx; }
.dual-col { flex: 1; min-width: 0; }
.dual-sep { width: 1rpx; background: var(--border); margin: 0 24rpx; }
.weather-box { display: flex; align-items: center; gap: 16rpx; }
.weather-info { min-width: 0; }
.temp { font-size: 56rpx; font-weight: 600; color: var(--primary-dark); line-height: 1.1; }
.weather-desc { font-size: 26rpx; font-weight: 500; }
.advice { margin-top: 16rpx; padding: 14rpx 16rpx; background: var(--primary-light); border-radius: 12rpx; color: #7a4a1f; font-size: 22rpx; line-height: 1.5; }
.schedule-item { display: flex; align-items: center; gap: 12rpx; padding: 14rpx 0; border-bottom: 1rpx solid var(--border); }
.schedule-body { min-width: 0; }
.schedule-title { font-size: 26rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.schedule-note { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.time { font-size: 24rpx; color: var(--primary); font-weight: 600; width: 76rpx; flex-shrink: 0; }
.done, .pending { font-size: 20rpx; padding: 4rpx 10rpx; border-radius: 8rpx; flex-shrink: 0; }
.done { color: var(--success); background: #eaf6e8; }
.pending { color: var(--warning); background: #fff5e3; }
@media (min-width: 768px) {
  .dual-card { padding: 24px; }
  .dual-sep { margin: 0 24px; }
}
.expense-box { background: #f2f4f7; }
.expense-box .stat-value { color: #4e5969; }
.summary { margin-top: 18rpx; }
.module-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18rpx; margin-bottom: 28rpx; }
.module-card { background: #fff; border: 1rpx solid #e5e6eb; border-radius: 18rpx; padding: 24rpx 10rpx; display: flex; flex-direction: column; align-items: center; text-align: center; min-height: 210rpx; }
.module-card:active { background: #fff8f2; }
.module-icon { width: 72rpx; height: 72rpx; border-radius: 20rpx; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 34rpx; font-weight: 600; margin-bottom: 14rpx; }
.module-title { font-size: 26rpx; font-weight: 600; color: var(--text); }
.module-desc { font-size: 20rpx; color: var(--text-hint); margin-top: 6rpx; }
</style>
