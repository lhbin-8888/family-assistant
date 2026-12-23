<script>
import { COLLECTIONS } from '../../config'
import { list, add, update, remove } from '../../utils/cloud'
import { chooseAttachment, formatSize, openAttachment } from '../../utils/upload'
import { SOLAR_CATEGORIES } from '../../data/solarBooks'

const COLORS = ['#ed7d31', '#2f7de1', '#2ea121', '#d4537e', '#7a5af8', '#b8860b', '#1a9aa8', '#c6533b']

function buildPresets() {
  const rows = []
  SOLAR_CATEGORIES.forEach((cat) => {
    cat.books.forEach((book) => {
      rows.push({
        id: 'solar-' + book.id,
        title: book.title,
        author: book.author || '',
        desc: book.summary || '',
        tags: book.tags || [],
        category: cat.id,
        categoryName: cat.name,
        content: book.content || '',
        color: cat.color,
        files: [],
        notes: '',
        preset: true
      })
    })
  })
  return rows
}

function parseMarkdown(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n')
  const out = []
  lines.forEach((raw) => {
    const line = raw.trim()
    if (!line) return
    if (line.startsWith('## ')) {
      out.push({ type: 'h2', text: line.slice(3).replace(/\*\*/g, '') })
    } else if (line.startsWith('# ')) {
      out.push({ type: 'h1', text: line.slice(2).replace(/\*\*/g, '') })
    } else if (line.startsWith('- ')) {
      out.push({ type: 'li', text: line.slice(2).replace(/\*\*/g, '') })
    } else {
      out.push({ type: 'p', text: line.replace(/\*\*/g, '') })
    }
  })
  return out
}

export default {
  data() {
    return {
      COLORS,
      categories: SOLAR_CATEGORIES,
      books: [],
      activeCategory: 'all',
      activeId: '',
      showForm: false,
      editing: false,
      form: { id: '', title: '', author: '', desc: '', category: '', color: COLORS[0], notes: '' }
    }
  },
  computed: {
    visibleBooks() {
      if (this.activeCategory === 'all') return this.books
      return this.books.filter((row) => row.category === this.activeCategory)
    },
    activeBook() {
      return this.books.find((row) => row.id === this.activeId) || null
    },
    activeContent() {
      return parseMarkdown(this.activeBook ? this.activeBook.content : '')
    },
    totalFiles() {
      return this.books.reduce((sum, row) => sum + (row.files ? row.files.length : 0), 0)
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    formatSize,
    openAttachment,
    categoryName(id) {
      const cat = this.categories.find((row) => row.id === id)
      return cat ? cat.name : '自定义'
    },
    async load() {
      const [books, settings] = await Promise.all([
        list(COLLECTIONS.knowledge),
        list(COLLECTIONS.settings)
      ])
      const initialized = settings.some((row) => row.key === 'solar_v2_initialized')
      if (!initialized) {
        const presets = buildPresets()
        const oldMap = {}
        books.forEach((row) => { oldMap[row.title] = row })
        const merged = presets.map((row) => {
          const old = oldMap[row.title]
          return old ? { ...row, files: old.files || [], notes: old.notes || '' } : row
        })
        const presetTitles = presets.map((row) => row.title)
        books.forEach((row) => {
          if (!presetTitles.includes(row.title)) merged.push({ ...row, preset: false })
        })
        for (const row of merged) {
          await add(COLLECTIONS.knowledge, row)
        }
        // 删除旧版书目（避免重复显示）
        for (const row of books) {
          await remove(COLLECTIONS.knowledge, row.id)
        }
        await add(COLLECTIONS.settings, { key: 'solar_v2_initialized', value: true })
        this.books = await list(COLLECTIONS.knowledge)
      } else {
        this.books = books
      }
      if (!this.activeId && this.books.length) this.activeId = this.books[0].id
    },
    selectCategory(id) {
      this.activeCategory = id
      const first = this.visibleBooks[0]
      if (first) this.activeId = first.id
    },
    selectBook(book) {
      this.activeId = book.id
    },
    openAdd() {
      this.editing = false
      const cat = this.activeCategory === 'all' ? this.categories[0] : this.categories.find((row) => row.id === this.activeCategory)
      this.form = {
        id: '', title: '', author: '', desc: '',
        category: cat ? cat.id : this.categories[0].id,
        color: cat ? cat.color : COLORS[0], notes: ''
      }
      this.showForm = true
    },
    openEdit(book) {
      this.editing = true
      this.form = {
        id: book.id, title: book.title, author: book.author || '', desc: book.desc || '',
        category: book.category || this.categories[0].id,
        color: book.color || COLORS[0], notes: book.notes || ''
      }
      this.showForm = true
    },
    onCategoryChange(e) {
      const id = this.form.category
      const cat = this.categories.find((row) => row.id === id)
      if (cat) this.form.color = cat.color
    },
    closeForm() {
      this.showForm = false
    },
    async save() {
      if (!this.form.title.trim()) {
        uni.showToast({ title: '请填写书名', icon: 'none' })
        return
      }
      const payload = {
        title: this.form.title.trim(),
        author: this.form.author.trim(),
        desc: this.form.desc.trim(),
        category: this.form.category,
        categoryName: this.categoryName(this.form.category),
        color: this.form.color,
        notes: this.form.notes.trim()
      }
      if (this.editing) {
        await update(COLLECTIONS.knowledge, this.form.id, payload)
      } else {
        const row = await add(COLLECTIONS.knowledge, { ...payload, tags: [], content: '', files: [], preset: false })
        this.activeId = row.id
      }
      this.showForm = false
      await this.load()
      uni.showToast({ title: '已保存', icon: 'success' })
    },
    async uploadToBook() {
      try {
        const file = await chooseAttachment({ accept: '*/*', maxMB: 2 })
        const book = this.activeBook
        if (!book) return
        const files = Array.isArray(book.files) ? book.files.slice() : []
        files.unshift(file)
        await update(COLLECTIONS.knowledge, book.id, { files })
        await this.load()
        uni.showToast({ title: '资料已上传', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: e.message || '上传失败', icon: 'none' })
      }
    },
    async removeFile(file) {
      const book = this.activeBook
      if (!book) return
      const files = (book.files || []).filter((item) => item.url !== file.url)
      await update(COLLECTIONS.knowledge, book.id, { files })
      await this.load()
    },
    confirmRemove(book) {
      uni.showModal({
        title: '删除书目',
        content: `确定删除「${book.title}」及其资料吗？`,
        success: async (res) => {
          if (res.confirm) {
            await remove(COLLECTIONS.knowledge, book.id)
            this.activeId = ''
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
        <view class="page-title">家庭知识库</view>
        <view class="page-subtitle">太阳系知识库体系 · 书架式浏览与资料上传</view>
      </view>
      <view class="btn btn-primary btn-sm" @tap="openAdd">+ 新增书目</view>
    </view>

    <view class="notice">按原「太阳系知识库」14 个分类、18 本书导入，点击书目可阅读正文并上传资料。当前共 {{ books.length }} 本书、{{ totalFiles }} 份上传资料。</view>

    <view class="tabs">
      <view class="tab" :class="{ 'tab-active': activeCategory === 'all' }" @tap="selectCategory('all')">全部</view>
      <view
        v-for="cat in categories"
        :key="cat.id"
        class="tab"
        :class="{ 'tab-active': activeCategory === cat.id }"
        @tap="selectCategory(cat.id)"
      >{{ cat.name }}</view>
    </view>

    <view class="section-title">书架 · {{ activeCategory === 'all' ? '全部分类' : categoryName(activeCategory) }}（{{ visibleBooks.length }} 本）</view>
    <view class="shelf">
      <view
        v-for="book in visibleBooks"
        :key="book.id"
        class="book"
        :class="{ 'book-active': activeId === book.id }"
        @tap="selectBook(book)"
      >
        <view class="book-cover" :style="{ background: book.color }">
          <view class="book-band"></view>
          <view class="book-category">{{ book.categoryName || categoryName(book.category) }}</view>
          <view class="book-title">{{ book.title }}</view>
          <view class="book-author">{{ book.author || '家庭收藏' }}</view>
        </view>
        <view class="book-meta">{{ (book.files || []).length }} 份资料</view>
      </view>
    </view>

    <view v-if="activeBook" class="card detail">
      <view class="row-between">
        <view class="detail-title">{{ activeBook.title }}</view>
        <view class="row gap">
          <text class="link" @tap="openEdit(activeBook)">编辑</text>
          <text class="link danger" @tap="confirmRemove(activeBook)">删除</text>
        </view>
      </view>
      <view class="hint">{{ activeBook.categoryName || categoryName(activeBook.category) }}<text v-if="activeBook.author"> · {{ activeBook.author }}</text></view>
      <view v-if="activeBook.desc" class="note">{{ activeBook.desc }}</view>
      <view v-if="(activeBook.tags || []).length" class="chips" style="margin-top: 14rpx;">
        <text v-for="tag in activeBook.tags" :key="tag" class="badge">{{ tag }}</text>
      </view>

      <view v-if="activeContent.length" class="reader">
        <view
          v-for="(line, idx) in activeContent"
          :key="idx"
          :class="'md-' + line.type"
        >{{ line.text }}</view>
      </view>

      <view v-if="activeBook.notes" class="note">笔记：{{ activeBook.notes }}</view>

      <view class="row-between" style="margin-top: 24rpx;">
        <view class="section-title" style="margin: 0;">归档资料</view>
        <view class="upload-btn" @tap="uploadToBook">+ 上传资料</view>
      </view>
      <view v-if="(activeBook.files || []).length" style="margin-top: 16rpx;">
        <view v-for="file in activeBook.files" :key="file.url" class="file-item" @tap="openAttachment(file)">
          <image v-if="file.isImage" class="file-thumb" :src="file.url" mode="aspectFill" />
          <view class="file-meta">
            <view class="file-name">{{ file.name }}</view>
            <view class="hint">{{ formatSize(file.size) }} · 点击打开</view>
          </view>
          <text class="link danger" @tap.stop="removeFile(file)">移除</text>
        </view>
      </view>
      <view v-else class="empty">这本书还没有上传资料，点击「上传资料」添加</view>
    </view>
    <view v-else class="card empty">暂无书目，点击右上角新增</view>

    <view v-if="showForm" class="mask" @tap="closeForm">
      <view class="sheet" @tap.stop>
        <view class="sheet-title">{{ editing ? '编辑书目' : '新增书目' }}</view>
        <view class="field">
          <text class="field-label">书名</text>
          <input v-model="form.title" class="input" placeholder="例如：乡土中国" />
        </view>
        <view class="field-row">
          <view class="field half">
            <text class="field-label">作者</text>
            <input v-model="form.author" class="input" placeholder="作者或来源" />
          </view>
          <view class="field half">
            <text class="field-label">分类（行星）</text>
            <picker :value="categories.findIndex(c => c.id === form.category)" :range="categories" range-key="name" @change="onCategoryChange">
              <view class="input picker">{{ categoryName(form.category) }}</view>
            </picker>
          </view>
        </view>
        <view class="field">
          <text class="field-label">简介</text>
          <textarea v-model="form.desc" class="textarea" placeholder="本书涵盖的知识范围" />
        </view>
        <view class="field">
          <text class="field-label">笔记</text>
          <textarea v-model="form.notes" class="textarea" placeholder="学习要点、来源说明" />
        </view>
        <view class="field">
          <text class="field-label">书脊颜色</text>
          <view class="chips">
            <view
              v-for="color in COLORS"
              :key="color"
              class="color-dot"
              :class="{ 'color-active': form.color === color }"
              :style="{ background: color }"
              @tap="form.color = color"
            ></view>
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
.shelf { display: grid; grid-template-columns: repeat(5, 1fr); gap: 20rpx; margin-bottom: 28rpx; }
@media (max-width: 600px) {
  .shelf { grid-template-columns: repeat(3, 1fr); gap: 14rpx; }
}
.book { display: flex; flex-direction: column; align-items: center; cursor: pointer; }
.book-cover { width: 100%; min-height: 220rpx; border-radius: 10rpx 16rpx 16rpx 10rpx; padding: 22rpx 16rpx; display: flex; flex-direction: column; justify-content: center; box-shadow: 4rpx 6rpx 14rpx rgba(0,0,0,0.12); position: relative; overflow: hidden; }
.book-band { position: absolute; left: 0; top: 0; bottom: 0; width: 10rpx; background: rgba(255,255,255,0.28); }
.book-active .book-cover { outline: 4rpx solid var(--primary-dark); outline-offset: 4rpx; }
.book-category { color: rgba(255,255,255,0.82); font-size: 18rpx; margin-bottom: 8rpx; text-align: center; }
.book-title { color: #fff; font-size: 26rpx; font-weight: 600; line-height: 1.35; text-align: center; }
.book-author { color: rgba(255,255,255,0.8); font-size: 18rpx; margin-top: 10rpx; text-align: center; }
.book-meta { font-size: 20rpx; color: var(--text-hint); margin-top: 10rpx; }
.detail-title { font-size: 32rpx; font-weight: 600; }
.color-dot { width: 52rpx; height: 52rpx; border-radius: 50%; border: 4rpx solid transparent; }
.color-active { border-color: var(--text); }
.reader { margin-top: 20rpx; padding: 20rpx 22rpx; background: #fafbfc; border: 1rpx solid var(--border); border-radius: 12rpx; }
.md-h1 { font-size: 32rpx; font-weight: 600; margin-bottom: 12rpx; }
.md-h2 { font-size: 28rpx; font-weight: 600; color: var(--primary-dark); margin-top: 18rpx; margin-bottom: 8rpx; }
.md-p { font-size: 26rpx; color: var(--text-secondary); margin: 8rpx 0; line-height: 1.7; }
.md-li { font-size: 26rpx; color: var(--text-secondary); margin: 8rpx 0 8rpx 28rpx; line-height: 1.7; position: relative; }
.md-li::before { content: '•'; position: absolute; left: -24rpx; color: var(--primary); }
</style>
