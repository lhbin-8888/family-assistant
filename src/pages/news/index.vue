<script>
import { NEWS_CATEGORIES, loadNews } from '../../utils/news'

export default {
  data() {
    return {
      categories: NEWS_CATEGORIES,
      category: 'all',
      items: [],
      loading: false,
      error: ''
    }
  },
  computed: {
    visibleItems() {
      if (this.category === 'all') return this.items
      return this.items.filter((row) => row.category === this.category)
    }
  },
  onLoad() {
    this.fetch()
  },
  methods: {
    async fetch(force = false) {
      this.loading = true
      this.error = ''
      try {
        this.items = await loadNews(force)
      } catch (e) {
        this.error = e.message || '资讯加载失败'
      } finally {
        this.loading = false
      }
    },
    openItem(item) {
      if (!item.link) return
      if (typeof window !== 'undefined') {
        window.open(item.link, '_blank', 'noopener')
      } else {
        uni.setClipboardData({ data: item.link, success: () => uni.showToast({ title: '链接已复制，请在浏览器打开', icon: 'none' }) })
      }
    }
  }
}
</script>

<template>
  <view class="page">
    <view class="row-between">
      <view>
        <view class="page-title">全球资讯</view>
        <view class="page-subtitle">聚合主流媒体经济、金融、健康生活与新奇事件</view>
      </view>
      <view class="btn btn-ghost btn-sm" @tap="fetch(true)">刷新</view>
    </view>

    <view class="notice">资讯来自 BBC、CNBC、ScienceDaily 等公开 RSS 源，点击条目跳转原网站阅读；缓存 30 分钟。</view>

    <view class="tabs">
      <view
        v-for="item in categories"
        :key="item.key"
        class="tab"
        :class="{ 'tab-active': category === item.key }"
        @tap="category = item.key"
      >{{ item.label }}</view>
    </view>

    <view v-if="loading" class="card empty">正在获取全球资讯…</view>
    <view v-else-if="error" class="card empty">
      <view>{{ error }}</view>
      <view class="btn btn-primary btn-sm" style="margin-top: 20rpx;" @tap="fetch(true)">重试</view>
    </view>
    <view v-else-if="visibleItems.length" class="list">
      <view v-for="item in visibleItems" :key="item.id" class="card news-card" @tap="openItem(item)">
        <view class="row-between">
          <text class="badge">{{ item.source }}</text>
          <text class="hint">{{ item.pubDate }}</text>
        </view>
        <view class="news-title">{{ item.title }}</view>
        <view v-if="item.summary" class="news-summary">{{ item.summary }}</view>
        <view class="row-between footer">
          <text class="hint">点击跳转原网站查看</text>
          <text class="link">阅读原文</text>
        </view>
      </view>
    </view>
    <view v-else class="card empty">该分类暂无资讯</view>
  </view>
</template>

<style scoped>
.news-card { padding: 24rpx; }
.news-title { font-size: 30rpx; font-weight: 600; line-height: 1.4; margin-top: 14rpx; }
.news-summary { font-size: 24rpx; color: var(--text-secondary); margin-top: 10rpx; line-height: 1.5; }
.footer { margin-top: 16rpx; }
</style>
