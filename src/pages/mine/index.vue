<script>
import { COLLECTIONS } from '../../config'
import { isCloudReady, list, clearAll } from '../../utils/cloud'

const NICK_KEY = 'life_assistant_nickname'

export default {
  data() {
    return {
      nickname: '彬哥哥',
      cloudReady: false,
      counts: { members: 0, schedules: 0, finances: 0, health: 0 }
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    async load() {
      this.nickname = uni.getStorageSync(NICK_KEY) || '彬哥哥'
      this.cloudReady = isCloudReady()
      const [members, schedules, finances, health] = await Promise.all([
        list(COLLECTIONS.members),
        list(COLLECTIONS.schedules),
        list(COLLECTIONS.finances),
        list(COLLECTIONS.health)
      ])
      this.counts = {
        members: members.length,
        schedules: schedules.length,
        finances: finances.length,
        health: health.length
      }
    },
    saveNickname() {
      uni.setStorageSync(NICK_KEY, this.nickname.trim() || '彬哥哥')
      uni.showToast({ title: '已保存', icon: 'success' })
    },
    confirmClear() {
      uni.showModal({
        title: '清空数据',
        content: '将清空成员、日程、财务、健康四类数据，且不可恢复。确定继续吗？',
        success: async (res) => {
          if (res.confirm) {
            await clearAll([
              COLLECTIONS.members,
              COLLECTIONS.schedules,
              COLLECTIONS.finances,
              COLLECTIONS.health
            ])
            await this.load()
            uni.showToast({ title: '已清空', icon: 'success' })
          }
        }
      })
    }
  }
}
</script>

<template>
  <view class="page">
    <view class="page-title">我的</view>
    <view class="page-subtitle">MVP 版本 · 数据由你掌控</view>

    <view class="card">
      <view class="section-title">称呼</view>
      <view class="row input-row">
        <input v-model="nickname" class="input" placeholder="希望我怎么称呼你" />
        <view class="btn btn-primary btn-sm" @tap="saveNickname">保存</view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">数据存储</view>
      <view class="row-between">
        <text class="muted">当前模式</text>
        <text class="badge">{{ cloudReady ? '微信云开发' : '本地存储' }}</text>
      </view>
      <view class="divider"></view>
      <view class="hint">在 src/config/index.js 填入 CLOUD_ENV 并配置云数据库集合后，双端数据将同步到云环境。</view>
    </view>

    <view class="card">
      <view class="section-title">数据概览</view>
      <view class="stat-grid">
        <view class="stat-box">
          <view class="stat-value">{{ counts.members }}</view>
          <view class="stat-label">家庭成员</view>
        </view>
        <view class="stat-box">
          <view class="stat-value">{{ counts.schedules }}</view>
          <view class="stat-label">日程</view>
        </view>
        <view class="stat-box">
          <view class="stat-value">{{ counts.finances }}</view>
          <view class="stat-label">收支记录</view>
        </view>
        <view class="stat-box">
          <view class="stat-value">{{ counts.health }}</view>
          <view class="stat-label">健康记录</view>
        </view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">下一阶段</view>
      <view class="hint">体检报告解读、资讯聚合、会员收费、穿戴设备深度接入将在后续版本加入。</view>
      <view class="divider"></view>
      <view class="btn btn-danger btn-sm" @tap="confirmClear">清空全部数据</view>
    </view>
  </view>
</template>

<style scoped>
.input-row { gap: 16rpx; }
.input-row .input { flex: 1; }
</style>
