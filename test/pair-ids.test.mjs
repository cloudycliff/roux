import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, direction, layerNames, schemes, standard } from '../app/cube.ts'
import { alpha, assessPair, beta, initial, lessons, movesFor, pairVersion, readPairProgress, success } from '../app/lesson.ts'

const scenes=lessons(standard)
const byId=id=>scenes.find(l=>l.id===id)

test('A 课 12 个场景的路由独立于持方、题号及标题',()=>{
  const ids=['intro','keep-base','swap-partner','track-sticker','parallel','alpha','beta',
    'repair','two-solutions','crossed','already-paired','skew']
  for(const scheme of schemes) {
    const all=lessons(scheme)
    assert.deepEqual(all.map(l=>l.id),ids)
    assert.deepEqual(all.find(l=>l.id==='alpha').setup,alpha)
    assert.deepEqual(all.find(l=>l.id==='beta').setup,beta)
  }
  assert.deepEqual(scenes.filter(l=>l.practiceFirst).map(l=>l.id),['repair'])
  assert.deepEqual(scenes.filter(l=>l.question?.unaided).map(l=>l.id),ids.slice(-4))
  for(const l of scenes) {
    const renamed={...l,chapter:99,name:'新题名'}
    for(const steps of [l.steps,l.other].filter(Boolean)) {
      const end=apply(initial(l),steps.map(s=>s.move))
      assert.equal(success(renamed,end),success(l,end))
      for(const s of steps)assert.ok(['edge','corner'].includes(s.track))
    }
  }
})

test('对照场景按 ID 引用，各自的手顺和贴纸朝向与答案一致',()=>{
  for(const id of ['alpha','beta']) {
    const q=byId(id).question
    assert.deepEqual(q.comparison.ids,['alpha','beta'])
    assert.equal(q.feedback[2],'位置对了，再看朝向')
    for(const other of q.comparison.ids) {
      const l=byId(other),start=initial(l),end=apply(start,movesFor(l))
      assert.equal(l.steps.length,byId(id).steps.length)
      assert.equal(l.question.options[l.question.answer],`朝${direction(end,l.edge,'L')}`)
    }
  }
  assert.equal(byId('two-solutions').other[0].track,'corner')
  assert.deepEqual(byId('parallel').steps.map(s=>s.track),['edge','edge','corner','corner'])
})

test('A8 从 F2 U B2 枚举 27 手：自由接受两解，固定角、固定棱各接受一解',()=>{
  const l=byId('two-solutions'),start=initial(l)
  assert.deepEqual(l.setup,['F2','U','B2'])
  const moves=layerNames.flatMap(layer=>[layer,layer+"'",layer+'2'])
  for(const [rule,expected] of Object.entries({free:["E'","U'"],corner:["E'"],edge:["U'"]})) {
    const origin={step:0,alternative:false,rule}
    assert.equal(assessPair(l,start,origin,[]).ok,false)
    const accepted=moves.filter(m=>assessPair(l,apply(start,[m]),origin,[m]).ok)
    assert.deepEqual(accepted.sort(),expected)
  }
  const done=byId('already-paired')
  assert.equal(assessPair(done,initial(done),{step:0,alternative:false},[]).ok,true)
})

test('A8 终点合对不抵消挪动保护块、超手、撤销或从演示终点接管',()=>{
  const l=byId('two-solutions'),start=initial(l)
  const check=(history,rule,extra={})=>assessPair(l,apply(start,history),{step:0,alternative:false,rule,...extra},history)
  assert.match(check(["U'"],'corner').reason,/第 1 手 U' .*角块/)
  assert.match(check(["E'"],'edge').reason,/第 1 手 E' .*棱块/)
  const restored=['D','U',"U'","D'","E'"]
  assert.equal(check(restored,'free').ok,true)
  assert.match(check(restored,'corner').reason,/第 2 手 U .*角块/)
  assert.match(check(['D2','D2',"E'"],'corner').reason,/已用 3 手，超过一步/)
  assert.match(check(["U'"],'edge',{undone:true}).reason,/撤销/)
  const stop={step:1,alternative:true,rule:'edge'}
  const solved=apply(start,["U'"])
  assert.match(assessPair(l,solved,stop,[]).reason,/题面起点/)
  assert.equal(assessPair(l,solved,{...stop,rule:'free'},[]).ok,true)
})

const record={version:pairVersion,step:1,alternative:false,answer:0,hint:1,compare:true,
  physical:true,setupStep:3,practice:true,attempt:{step:0,alternative:false,history:["U'",'B2']}}
test('演示、实物和虚拟分别续接；重答后仍可恢复另一解法上的尝试',()=>{
  assert.deepEqual(readPairProgress(byId('alpha'),JSON.stringify(record)),record)
  const retry={...record,step:0,answer:-1,hint:0,compare:false,physical:false,setupStep:0,practice:false,
    attempt:{step:1,alternative:true,history:['U']}}
  const l=byId('two-solutions')
  const restored=readPairProgress(l,JSON.stringify(retry))
  assert.deepEqual(restored,retry)
  const {step,alternative,history}=restored.attempt
  const origin=apply(initial(l),(alternative?l.other:l.steps).slice(0,step).map(s=>s.move))
  assert.deepEqual(apply(origin,history),initial(l))
})

test('A8 重答保留看解、求助、复练与本次计数标记；限制不可跨题或从演示半路恢复',()=>{
  const l=byId('two-solutions')
  const attempt={step:0,alternative:true,history:["E'"],rule:'corner',undone:false,recorded:true}
  const saved={...record,step:0,answer:-1,hint:0,compare:false,physical:false,setupStep:0,
    seen:true,helped:true,passed:true,attempt}
  const read=patch=>readPairProgress(l,JSON.stringify({...saved,...patch}))
  assert.deepEqual(read({}),saved)
  for(const patch of [{rule:'other'},{step:1},{recorded:1},{undone:'no'}]) {
    assert.equal(read({attempt:{...attempt,...patch}}),undefined)
  }
  assert.equal(read({seen:'yes'}),undefined)
  assert.equal(readPairProgress(byId('crossed'),JSON.stringify({...saved,attempt:{...attempt,alternative:false}})),undefined)
})

test('旧版、越界、非法动作和未答先展示答案的记录均失效',()=>{
  for(const raw of ['','{','null','{}'])assert.equal(readPairProgress(byId('intro'),raw),undefined)
  for(const patch of [
    {version:pairVersion+1},{step:1.5},{step:2},{alternative:true},{answer:-1},{answer:4},
    {hint:6},{setupStep:5},{practice:'yes'},{attempt:null},
    {attempt:{...record.attempt,history:['X123']}},{attempt:{...record.attempt,step:-1}}
  ])assert.equal(readPairProgress(byId('alpha'),JSON.stringify({...record,...patch})),undefined)
  assert.equal(readPairProgress(byId('intro'),JSON.stringify(record)),undefined)
})
