// 网页端与小程序端通用的附件选择工具
// 网页端通过隐藏 file input + FileReader 读取为 DataURL，图片自动压缩以控制本地存储占用。

export function formatSize(bytes) {
  const n = Number(bytes || 0)
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

export function openAttachment(file) {
  if (!file || !file.url) return
  if (file.isImage) {
    uni.previewImage({ urls: [file.url] })
    return
  }
  if (typeof document !== 'undefined') {
    const a = document.createElement('a')
    a.href = file.url
    a.download = file.name || '附件'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    return
  }
  uni.showToast({ title: '请在支持下载的浏览器中打开', icon: 'none' })
}

function pickFileH5(accept) {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    if (accept) input.accept = accept
    input.style.display = 'none'
    document.body.appendChild(input)
    input.onchange = () => {
      const file = input.files && input.files[0]
      document.body.removeChild(input)
      if (!file) {
        reject(new Error('未选择文件'))
        return
      }
      resolve(file)
    }
    input.click()
  })
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}

function compressImage(file, maxEdge = 1280, quality = 0.8) {
  return readAsDataURL(file).then((raw) => new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      let w = img.width
      let h = img.height
      if (w > maxEdge || h > maxEdge) {
        const scale = maxEdge / Math.max(w, h)
        w = Math.round(w * scale)
        h = Math.round(h * scale)
      }
      try {
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      } catch (e) {
        resolve(raw)
      }
    }
    img.onerror = () => resolve(raw)
    img.src = raw
  }))
}

// 选择附件并返回可持久化对象：{ name, type, size, url, isImage }
export async function chooseAttachment(options = {}) {
  const accept = options.accept || '*/*'
  const maxMB = options.maxMB || 2

  // 小程序环境：走微信原生文件选择
  if (typeof wx !== 'undefined' && wx.chooseMessageFile && typeof document === 'undefined') {
    if (options.imageOnly) {
      const res = await uni.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['album', 'camera'] })
      const file = res.tempFiles[0]
      return {
        name: (file.tempFilePath || '').split('/').pop() || '图片',
        type: 'image/jpeg',
        size: file.size || 0,
        url: file.tempFilePath,
        isImage: true
      }
    }
    const res = await wx.chooseMessageFile({ count: 1, type: 'file' })
    const file = res.tempFiles[0]
    return {
      name: file.name || '附件',
      type: file.type || '',
      size: file.size || 0,
      url: file.path,
      isImage: /\.(png|jpe?g|gif|webp)$/i.test(file.name || '')
    }
  }

  // 网页端环境
  const file = await pickFileH5(accept)
  const isImage = /^image\//.test(file.type || '')
  if (file.size > maxMB * 1024 * 1024 && !isImage) {
    throw new Error(`文件超过 ${maxMB} MB，请压缩后再上传`)
  }
  const url = isImage ? await compressImage(file) : await readAsDataURL(file)
  return {
    name: file.name || '未命名文件',
    type: file.type || 'application/octet-stream',
    size: file.size || 0,
    url,
    isImage
  }
}
