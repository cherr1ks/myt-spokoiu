const assert = require('node:assert/strict')
const fs = require('node:fs')
const data = require('./data.json')
const html = fs.readFileSync('index.html','utf8')
assert.deepEqual(data.map(p=>p.id),[1,2,3])
for (const p of data) {
  assert.ok(p.steps.length>=2 && p.seconds>0 && p.description && p.title)
  assert.ok(fs.statSync(p.id+'.webp').size>0)
}
for (const id of ['home','list','log','contact','start','minutes','sound','step','time'])
  assert.ok(html.includes('id="'+id+'"'),id)
for (const file of ['style.css','cover.jpg','logo.svg','0.webp'])
  assert.ok(fs.statSync(file).size>0)
console.log('Catalog, navigation and media OK')
