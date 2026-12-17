'use strict'
const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const dialog = $('dialog')
const theme = $('#theme')
let practices = [], historyList = [], current, running = false, finished = false
let elapsed = 0, since, timer, phase, context, source, pulse

function save(key, value) {
  try { localStorage.setItem(key, value) }
  catch { $('#notice').textContent = 'Сховище недоступне. Зміни діють до закриття сторінки.' }
}
function setTheme() {
  theme.setAttribute('aria-pressed', document.documentElement.classList.contains('dark'))
}
setTheme()
theme.onclick = () => {
  save('theme',document.documentElement.classList.toggle('dark') ? 'dark' : 'light')
  setTheme()
}
try {
  const items = JSON.parse(localStorage.sessions || '[]')
  historyList = items.filter(x => x && [1,2,3].includes(x.id) &&
    [1,3,5,10].includes(x.minutes) && Number.isSafeInteger(x.date) && x.date > 0 && x.date <= Date.now())
} catch { $('#notice').textContent = 'Історію не вдалося прочитати. Можна почати нову практику.' }

function progress() {
  const minutes = historyList.reduce((sum,x) => sum+x.minutes,0)
  $('#records').innerHTML = '<h2>Практик за весь час — '+historyList.length+' · '+minutes+' хв</h2>' +
    (historyList.length ? '<ul>'+historyList.map(x =>
      '<li class="py-4 border-b border-current/20">'+new Date(x.date).toLocaleString('uk-UA')+
      ' — '+(practices.find(p=>p.id===x.id)?.title || 'Практика')+' · '+x.minutes+' хв</li>'
    ).join('')+'</ul><button class="mt-4 underline" id="clear">Очистити історію</button>' :
    '<p class="my-5">Заверши першу практику, щоб побачити її тут. Історія зберігається в цьому браузері.</p><a href="#list" class="primary rounded-full inline-flex">До практик</a>')
  if ($('#clear')) $('#clear').onclick = () => {
    if (confirm('Видалити всю історію практик у цьому браузері?')) {
      historyList = []
      save('sessions','[]')
      progress()
    }
  }
}
function route() {
  if (dialog.open) dialog.close()
  const page = ['list','log','contact'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home'
  for (const section of all('main section')) section.hidden = section.id!==page && !(page==='home' && section.id==='list')
  for (const a of all('nav a')) {
    if (a.hash==='#'+page) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  if (page==='log') progress()
  if (page==='home' && practices.length) render(0)
  window.scrollTo(0,0)
}
window.addEventListener('hashchange',route)
route()

function render(filter) {
  $('#filters').innerHTML = ['Усі',...practices.map(p=>p.category)].map((name,i)=>
    '<button data-filter="'+i+'" aria-pressed="'+(filter===i)+'">'+name+'</button>').join('')
  $('#cards').innerHTML = practices.filter(p=>!filter || p.id===filter).map(p=>
    '<button class="card" data-open="'+p.id+'"><img src="'+p.id+'.webp" width="760" height="399" alt="">'+
    '<span class="flex justify-between items-center p-5 gap-2"><span><span class="label">'+p.category+
    ' · 1–10 хв</span><span class="block mt-2 text-3xl font-serif tracking-tight">'+p.title+
    '</span></span><span class="round grid place-items-center text-2xl" aria-hidden="true">↗</span></span></button>').join('')
}
async function load() {
  try {
    const r = await fetch('data.json')
    if (!r.ok) throw Error()
    const rows = await r.json()
    if (rows.length!==3 || !rows.every((p,i)=>p.id===i+1 && p.steps.length && p.seconds>0 &&
      [p.title,p.category,p.description,...p.steps].every(t=>typeof t==='string' && t && !/[<>]/.test(t)))) throw Error()
    practices = rows
    render(0)
    progress()
  } catch {
    $('#cards').innerHTML = '<div>Не вдалося завантажити практики. Перевір з’єднання. Для локального запуску потрібен вебсервер. <button class="underline" id="retry">Повторити</button></div>'
    $('#retry').onclick = load
  }
}
load()
document.addEventListener('click',e => {
  const button = e.target.closest('button')
  if (!button) return
  if (button.dataset.filter) {
    const index = Number(button.dataset.filter)
    render(index)
    all('#filters button')[index].focus()
  }
  if (button.dataset.open) {
    current = practices.find(x=>x.id===Number(button.dataset.open))
    if (!current) { $('#cards').scrollIntoView(); return }
    $('#title').textContent = current.title
    $('#info').textContent = current.description
    reset()
    dialog.showModal()
    $('#start').focus()
    if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      gsap.fromTo(dialog,{opacity:0,y:18},{opacity:1,y:0,duration:.28,clearProps:'transform,opacity'})
  }
})
// Звук створюється лише після дії користувача.
function silence() {
  if (source) source.stop()
  source = null
  clearInterval(pulse)
}
function play() {
  silence()
  $('#audioError').textContent = ''
  const mode = $('#sound').selectedIndex
  if (!mode || !running) return
  try {
    context ||= new AudioContext()
    context.resume().catch(()=>$('#audioError').textContent='Звук заблоковано браузером.')
    const gain = context.createGain()
    gain.connect(context.destination)
    if (mode===1) {
      const buffer = context.createBuffer(1,context.sampleRate*6,context.sampleRate)
      const samples = buffer.getChannelData(0)
      let last = 0
      for (let i=0;i<samples.length;i++) {
        last = last*.975 + (Math.random()-.5)*.08
        samples[i] = last * (.45-.42*Math.cos(i*2*Math.PI/samples.length))
      }
      source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      gain.gain.value = .45
      source.connect(gain)
      source.start()
    } else {
      source = context.createOscillator()
      source.frequency.value = 523.25
      source.connect(gain)
      const ring = () => {
        const t = context.currentTime
        gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(.07,t+.04)
        gain.gain.exponentialRampToValueAtTime(.0001,t+3)
      }
      ring()
      source.start()
      pulse = setInterval(ring,6000)
    }
  } catch { $('#audioError').textContent='Звук недоступний. Таймер працює у тиші.' }
}
$('#sound').onchange = play
function stop() {
  running = false
  clearInterval(timer)
  silence()
}
function tick() {
  const ms = elapsed + (running ? performance.now()-since : 0)
  const left = Math.max(0,Math.ceil((Number($('#minutes').value)*60000-ms)/1000))
  $('#time').textContent = [Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':')
  if (!left && running) {
    stop()
    finished = true
    historyList.unshift({id:current.id,date:Date.now(),minutes:Number($('#minutes').value)})
    save('sessions',JSON.stringify(historyList))
    progress()
    $('#step').textContent = 'Практику завершено'
    $('#start').textContent = 'Повторити'
    $('#minutes').disabled = false
    return
  }
  const part = ms/(current.seconds*1000)
  const message = running ? current.steps[Math.floor(part)%current.steps.length] : elapsed ? 'Пауза' : 'Готові?'
  if (message!==phase) $('#step').textContent = phase = message
  $('#orb').style.transform = 'scale('+(current.id===1 ? .83-.17*Math.cos(Math.PI*part) : 1)+')'
}
function reset() {
  stop()
  finished = false
  elapsed = 0
  phase = ''
  $('#minutes').disabled = false
  $('#start').textContent = 'Почати'
  $('#audioError').textContent = ''
  tick()
}
$('#start').onclick = () => {
  if (running) {
    tick()
    if (finished) return
    elapsed += performance.now()-since
    stop()
    $('#start').textContent = 'Продовжити'
    tick()
  } else {
    if (finished) reset()
    since = performance.now()
    running = true
    $('#minutes').disabled = true
    $('#start').textContent = 'Пауза'
    play()
    tick()
    timer = setInterval(tick,50)
  }
}
$('#minutes').onchange = $('#reset').onclick = reset
$('#close').onclick = () => dialog.close()
dialog.onclose = stop
window.addEventListener('pagehide',()=>dialog.close())

const fields = all('form label input,form textarea')
const checks = [
  [/^(?=.*\p{L}.*\p{L})[\p{L} ’ʼ'-]{2,50}$/u,'Вкажи ім’я, щонайменше дві літери.'],
  [/^(?!.*\.\.)[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i,'Приклад адреси — name@example.com.'],
  [/^(?:\+380 [1-9]\d \d{3} \d{2} \d{2})?$/,'Введи повний номер +380 XX XXX XX XX або залиш поле порожнім.'],
  [/^[\s\S]{10,800}$/u,'Напиши від 10 до 800 символів.']
]
fields.forEach((field,i)=>{
  field.nextElementSibling.id='error'+i
  field.setAttribute('aria-describedby','error'+i)
  field.oninput = () => {
    if (i===2) {
      const value = field.value.trim()
      const compact = value.replace(/[ ()-]/g,'')
      const match = /^(?:\+?380|0)([1-9]\d{8})$/.exec(compact)
      if (match) {
        const digits = match[1]
        field.value = '+380 '+[digits.slice(0,2),digits.slice(2,5),digits.slice(5,7),digits.slice(7)].join(' ')
      }
    }
    field.nextElementSibling.textContent=''
    field.removeAttribute('aria-invalid')
    $('#result').textContent=''
  }
})
$('form').onsubmit = async e => {
  e.preventDefault()
  const send = $('#send')
  if (send.disabled) return
  const result = $('#result')
  result.textContent = ''
  let first
  fields.forEach((field,i)=>{
    const valid = checks[i][0].test(field.value.trim()) && field.validity.valid
    field.nextElementSibling.textContent = valid ? '' : checks[i][1]
    field.setAttribute('aria-invalid',!valid)
    if (!valid) first ||= field
  })
  if (first) { first.focus(); return }
  const [name,email,phone,message] = fields.map(f=>f.value.trim())
  const website = $('#website').value
  send.disabled = true
  fields.forEach(f=>f.readOnly=true)
  result.textContent='Надсилаємо…'
  const controller = new AbortController()
  const timeout = setTimeout(()=>controller.abort(),15000)
  try {
    const response = await fetch('/api/feedback',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name,email,phone,message,website}),
      signal:controller.signal
    })
    if(response.status===422) {
      result.textContent='Перевір дані. Сервер відхилив відгук.'
      return
    }
    if (response.status!==201) throw Error()
    const receipt = await response.json()
    if (!receipt.ok || !receipt.id) throw Error()
    $('form').reset()
    result.textContent='Дякуємо! Відгук отримано. Номер — '+receipt.id.slice(0,8)+'.'
  } catch {
    result.textContent='Надсилання не підтверджено. Текст залишився у формі. Спробуй пізніше.'
  } finally {
    clearTimeout(timeout)
    send.disabled=false
    fields.forEach(f=>f.readOnly=false)
  }
}

const lib=document.createElement('script')
lib.src='https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js'
document.head.append(lib)
if (location.hostname.endsWith('.vercel.app')) {
  const analytics=document.createElement('script')
  analytics.src='/_vercel/insights/script.js'
  document.head.append(analytics)
}
