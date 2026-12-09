import { supabase, isSupabaseConfigured } from './supabase.js'

function renderToCanvas(file, size = 320) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const scale = Math.min(1, size / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas)
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

// Shrinks an uploaded image to a small JPEG data URL (fallback when offline).
export async function resizeImage(file, size = 320) {
  const canvas = await renderToCanvas(file, size)
  return canvas.toDataURL('image/jpeg', 0.82)
}

// Resizes and uploads an image to the Supabase `media` storage bucket,
// returning its public URL. Falls back to a data URL if Supabase is not configured.
export async function uploadMedia(file, folder = 'uploads', size = 320) {
  const canvas = await renderToCanvas(file, size)

  if (!isSupabaseConfigured) {
    return canvas.toDataURL('image/jpeg', 0.82)
  }

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', 0.84),
  )

  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage
    .from('media')
    .upload(path, blob, { contentType: 'image/jpeg', upsert: true })

  if (error) {
    throw new Error(error.message || 'Image upload failed.')
  }

  const { data } = supabase.storage.from('media').getPublicUrl(path)
  return data.publicUrl
}
