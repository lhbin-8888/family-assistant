import { CLOUD_ENV } from '../config'

let cloudReady = false
let db = null

function localKey(collection) {
  return `life_assistant_${collection}`
}

function readLocal(collection) {
  try {
    const raw = uni.getStorageSync(localKey(collection))
    return raw ? JSON.parse(raw) : []
  } catch (e) {
    return []
  }
}

function writeLocal(collection, rows) {
  uni.setStorageSync(localKey(collection), JSON.stringify(rows))
}

function normalize(row) {
  if (!row) return row
  const { _id, ...rest } = row
  return { ...rest, id: row.id || _id }
}

export function initCloud() {
  if (!CLOUD_ENV) {
    cloudReady = false
    return false
  }
  // #ifdef MP-WEIXIN
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({ env: CLOUD_ENV, traceUser: true })
    db = wx.cloud.database()
    cloudReady = true
  }
  // #endif
  return cloudReady
}

export function isCloudReady() {
  return cloudReady
}

export function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export async function list(collection) {
  if (cloudReady && db) {
    const res = await db.collection(collection).orderBy('createdAt', 'desc').limit(100).get()
    return (res.data || []).map(normalize)
  }
  return readLocal(collection).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
}

export async function add(collection, payload) {
  const row = { ...payload, id: payload.id || uid(), createdAt: Date.now(), updatedAt: Date.now() }
  if (cloudReady && db) {
    const { id, ...rest } = row
    await db.collection(collection).add({ data: { ...rest, createdAt: Date.now(), updatedAt: Date.now() } })
    return row
  }
  const rows = readLocal(collection)
  rows.unshift(row)
  writeLocal(collection, rows)
  return row
}

export async function update(collection, id, patch) {
  if (cloudReady && db) {
    await db.collection(collection).doc(id).update({ data: { ...patch, updatedAt: Date.now() } })
    return
  }
  const rows = readLocal(collection)
  const idx = rows.findIndex((row) => row.id === id)
  if (idx >= 0) rows[idx] = { ...rows[idx], ...patch, updatedAt: Date.now() }
  writeLocal(collection, rows)
}

export async function remove(collection, id) {
  if (cloudReady && db) {
    await db.collection(collection).doc(id).remove()
    return
  }
  writeLocal(collection, readLocal(collection).filter((row) => row.id !== id))
}

export async function clearAll(collections) {
  for (const name of collections) {
    if (cloudReady && db) {
      const res = await db.collection(name).limit(100).get()
      await Promise.all((res.data || []).map((row) => db.collection(name).doc(row._id).remove()))
    } else {
      writeLocal(name, [])
    }
  }
}
