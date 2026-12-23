<script>
import { COLLECTIONS } from '../../config'
import { list, add, update, remove } from '../../utils/cloud'
import { today, currentMonth, formatMoney } from '../../utils/format'

const emptyForm = () => ({ id: '', type: 'expense', amount: '', category: '餐饮', date: today(), memberId: '', note: '' })

export default {
  data() {
    return {
      rows: [],
      members: [],
      scope: 'month',
      form: emptyForm(),
      showForm: false,
      editing: false,
      expenseCategories: ['餐饮', '交通', '购物', '居住', '教育', '医疗', '娱乐', '其他'],
      incomeCategories: ['工资', '奖金', '理财', '其他']
    }
  },
  computed: {
    categories() {
      return this.form.type === 'income' ? this.incomeCategories : this.expenseCategories
    },
    visibleRows() {
      if (this.scope === 'month') {
        const month = currentMonth()
        return this.rows.filter((row) => (row.date || '').startsWith(month))
      }
      return this.rows
    },
    income() {
      return this.visibleRows.filter((row) => row.type === 'income').reduce((sum, row) => sum + Number(row.amount || 0), 0)
    },
    expense() {
      return this.visibleRows.filter((row) => row.type === 'expense').reduce((sum, row) => sum + Number(row.amount || 0), 0)
    },
    balance() {
      return this.income - this.expense
    },
    categoryStats() {
      const map = {}
      this.visibleRows.filter((row) => row.type === 'expense').forEach((row) => {
        map[row.category] = (map[row.category] || 0) + Number(row.amount || 0)
      })
      return Object.keys(map)
        .map((key) => ({ key, value: map[key] }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)
    },
    memberNames() {
      return this.members.map((row) => row.name)
    },
    maxCategory() {
      return this.categoryStats.length ? this.categoryStats[0].value : 1
    },
    memberSummary() {
      const map = {}
      this.visibleRows.forEach((row) => {
        const name = this.memberName(row.memberId)
        if (!map[name]) map[name] = { name, income: 0, expense: 0 }
        if (row.type === 'income') map[name].income += Number(row.amount || 0)
        if (row.type === 'expense') map[name].expense += Number(row.amount || 0)
      })
      return Object.keys(map)
        .map((key) => ({ ...map[key], balance: map[key].income - map[key].expense }))
        .sort((a, b) => b.income + b.expense - (a.income + a.expense))
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    formatMoney,
    async load() {
      const [rows, members] = await Promise.all([
        list(COLLECTIONS.finances),
        list(COLLECTIONS.members)
      ])
      this.rows = rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''))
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
    setType(type) {
      this.form.type = type
      this.form.category = type === 'income' ? this.incomeCategories[0] : this.expenseCategories[0]
    },
    setCategory(cat) {
      this.form.category = cat
    },
    onMemberChange(e) {
      const idx = Number(e.detail.value)
      this.form.memberId = idx >= 0 && idx < this.members.length ? this.members[idx].id : ''
    },
    async save() {
      const amount = Number(this.form.amount)
      if (!amount || amount <= 0) {
        uni.showToast({ title: '请输入有效金额', icon: 'none' })
        return
      }
      const payload = {
        type: this.form.type,
        amount,
        category: this.form.category,
        date: this.form.date,
        memberId: this.form.memberId,
        note: this.form.note
      }
      if (this.editing) await update(COLLECTIONS.finances, this.form.id, payload)
      else await add(COLLECTIONS.finances, payload)
      this.showForm = false
      await this.load()
      uni.showToast({ title: '已保存', icon: 'success' })
    },
    confirmRemove(row) {
      uni.showModal({
        title: '删除记录',
        content: `确定删除这笔 ${formatMoney(row.amount)} 的记录吗？`,
        success: async (res) => {
          if (res.confirm) {
            await remove(COLLECTIONS.finances, row.id)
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
        <view class="page-title">家庭财务</view>
        <view class="page-subtitle">按成员记录收支并自动合计汇总，不提供投资建议</view>
      </view>
      <view class="btn btn-primary btn-sm" @tap="openAdd">+ 记一笔</view>
    </view>

    <view class="chips scope-bar">
      <view class="chip" :class="{ 'chip-active': scope === 'month' }" @tap="scope = 'month'">本月</view>
      <view class="chip" :class="{ 'chip-active': scope === 'all' }" @tap="scope = 'all'">全部</view>
    </view>

    <view class="card">
      <view class="stat-grid">
        <view class="stat-box">
          <view class="stat-value">{{ formatMoney(income) }}</view>
          <view class="stat-label">收入</view>
        </view>
        <view class="stat-box expense-box">
          <view class="stat-value">{{ formatMoney(expense) }}</view>
          <view class="stat-label">支出</view>
        </view>
      </view>
      <view class="divider"></view>
      <view class="row-between">
        <text class="muted">结余</text>
        <text class="balance">{{ formatMoney(balance) }}</text>
      </view>
    </view>

    <view v-if="categoryStats.length" class="card">
      <view class="section-title">支出结构</view>
      <view v-for="item in categoryStats" :key="item.key" class="bar-row">
        <text class="bar-label">{{ item.key }}</text>
        <view class="bar-track">
          <view class="bar-fill" :style="{ width: `${Math.max(6, (item.value / maxCategory) * 100)}%` }"></view>
        </view>
        <text class="bar-value">{{ formatMoney(item.value) }}</text>
      </view>
    </view>

    <view v-if="memberSummary.length" class="card">
      <view class="section-title">成员收支合计</view>
      <view v-for="item in memberSummary" :key="item.name" class="member-row">
        <view class="member-name">{{ item.name }}</view>
        <view class="member-nums">
          <text class="income-text">收 {{ formatMoney(item.income) }}</text>
          <text class="expense-text">支 {{ formatMoney(item.expense) }}</text>
          <text class="balance-text">余 {{ formatMoney(item.balance) }}</text>
        </view>
      </view>
      <view class="divider"></view>
      <view class="row-between">
        <text class="muted">家庭合计</text>
        <text class="balance">{{ formatMoney(balance) }}</text>
      </view>
    </view>

    <view class="section-title">收支明细</view>
    <view v-if="visibleRows.length" class="list">
      <view v-for="row in visibleRows" :key="row.id" class="card record-card">
        <view class="row-between">
          <view class="row grow">
            <view class="icon" :class="row.type">{{ row.type === 'income' ? '+' : '-' }}</view>
            <view class="grow">
              <view class="record-title">{{ row.category }} · {{ memberName(row.memberId) }}</view>
              <view class="hint">{{ row.date }} · {{ row.note || '无备注' }}</view>
            </view>
          </view>
          <view class="row">
            <text class="amount" :class="row.type">{{ row.type === 'income' ? '+' : '-' }}{{ formatMoney(row.amount) }}</text>
          </view>
        </view>
        <view class="row-between footer">
          <text class="hint">编号 {{ String(row.id).slice(-8) }}</text>
          <view class="row gap">
            <text class="link" @tap="openEdit(row)">编辑</text>
            <text class="link danger" @tap="confirmRemove(row)">删除</text>
          </view>
        </view>
      </view>
    </view>
    <view v-else class="card empty">暂无记录</view>

    <view v-if="showForm" class="mask" @tap="closeForm">
      <view class="sheet" @tap.stop>
        <view class="sheet-title">{{ editing ? '编辑记录' : '记一笔' }}</view>
        <view class="chips type-bar">
          <view class="chip" :class="{ 'chip-active': form.type === 'expense' }" @tap="setType('expense')">支出</view>
          <view class="chip" :class="{ 'chip-active': form.type === 'income' }" @tap="setType('income')">收入</view>
        </view>
        <view class="field">
          <text class="field-label">金额</text>
          <input v-model="form.amount" class="input" type="digit" placeholder="0.00" />
        </view>
        <view class="field">
          <text class="field-label">分类</text>
          <view class="chips">
            <view
              v-for="cat in categories"
              :key="cat"
              class="chip"
              :class="{ 'chip-active': form.category === cat }"
              @tap="setCategory(cat)"
            >{{ cat }}</view>
          </view>
        </view>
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
          <text class="field-label">备注</text>
          <textarea v-model="form.note" class="textarea" placeholder="例如：超市采购" />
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
.scope-bar, .type-bar { margin-bottom: 22rpx; }
.expense-box { background: #f2f4f7; }
.expense-box .stat-value { color: #4e5969; }
.balance { font-size: 32rpx; font-weight: 600; color: var(--primary-dark); }
.member-row { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; padding: 16rpx 0; border-bottom: 1rpx solid var(--border); }
.member-name { font-size: 26rpx; font-weight: 600; min-width: 100rpx; }
.member-nums { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 14rpx; font-size: 22rpx; }
.income-text { color: var(--primary); }
.expense-text { color: #4e5969; }
.balance-text { color: var(--primary-dark); font-weight: 600; }
.bar-row { display: flex; align-items: center; gap: 14rpx; margin-bottom: 16rpx; }
.bar-label { width: 80rpx; font-size: 24rpx; color: var(--text-secondary); }
.bar-track { flex: 1; height: 16rpx; background: #f0f1f3; border-radius: 999rpx; overflow: hidden; }
.bar-fill { height: 100%; background: var(--primary); border-radius: 999rpx; }
.bar-value { width: 140rpx; text-align: right; font-size: 22rpx; color: var(--text-secondary); }
.list { display: block; }
.record-card { padding: 24rpx; }
.icon { width: 60rpx; height: 60rpx; border-radius: 16rpx; display: flex; align-items: center; justify-content: center; font-size: 32rpx; margin-right: 18rpx; }
.icon.expense { background: #f2f4f7; color: #4e5969; }
.icon.income { background: var(--primary-light); color: var(--primary); }
.record-title { font-size: 28rpx; font-weight: 600; }
.amount { font-size: 28rpx; font-weight: 600; }
.amount.income { color: var(--primary); }
.amount.expense { color: #4e5969; }
.footer { margin-top: 16rpx; }
.link { color: var(--primary); font-size: 24rpx; }
.gap { gap: 18rpx; }
.field-row { display: flex; gap: 18rpx; }
.half { flex: 1; }
.picker { display: flex; align-items: center; }
</style>
