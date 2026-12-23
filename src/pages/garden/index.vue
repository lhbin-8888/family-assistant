<script>
import { COLLECTIONS } from '../../config'
import { list, add, update, remove } from '../../utils/cloud'
import { today } from '../../utils/format'
import { chooseAttachment, formatSize, openAttachment } from '../../utils/upload'

const TABS = [
  { key: 'photo', label: '照片墙', title: '照片标题', content: '照片说明', extra: '', accept: 'image/*', imageOnly: true },
  { key: 'collection', label: '收藏资料', title: '资料名称', content: '资料分类', extra: '链接或备注', accept: '*/*', imageOnly: false },
  { key: 'fun', label: '生活趣闻', title: '趣闻标题', content: '趣闻内容', extra: '', accept: 'image/*', imageOnly: true },
  { key: 'treasure', label: '百宝箱', title: '物品名称', content: '存放位置', extra: '数量 / 备注', accept: 'image/*', imageOnly: true },
  { key: 'meeting', label: '家庭会议中心', title: '会议主题', content: '议题', extra: '决议与待办', accept: '*/*', imageOnly: false }
]

const emptyForm = (kind) => ({ id: '', kind, date: today(), memberId: '', title: '', content: '', extra: '', file: null })

export default {
  data() {
    return {
      tabs: TABS,
      tab: 'photo',
      rows: [],
      members: [],
      showForm: false,
      editing: false,
      form: emptyForm('photo')
    }
  },
  computed: {
    currentTab() {
      return this.tabs.find((item) => item.key === this.tab) || this.tabs[0]
    },
    visibleRows() {
      return this.rows.filter((row) => row.kind === this.tab)
    },
    memberNames() {
      return this.members.map((row) => row.name)
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    formatSize,
    openAttachment,
    async load() {
      const [rows, members] = await Promise.all([
        list(COLLECTIONS.garden),
        list(COLLECTIONS.members)
      ])
      this.rows = rows
      this.members = members
    },
    memberName(id) {
      const found = this.members.find((row) => row.id === id)
      return found ? found.name : '家庭'
    },
    switchTab(key) {
      this.tab = key
      this.form = emptyForm(key)
    },
    openAdd() {
      this.editing = false
      this.form = emptyForm(this.tab)
      this.showForm = true
    },
    openEdit(row) {
      this.editing = true
      this.form = { ...row }
      this.showForm = true
    },
    closeForm() {
      this.showForm = false
    },
    onMemberChange(e) {
      const idx = Number(e.detail.value)
      this.form.memberId = idx >= 0 && idx < this.members.length ? this.members[idx].id : ''
    },
    async pickFile() {
      try {
        const file = await chooseAttachment({
          accept: this.currentTab.accept,
          imageOnly: this.currentTab.imageOnly,
          maxMB: 2
        })
        this.form.file = file
      } catch (e) {
        uni.showToast({ title: e.message || '文件选择失败', icon: 'none' })
      }
    },
    async save() {
      if (!this.form.title.trim()) {
        uni.showToast({ title: `请填写${this.currentTab.title}`, icon: 'none' })
        return
      }
      const payload = {
        kind: this.tab,
        date: this.form.date,
        memberId: this.form.memberId,
        title: this.form.title.trim(),
        content: this.form.content.trim(),
        extra: this.form.extra.trim(),
        file: this.form.file
      }
      if (this.editing) await update(COLLECTIONS.garden, this.form.id, payload)
      else await add(COLLECTIONS.garden, payload)
      this.showForm = false
      await this.load()
      uni.showToast({ title: '已保存', icon: 'success' })
    },
    confirmRemove(row) {
      uni.showModal({
        title: '删除条目',
        content: `确定删除「${row.title}」吗？`,
        success: async (res) => {
          if (res.confirm) {
            await remove(COLLECTIONS.garden, row.id)
            await this.load()
          }
        }
      })
    }
  }
}
</script>

<template>
  <view class="page">
    <view class="row-between">
      <view>
        <view class="page-title">快乐家园</view>
        <view class="page-subtitle">家庭照片、收藏、趣闻、百宝箱与会议中心</view>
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

    <view v-if="visibleRows.length" class="list">
      <view v-if="tab === 'photo'" class="photo-grid">
        <view v-for="row in visibleRows" :key="row.id" class="card photo-card" @tap="row.file && openAttachment(row.file)">
          <image v-if="row.file && row.file.isImage" class="photo-img" :src="row.file.url" mode="aspectFill" />
          <view v-else class="photo-placeholder">暂无照片</view>
          <view class="photo-title">{{ row.title }}</view>
          <view class="hint">{{ row.date }} · {{ memberName(row.memberId) }}</view>
          <view v-if="row.content" class="hint photo-desc">{{ row.content }}</view>
          <view class="row-between footer">
            <text class="link" @tap.stop="openEdit(row)">编辑</text>
            <text class="link danger" @tap.stop="confirmRemove(row)">删除</text>
          </view>
        </view>
      </view>

      <view v-else>
        <view v-for="row in visibleRows" :key="row.id" class="card record-card">
          <view class="row-between">
            <view class="record-title">{{ row.title }}</view>
            <text class="badge">{{ memberName(row.memberId) }}</text>
          </view>
          <view v-if="row.content" class="note">{{ row.content }}</view>
          <view v-if="row.extra" class="note">{{ row.extra }}</view>
          <view v-if="row.file" class="file-item" @tap="openAttachment(row.file)">
            <image v-if="row.file.isImage" class="file-thumb" :src="row.file.url" mode="aspectFill" />
            <view class="file-meta">
              <view class="file-name">{{ row.file.name }}</view>
              <view class="hint">{{ formatSize(row.file.size) }} · 点击打开</view>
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
    </view>
    <view v-else class="card empty">暂无{{ currentTab.label }}内容，点击右上角新增</view>

    <view v-if="showForm" class="mask" @tap="closeForm">
      <view class="sheet" @tap.stop>
        <view class="sheet-title">{{ editing ? '编辑' : '新增' }}{{ currentTab.label }}</view>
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
        <view class="field">
          <text class="field-label">{{ currentTab.title }}</text>
          <input v-model="form.title" class="input" :placeholder="`请输入${currentTab.title}`" />
        </view>
        <view class="field">
          <text class="field-label">{{ currentTab.content }}</text>
          <textarea v-model="form.content" class="textarea" placeholder="请输入内容" />
        </view>
        <view v-if="currentTab.extra" class="field">
          <text class="field-label">{{ currentTab.extra }}</text>
          <textarea v-model="form.extra" class="textarea" placeholder="请输入补充信息" />
        </view>
        <view class="field">
          <text class="field-label">附件（{{ currentTab.imageOnly ? '图片' : '图片或文档' }}，不超过 2 MB）</text>
          <view class="upload-btn" @tap="pickFile">{{ form.file ? '重新选择附件' : '+ 选择附件' }}</view>
          <view v-if="form.file" class="file-item" style="margin-top: 12rpx;">
            <image v-if="form.file.isImage" class="file-thumb" :src="form.file.url" mode="aspectFill" />
            <view class="file-meta">
              <view class="file-name">{{ form.file.name }}</view>
              <view class="hint">{{ formatSize(form.file.size) }}</view>
            </view>
            <text class="link danger" @tap="form.file = null">移除</text>
          </view>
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
.photo-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 18rpx; }
.photo-card { padding: 16rpx; margin-bottom: 0; }
.photo-img { width: 100%; height: 260rpx; border-radius: 12rpx; background: #f0f1f3; }
.photo-placeholder { width: 100%; height: 260rpx; border-radius: 12rpx; background: #f0f1f3; display: flex; align-items: center; justify-content: center; color: var(--text-hint); font-size: 24rpx; }
.photo-title { font-size: 26rpx; font-weight: 600; margin-top: 12rpx; }
.photo-desc { margin-top: 6rpx; }
.record-card { padding: 24rpx; }
.record-title { font-size: 28rpx; font-weight: 600; }
.footer { margin-top: 16rpx; }
</style>
