<script>
import { COLLECTIONS } from '../../config'
import { list, add, update, remove } from '../../utils/cloud'
import { today } from '../../utils/format'
import { chooseAttachment, formatSize, openAttachment } from '../../utils/upload'

const TAB_CONFIG = {
  plan: {
    label: '出行计划',
    fields: [
      { key: 'title', label: '计划名称', type: 'text' },
      { key: 'destination', label: '目的地', type: 'text' },
      { key: 'startDate', label: '出发日期', type: 'date' },
      { key: 'endDate', label: '返程日期', type: 'date' },
      { key: 'budget', label: '预算 元', type: 'digit' },
      { key: 'transport', label: '交通方式', type: 'text', placeholder: '高铁 / 飞机 / 自驾' },
      { key: 'companions', label: '同行成员', type: 'text' },
      { key: 'note', label: '行程安排与备注', type: 'textarea' }
    ]
  },
  guide: {
    label: '旅游攻略',
    fields: [
      { key: 'title', label: '攻略标题', type: 'text' },
      { key: 'destination', label: '目的地', type: 'text' },
      { key: 'source', label: '来源链接', type: 'text', placeholder: 'https://' },
      { key: 'content', label: '攻略要点', type: 'textarea' },
      { key: 'file', label: '上传攻略文件', type: 'file' }
    ]
  },
  diary: {
    label: '旅游记录',
    fields: [
      { key: 'title', label: '记录标题', type: 'text' },
      { key: 'location', label: '地点', type: 'text' },
      { key: 'content', label: '旅行心得', type: 'textarea' },
      { key: 'file', label: '上传照片或附件', type: 'file' }
    ]
  }
}

const TAB_KEYS = ['plan', 'guide', 'diary']
const emptyForm = (kind) => ({ id: '', kind, date: today(), file: null })

export default {
  data() {
    return {
      tab: 'plan',
      tabs: TAB_KEYS.map((key) => ({ key, label: TAB_CONFIG[key].label })),
      dataByTab: { plan: [], guide: [], diary: [] },
      showForm: false,
      editing: false,
      form: emptyForm('plan')
    }
  },
  computed: {
    config() {
      return TAB_CONFIG[this.tab]
    },
    rows() {
      return this.dataByTab[this.tab] || []
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    formatSize,
    openAttachment,
    async load() {
      const rows = await list(COLLECTIONS.travel)
      this.dataByTab = {
        plan: rows.filter((r) => r.kind === 'plan'),
        guide: rows.filter((r) => r.kind === 'guide'),
        diary: rows.filter((r) => r.kind === 'diary')
      }
    },
    switchTab(key) {
      this.tab = key
      this.form = emptyForm(key)
    },
    onInput(key, e) {
      this.form[key] = e.detail.value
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
      if (!this.form.title || !String(this.form.title).trim()) {
        uni.showToast({ title: `请填写${this.config.fields[0].label}`, icon: 'none' })
        return
      }
      const payload = { kind: this.tab, date: this.form.date }
      this.config.fields.forEach((f) => { payload[f.key] = this.form[f.key] || '' })
      if (this.editing) await update(COLLECTIONS.travel, this.form.id, payload)
      else await add(COLLECTIONS.travel, payload)
      this.showForm = false
      await this.load()
      uni.showToast({ title: '已保存', icon: 'success' })
    },
    confirmRemove(row) {
      uni.showModal({
        title: '删除记录',
        content: `确定删除「${row.title}」吗？`,
        success: async (res) => {
          if (res.confirm) {
            await remove(COLLECTIONS.travel, row.id)
            await this.load()
          }
        }
      })
    },
    openLink(url) {
      if (!url) return
      if (typeof window !== 'undefined') {
        window.open(url, '_blank')
      } else {
        uni.setClipboardData({ data: url, success: () => uni.showToast({ title: '链接已复制', icon: 'none' }) })
      }
    }
  }
}
</script>

<template>
  <view class="page">
    <view class="row-between">
      <view>
        <view class="page-title">旅游出行</view>
        <view class="page-subtitle">制定家庭出行计划，归档攻略与旅行记录</view>
      </view>
      <view class="btn btn-primary btn-sm" @tap="openAdd">+ 新增</view>
    </view>

    <view class="tabs">
      <view
        v-for="item in tabs"
        :key="item.key"
        class="tab"
        :class="{ 'tab-active': tab === item.key }"
        @tap="switchTab(item.key)"
      >{{ item.label }}</view>
    </view>

    <view v-if="rows.length" class="list">
      <view v-for="row in rows" :key="row.id" class="card record-card">
        <view class="row-between">
          <view class="record-title">{{ row.title }}</view>
          <text v-if="row.destination || row.location" class="badge">{{ row.destination || row.location }}</text>
        </view>
        <view v-if="row.startDate || row.endDate" class="note">行程：{{ row.startDate || '待定' }} 至 {{ row.endDate || '待定' }}</view>
        <view v-for="field in config.fields" :key="field.key">
          <view v-if="field.type !== 'file' && field.key !== 'title' && field.key !== 'destination' && field.key !== 'source' && row[field.key]" class="note">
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
        <view v-if="row.source" class="row" style="margin-top: 14rpx;">
          <text class="link" @tap="openLink(row.source)">打开攻略来源链接</text>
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
    <view v-else class="card empty">暂无{{ config.label }}，点击右上角新增</view>

    <view v-if="showForm" class="mask" @tap="closeForm">
      <view class="sheet" @tap.stop>
        <view class="sheet-title">{{ editing ? '编辑' : '新增' }}{{ config.label }}</view>
        <view class="field">
          <text class="field-label">创建日期</text>
          <input v-model="form.date" class="input" placeholder="YYYY-MM-DD" />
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
            <view class="upload-btn" @tap="pickFile">{{ form.file ? '重新选择附件' : '+ 上传附件' }}</view>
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
</style>
