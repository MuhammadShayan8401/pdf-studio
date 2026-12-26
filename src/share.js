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
    status.textContent = 'Uploaded.'
    document.getElementById('prompt').textContent = `Compress file ${code}`
    document.getElementById('done').hidden = false
  } catch (e) { status.textContent = `Upload failed: ${e.message}` }
}

for (const button of document.querySelectorAll('[data-copy]'))
  button.onclick = async () => {
    await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent)
    button.textContent = 'Copied'
    setTimeout(() => { button.textContent = 'Copy' }, 1500)
  }
