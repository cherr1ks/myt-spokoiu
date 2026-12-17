const { randomUUID } = require('node:crypto')

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.website !== '') return null
  const values = ['name','email','phone','message'].map(key => body[key])
  if (values.some(v => typeof v !== 'string')) return null
  const [name,email,phone,message] = values.map(s => s.trim())
  if (!/^(?=.*\p{L}.*\p{L})[\p{L} ’ʼ'-]{2,50}$/u.test(name)) return null
  if (email.length > 120 || !/^(?!.*\.\.)[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(email)) return null
  if (phone && !/^\+380 [1-9]\d \d{3} \d{2} \d{2}$/.test(phone)) return null
  if (!/^[\s\S]{10,800}$/u.test(message) || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(message)) return null
  return {name,email,phone,message}
}

module.exports = async function feedback(req,res) {
  res.setHeader('Cache-Control','no-store')
  const fail = status => res.status(status).json({ok:false})
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST')
    return fail(405)
  }
  if (req.headers.origin !== 'https://myt-spokoiu.vercel.app') return fail(403)
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return fail(415)
  if (Number(req.headers['content-length']) > 8192) return fail(413)
  let data
  try { data = validate(req.body) } catch { return fail(400) }
  if (!data) return fail(422)
  const id = randomUUID()
  const date = new Date().toISOString()
  try {
    const { put } = await import('@vercel/blob')
    const record = JSON.stringify({id,date,...data},null,2)
    await put('feedback/'+id+'.json',record,{
      access:'private',contentType:'application/json',addRandomSuffix:false
    })
    return res.status(201).json({ok:true,id})
  } catch {
    return fail(503)
  }
}

