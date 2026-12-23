<script>
import { COLLECTIONS } from '../../config'
import { list, add, update, remove } from '../../utils/cloud'
import { today, nowTime } from '../../utils/format'

const emptyForm = () => ({ id: '', title: '', date: today(), time: nowTime(), memberId: '', note: '', done: false })

export default {
  data() {
    return {
      rows: [],
      members: [],
      filter: 'all',
      filters: [
        { key: 'today', label: '今天' },
        { key: 'all', label: '全部' },
        { key: 'todo', label: '待办' },
        { key: 'done', label: '已完成' }
      ],
      showForm: false,
      editing: false,
      form: emptyForm()
    }
  },
  computed: {
    visibleRows() {
      if (this.filter === 'today') return this.rows.filter((row) => row.date === today())
      if (this.filter === 'todo') return this.rows.filter((row) => !row.done)
      if (this.filter === 'done') return this.rows.filter((row) => row.done)
      return this.rows
    },
    memberNames() {
      return this.members.map((row) => row.name)
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    async load() {
      const [schedules, members] = await Promise.all([
        list(COLLECTIONS.schedules),
        list(COLLECTIONS.members)
      ])
      this.rows = schedules.sort((a, b) => `${a.date}${a.time || ''}`.localeCompare(`${b.date}${b.time || ''}`))
      this.members = members
    },
    memberName(id) {
      const found = this.members.find((row) => row.id === id)
      return found ? found.name : '家庭'
    },
    openAdd() {
      this.editing = false
      this.form = emptyForm()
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
    onDoneChange(e) {
      this.form.done = e.detail.value
    },
    async save() {
      if (!this.form.title.trim()) {
        uni.showToast({ title: '请填写日程标题', icon: 'none' })
        return
      }
      const payload = {
        title: this.form.title.trim(),
        date: this.form.date,
        time: this.form.time,
        memberId: this.form.memberId,
        note: this.form.note,
        done: !!this.form.done
      }
      if (this.editing) await update(COLLECTIONS.schedules, this.form.id, payload)
      else await add(COLLECTIONS.schedules, payload)
      this.showForm = false
      await this.load()
      uni.showToast({ title: '已保存', icon: 'success' })
    },
    async toggle(row) {
      await update(COLLECTIONS.schedules, row.id, { done: !row.done })
      await this.load()
    },
    confirmRemove(row) {
      uni.showModal({
        title: '删除日程',
        content: `确定删除「${row.title}」吗？`,
        success: async (res) => {
          if (res.confirm) {
            await remove(COLLECTIONS.schedules, row.id)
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
        <view class="page-title">日程提醒</view>
        <view class="page-subtitle">按成员安排日程，当天事项自动在首页提醒</view>
      </view>
      <view class="btn btn-primary btn-sm" @tap="openAdd">+ 新建</view>
    </view>

    <view class="chips filter-bar">
      <view
        v-for="item in filters"
        :key="item.key"
        class="chip"
        :class="{ 'chip-active': filter === item.key }"
        @tap="filter = item.key"
      >{{ item.label }}</view>
    </view>

    <view v-if="visibleRows.length" class="list">
      <view v-for="row in visibleRows" :key="row.id" class="card row-card">
        <view class="row-between" @tap="toggle(row)">
          <view class="row grow">
            <view class="checkbox" :class="{ checked: row.done }">{{ row.done ? '✓' : '' }}</view>
            <view class="grow">
              <view class="title" :class="{ 'title-done': row.done }">{{ row.title }}</view>
              <view class="hint">{{ row.date }} {{ row.time || '' }} · {{ memberName(row.memberId) }}</view>
            </view>
          </view>
          <text class="link" @tap.stop="openEdit(row)">编辑</text>
        </view>
        <view v-if="row.note" class="note">{{ row.note }}</view>
        <view class="row-between footer">
          <text class="hint">状态：{{ row.done ? '已完成' : '待办' }}</text>
          <text class="link danger" @tap="confirmRemove(row)">删除</text>
        </view>
      </view>
    </view>
    <view v-else class="card empty">暂无日程</view>

    <view v-if="showForm" class="mask" @tap="closeForm">
      <view class="sheet" @tap.stop>
        <view class="sheet-title">{{ editing ? '编辑日程' : '新建日程' }}</view>
        <view class="field">
          <text class="field-label">标题</text>
          <input v-model="form.title" class="input" placeholder="例如：缴纳车险" />
        </view>
        <view class="field-row">
          <view class="field half">
            <text class="field-label">日期</text>
            <input v-model="form.date" class="input" placeholder="YYYY-MM-DD" />
          </view>
          <view class="field half">
            <text class="field-label">时间</text>
            <input v-model="form.time" class="input" placeholder="HH:mm" />
          </view>
        </view>
        <view class="field">
          <text class="field-label">成员</text>
          <picker mode="selector" :range="memberNames" @change="onMemberChange">
            <view class="input picker">{{ form.memberId ? memberName(form.memberId) : '家庭' }}</view>
          </picker>
        </view>
        <view class="field">
          <text class="field-label">备注</text>
          <textarea v-model="form.note" class="textarea" placeholder="地点、材料、注意事项" />
        </view>
        <view class="row-between switch-row">
          <text class="muted">标记为已完成</text>
          <switch :checked="form.done" color="#ED7D31" @change="onDoneChange" />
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
.filter-bar { margin-bottom: 24rpx; }
.list { display: block; }
.row-card { padding: 24rpx; }
.grow { flex: 1; }
.checkbox { width: 40rpx; height: 40rpx; border: 2rpx solid #c9cdd4; border-radius: 10rpx; margin-right: 18rpx; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 24rpx; }
.checkbox.checked { background: var(--success); border-color: var(--success); }
.title { font-size: 30rpx; font-weight: 600; }
.title-done { text-decoration: line-through; color: var(--text-hint); }
.note { margin-top: 16rpx; padding: 16rpx; background: #f7f8fa; border-radius: 10rpx; font-size: 24rpx; color: var(--text-secondary); }
.footer { margin-top: 16rpx; }
.link { color: var(--primary); font-size: 24rpx; }
.field-row { display: flex; gap: 18rpx; }
.half { flex: 1; }
.picker { display: flex; align-items: center; }
.switch-row { margin: 8rpx 0 24rpx; }
</style>
