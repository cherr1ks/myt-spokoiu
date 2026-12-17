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

// Перевіряємо відхилені запити без доступу до сховища.
const feedback = require('./api/feedback.js')
async function testFeedback(){
  const headers = {origin:'https://myt-spokoiu.vercel.app','content-type':'application/json'}
  const data = {name:'Demo',email:'demo@example.org',website:'',message:'Test feedback',phone:''}
  const response = {setHeader(){},status(code){this.code=code;return this},json(){}}
  for (const phone of ['+380','+380 67 123 45 678','1234567891234','abc']) {
    await feedback({method:'POST',headers,body:{...data,phone}},response)
    assert.equal(response.code,422)
  }
  await feedback({method:'GET',headers},response)
  assert.equal(response.code,405)
  await feedback({method:'POST',headers:{...headers,origin:'https://example.org'},body:data},response)
  assert.equal(response.code,403)
  console.log('Feedback checks OK')
}
testFeedback().catch(e=>{console.error(e);process.exitCode=1})
