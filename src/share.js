import { upload } from '@vercel/blob/client'

document.getElementById('url').textContent = `${location.origin}/api/mcp`
const input = document.getElementById('file'), status = document.getElementById('status')

input.onchange = async () => {
  const file = input.files[0]
  if (!file) return
  if (file.size > 20 * 1024 * 1024) return void (status.textContent = 'That file is over 20 MB.')
  status.textContent = 'Uploading…'
  const code = crypto.randomUUID()
  try {
    await upload(`f/${code}/${file.name.replace(/[^\w .-]/g, '_').replace(/\.pdf$/i, '').slice(-70)}.pdf`, file, { access: 'private', handleUploadUrl: '/api/upload', contentType: 'application/pdf' })
    status.textContent = `3. Tell the assistant what to do, for example: “Compress file ${code}”`
  } catch (e) { status.textContent = `Upload failed: ${e.message}` }
}
