<script>
import { COLLECTIONS } from '../../config'
import { list, add, update, remove } from '../../utils/cloud'

const emptyForm = () => ({ id: '', name: '', role: '家庭成员', birthday: '', note: '' })

export default {
  data() {
    return {
      rows: [],
      showForm: false,
      editing: false,
      form: emptyForm(),
      roles: ['本人', '配偶', '父亲', '母亲', '子女', '家庭成员']
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    async load() {
      this.rows = await list(COLLECTIONS.members)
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
    onRoleChange(e) {
      this.form.role = this.roles[Number(e.detail.value)]
    },
    async save() {
      if (!this.form.name.trim()) {
        uni.showToast({ title: '请填写姓名', icon: 'none' })
        return
      }
      if (this.editing) {
        await update(COLLECTIONS.members, this.form.id, {
          name: this.form.name.trim(),
          role: this.form.role,
          birthday: this.form.birthday,
          note: this.form.note
        })
      } else {
        await add(COLLECTIONS.members, {
          name: this.form.name.trim(),
          role: this.form.role,
          birthday: this.form.birthday,
          note: this.form.note
        })
      }
      this.showForm = false
      await this.load()
      uni.showToast({ title: this.editing ? '已更新' : '已添加', icon: 'success' })
    },
    confirmRemove(row) {
      uni.showModal({
        title: '删除成员',
        content: `确定删除 ${row.name} 吗？相关记录不会被删除。`,
        success: async (res) => {
          if (res.confirm) {
            await remove(COLLECTIONS.members, row.id)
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
        <view class="page-title">家庭成员</view>
        <view class="page-subtitle">共 {{ rows.length }} 人 · 成员档案独立管理</view>
      </view>
      <view class="btn btn-primary btn-sm" @tap="openAdd">+ 添加</view>
    </view>

    <view v-if="rows.length" class="member-list">
      <view v-for="row in rows" :key="row.id" class="card member-card">
        <view class="row">
          <view class="avatar">{{ row.name.slice(0, 1) }}</view>
          <view class="grow">
            <view class="row gap">
              <text class="name">{{ row.name }}</text>
              <text class="badge">{{ row.role }}</text>
            </view>
            <view class="hint">生日 {{ row.birthday || '未填写' }}</view>
            <view v-if="row.note" class="note">{{ row.note }}</view>
          </view>
        </view>
        <view class="divider"></view>
        <view class="row-between">
          <text class="hint">档案编号 {{ String(row.id).slice(-8) }}</text>
          <view class="row gap">
            <text class="link" @tap="openEdit(row)">编辑</text>
            <text class="link danger" @tap="confirmRemove(row)">删除</text>
          </view>
        </view>
      </view>
    </view>
    <view v-else class="card empty">还没有成员，先添加一位吧</view>

    <view v-if="showForm" class="mask" @tap="closeForm">
      <view class="sheet" @tap.stop>
        <view class="sheet-title">{{ editing ? '编辑成员' : '添加成员' }}</view>
        <view class="field">
          <text class="field-label">姓名</text>
          <input v-model="form.name" class="input" placeholder="例如：道一" />
        </view>
        <view class="field">
          <text class="field-label">角色</text>
          <picker mode="selector" :range="roles" @change="onRoleChange">
            <view class="input picker">{{ form.role }}</view>
          </picker>
        </view>
        <view class="field">
          <text class="field-label">生日</text>
          <input v-model="form.birthday" class="input" placeholder="YYYY-MM-DD（选填）" />
        </view>
        <view class="field">
          <text class="field-label">备注</text>
          <textarea v-model="form.note" class="textarea" placeholder="联系方式、健康注意事项等" />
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
.member-list { display: block; }
.member-card { padding: 24rpx; }
.avatar { width: 88rpx; height: 88rpx; border-radius: 50%; background: var(--primary-light); color: var(--primary-dark); display: flex; align-items: center; justify-content: center; font-size: 36rpx; margin-right: 20rpx; }
.grow { flex: 1; }
.gap { gap: 14rpx; }
.name { font-size: 32rpx; font-weight: 600; }
.note { font-size: 24rpx; color: var(--text-secondary); margin-top: 8rpx; }
.link { color: var(--primary); font-size: 24rpx; }
.picker { display: flex; align-items: center; }
</style>
