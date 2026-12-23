<script>
import { COLLECTIONS } from '../../config'
import { list, add, update, remove } from '../../utils/cloud'
import { today } from '../../utils/format'
import { chooseAttachment, formatSize, openAttachment } from '../../utils/upload'

const TAB_KEYS = ['metrics', 'reports', 'lifestyle', 'plans']

const TAB_CONFIG = {
  metrics: {
    label: '指标记录',
    collection: COLLECTIONS.health,
    fields: [
      { key: 'weight', label: '体重 kg', type: 'digit' },
      { key: 'steps', label: '步数', type: 'number' },
      { key: 'sleepHours', label: '睡眠时长 h', type: 'digit' },
      { key: 'systolic', label: '收缩压', type: 'number' },
      { key: 'diastolic', label: '舒张压', type: 'number' },
      { key: 'note', label: '备注', type: 'textarea' }
    ]
  },
  reports: {
    label: '体检报告',
    collection: COLLECTIONS.reports,
    fields: [
      { key: 'reportName', label: '报告名称', type: 'text' },
      { key: 'hospital', label: '体检机构', type: 'text' },
      { key: 'summary', label: '关键指标或备注', type: 'textarea' },
      { key: 'file', label: '上传体检报告', type: 'file', accept: '*/*' }
    ]
  },
  lifestyle: {
    label: '生活作息',
    collection: COLLECTIONS.lifestyle,
    fields: [
      { key: 'diet', label: '饮食情况', type: 'textarea' },
      { key: 'sleepTime', label: '入睡时间', type: 'text', placeholder: '例如 23:00' },
      { key: 'wakeTime', label: '起床时间', type: 'text', placeholder: '例如 07:00' },
      { key: 'exercise', label: '运动情况', type: 'text' },
      { key: 'water', label: '饮水 ml', type: 'number' },
      { key: 'note', label: '备注', type: 'textarea' }
    ]
  },
  plans: {
    label: '健康计划',
    collection: COLLECTIONS.plans,
    fields: [
      { key: 'title', label: '计划名称', type: 'text' },
      { key: 'target', label: '目标', type: 'text' },
      { key: 'period', label: '周期', type: 'text', placeholder: '例如 2026-12 至 2027-01' },
      { key: 'progress', label: '执行进度', type: 'textarea' },
      { key: 'note', label: '备注', type: 'textarea' }
    ]
  }
}

const emptyForm = (tab) => ({ id: '', date: today(), memberId: '', file: null })

export default {
  data() {
    return {
      tab: 'metrics',
      tabs: TAB_KEYS.map((key) => ({ key, label: TAB_CONFIG[key].label })),
      dataByTab: { metrics: [], reports: [], lifestyle: [], plans: [] },
      members: [],
      showForm: false,
      editing: false,
      form: emptyForm('metrics')
    }
  },
  computed: {
    config() {
      return TAB_CONFIG[this.tab]
    },
    rows() {
      return this.dataByTab[this.tab] || []
    },
    memberNames() {
      return this.members.map((row) => row.name)
    },
    weightTrend() {
      return this.dataByTab.metrics
        .filter((row) => Number(row.weight) > 0)
        .slice()
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
        .slice(-7)
    },
    maxWeight() {
      const values = this.weightTrend.map((row) => Number(row.weight))
      return values.length ? Math.max(...values) : 1
    },
    minWeight() {
      const values = this.weightTrend.map((row) => Number(row.weight))
      return values.length ? Math.min(...values) : 0
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    formatSize,
    openAttachment,
    memberName(id) {
      const found = this.members.find((row) => row.id === id)
      return found ? found.name : '家庭'
    },
    rowTitle(row) {
      return row.title || row.reportName || `${this.config.label}记录`
    },
    async load() {
      const [metrics, reports, lifestyle, plans, members] = await Promise.all([
        list(COLLECTIONS.health),
        list(COLLECTIONS.reports),
        list(COLLECTIONS.lifestyle),
        list(COLLECTIONS.plans),
        list(COLLECTIONS.members)
      ])
      const sort = (arr) => arr.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      this.dataByTab = {
        metrics: sort(metrics),
        reports: sort(reports),
        lifestyle: sort(lifestyle),
        plans: sort(plans)
      }
      this.members = members
    },
    switchTab(key) {
      this.tab = key
      this.form = emptyForm(key)
    },
    onInput(key, e) {
      this.form[key] = e.detail.value
    },
    onMemberChange(e) {
      const idx = Number(e.detail.value)
      this.form.memberId = idx >= 0 && idx < this.members.length ? this.members[idx].id : ''
    },
    openAdd() {
      this.editing = false
      this.form = emptyForm(this.tab)
      this.showForm = true
    },
    openEdit(row) {
      this.editing = true
      this.form = { ...emptyForm(this.tab), ...row }
      this.showForm = true
    },
    closeForm() {
      this.showForm = false
    },
    async pickFile() {
      try {
        this.form.file = await chooseAttachment({ accept: '*/*', maxMB: 2 })
      } catch (e) {
        uni.showToast({ title: e.message || '文件选择失败', icon: 'none' })
      }
    },
    async save() {
      const hasValue = this.config.fields.some((f) => {
        const val = this.form[f.key]
        return val !== '' && val !== null && val !== undefined
      })
      if (!hasValue) {
        uni.showToast({ title: '请至少填写一项内容', icon: 'none' })
        return
      }
      const payload = { date: this.form.date, memberId: this.form.memberId }
      this.config.fields.forEach((f) => { payload[f.key] = this.form[f.key] || '' })
      if (this.editing) await update(this.config.collection, this.form.id, payload)
      else await add(this.config.collection, payload)
      this.showForm = false
      await this.load()
      uni.showToast({ title: '已保存', icon: 'success' })
    },
    confirmRemove(row) {
      uni.showModal({
        title: '删除记录',
        content: `确定删除「${this.rowTitle(row)}」吗？`,
        success: async (res) => {
          if (res.confirm) {
            await remove(this.config.collection, row.id)
            await this.load()
          }
        }
      })
    },
    barHeight(value) {
      const range = Math.max(1, this.maxWeight - this.minWeight + 1)
      return `${Math.max(12, ((Number(value) - this.minWeight + 0.5) / range) * 100)}%`
    }
  }
}
</script>

<template>
  <view class="page">
    <view class="row-between">
      <view>
        <view class="page-title">家庭健康</view>
        <view class="page-subtitle">成员指标、体检报告、生活作息与健康计划</view>
      </view>
      <view class="btn btn-primary btn-sm" @tap="openAdd">+ 新增</view>
    </view>

    <view class="notice">健康数据仅作记录与趋势参考，不替代医生诊断。涉及疾病请咨询专业医师。</view>

    <view class="tabs">
      <view
        v-for="item in tabs"
        :key="item.key"
        class="tab"
        :class="{ 'tab-active': tab === item.key }"
        @tap="switchTab(item.key)"
      >{{ item.label }}</view>
    </view>

    <view v-if="tab === 'metrics' && weightTrend.length" class="card">
      <view class="section-title">体重趋势（{{ weightTrend.length }} 次）</view>
      <view class="trend">
        <view v-for="row in weightTrend" :key="row.id" class="trend-col">
          <view class="trend-bar" :style="{ height: barHeight(row.weight) }"></view>
          <text class="trend-value">{{ row.weight }}</text>
          <text class="trend-date">{{ (row.date || '').slice(5) }}</text>
        </view>
      </view>
    </view>

    <view class="section-title">{{ config.label }}列表</view>
    <view v-if="rows.length" class="list">
      <view v-for="row in rows" :key="row.id" class="card record-card">
        <view class="row-between">
          <view class="record-title">{{ rowTitle(row) }}</view>
          <text class="badge">{{ memberName(row.memberId) }}</text>
        </view>
        <view v-for="field in config.fields" :key="field.key">
          <view v-if="field.type !== 'file' && row[field.key]" class="note">
            <text class="field-inline-label">{{ field.label }}：</text>{{ row[field.key] }}
          </view>
          <view v-if="field.type === 'file' && row.file" class="file-item" @tap="openAttachment(row.file)">
            <image v-if="row.file.isImage" class="file-thumb" :src="row.file.url" mode="aspectFill" />
            <view class="file-meta">
              <view class="file-name">{{ row.file.name }}</view>
              <view class="hint">{{ formatSize(row.file.size) }} · 点击打开</view>
            </view>
          </view>
        </view>
        <view class="row-between footer">
          <text class="hint">{{ row.date }}</text>
          <view class="row gap">
            <text class="link" @tap="openEdit(row)">编辑</text>
            <text class="link danger" @tap="confirmRemove(row)">删除</text>
          </view>
        </view>
      </view>
    </view>
    <view v-else class="card empty">暂无{{ config.label }}记录</view>

    <view v-if="showForm" class="mask" @tap="closeForm">
      <view class="sheet" @tap.stop>
        <view class="sheet-title">{{ editing ? '编辑' : '新增' }}{{ config.label }}</view>
        <view class="field-row">
          <view class="field half">
            <text class="field-label">日期</text>
            <input v-model="form.date" class="input" placeholder="YYYY-MM-DD" />
          </view>
          <view class="field half">
            <text class="field-label">成员</text>
            <picker mode="selector" :range="memberNames" @change="onMemberChange">
              <view class="input picker">{{ form.memberId ? memberName(form.memberId) : '家庭' }}</view>
            </picker>
          </view>
        </view>
        <view v-for="field in config.fields" :key="field.key" class="field">
          <text class="field-label">{{ field.label }}</text>
          <textarea
            v-if="field.type === 'textarea'"
            :value="form[field.key]"
            class="textarea"
            :placeholder="field.placeholder || '请输入'"
            @input="onInput(field.key, $event)"
          />
          <view v-else-if="field.type === 'file'">
            <view class="upload-btn" @tap="pickFile">{{ form.file ? '重新选择文件' : '+ 上传附件' }}</view>
            <view v-if="form.file" class="file-item" style="margin-top: 12rpx;">
              <view class="file-meta">
                <view class="file-name">{{ form.file.name }}</view>
                <view class="hint">{{ formatSize(form.file.size) }}</view>
              </view>
              <text class="link danger" @tap="form.file = null">移除</text>
            </view>
          </view>
          <input
            v-else
            :value="form[field.key]"
            class="input"
            :type="field.type || 'text'"
            :placeholder="field.placeholder || '选填'"
            @input="onInput(field.key, $event)"
          />
        </view>
        <view class="sheet-actions">
          <view class="btn btn-ghost" @tap="closeForm">取消</view>
          <view class="btn btn-primary" @tap="save">保存</view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.record-card { padding: 24rpx; }
.record-title { font-size: 28rpx; font-weight: 600; }
.field-inline-label { color: var(--text-secondary); }
.trend { display: flex; align-items: flex-end; height: 240rpx; gap: 12rpx; padding-top: 10rpx; }
.trend-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
.trend-bar { width: 100%; max-width: 52rpx; background: var(--primary); border-radius: 8rpx 8rpx 0 0; min-height: 12rpx; }
.trend-value { font-size: 20rpx; color: var(--text-secondary); margin-top: 8rpx; }
.trend-date { font-size: 18rpx; color: var(--text-hint); }
</style>
