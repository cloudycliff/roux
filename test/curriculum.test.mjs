import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, directions, faceOf, find, solved, standard, timeline } from '../app/cube.ts'
import { routeOf, startOf } from '../app/course.ts'
import { basics } from '../app/basics.ts'
import { bridges } from '../app/bridges.ts'
import { cmll } from '../app/cmll.ts'
import { lse } from '../app/lse.ts'
import { chapters, initial, lessons, success } from '../app/lesson.ts'
import { setupChecks } from '../app/setup.ts'
import { solveIds, solveRoute } from '../app/solve.ts'

const units=[basics,bridges,cmll,lse].flatMap(make=>make(standard))
const pairs=lessons(standard)
const solves=['A','B'].map(branch=>solveRoute(standard,branch))
const key=u=>`${u.topic}/${u.id}`
const unit=path=>units.find(u=>key(u)===path)
const pieces=new Set(solved.map(p=>p.id).filter(Boolean)) // 排除无贴纸的内核

function distinct(items,where) {
  assert.ok(Array.isArray(items),where)
  assert.equal(new Set(items).size,items.length,where)
}
function text(value,where) {
  assert.match(value,/\S/,where)
  assert.doesNotMatch(value,/undefined|NaN/,where)
}
function targets(ids,where) {
  distinct(ids,where)
  for(const id of ids)assert.ok(pieces.has(id),`${where}: ${id}`)
}
function moves(list,where) {
  assert.ok(Array.isArray(list) && list.length,where)
  for(const m of list)assert.match(m,/^[UDLRFBMESrz]['2]?$/,where)
}
function question(q,answers,where) {
  text(q.explain,where)
  distinct(q.options,where)
  for(const option of q.options)text(option,where)
  distinct(answers,where)
  assert.ok(answers.length && answers.length<q.options.length,where)
  for(const i of answers)assert.ok(Number.isInteger(i) && i>=0 && i<q.options.length,`${where}: ${i}`)
}

test('课程路径唯一，章节入口、跨课链接和整解停点都能解析到实际数据',()=>{
  const topics=new Set(units.map(u=>u.topic))
  assert.deepEqual(topics,new Set(['basics','fb','sb','cmll','cards','eo','lr','ep']))
  const paths=[...units.map(key),...pairs.map(l=>`pair/${l.id}`),...solveIds.map(id=>`solve/${id}`)]
  distinct(paths,'topic/id')
  for(const path of paths) {
    text(path,'topic/id')
    assert.match(path,/^[a-z]+\/[a-z0-9-]+$/)
  }
  for(const solve of solves)assert.deepEqual(solve.stages.map(stage=>stage.id),solveIds)
  const links=new Set([...topics,...paths].map(path=>`#${path}`))
  for(const u of units)for(const {label,href} of u.related??[]) {
    text(label,key(u))
    assert.ok(links.has(href),`${key(u)} → ${href}`)
  }
})

test('各章、卡片和整解的目标块、动作组、题目与答案索引有效',()=>{
  function beat(b,where) {
    text(b.title,where)
    text(b.why,where)
    moves(b.moves,where)
  }
  for(const u of units) {
    const where=key(u)
    for(const t of [u.title,u.intro,u.check,...u.hints])text(t,where)
    moves(u.setup,where)
    targets(u.targets,where)
    assert.ok(u.beats.length && u.hints.length,where)
    for(const b of u.beats)beat(b,where)
    if(u.question) {
      text(u.question.prompt,where)
      question(u.question,u.question.answers,where)
    }
  }
  for(const {stages} of solves)for(const stage of stages) {
    const where=`solve/${stage.id}`
    assert.ok(stage.beats.length,where)
    for(const b of stage.beats) {
      beat(b,where)
      targets(b.targets,where)
      text(b.watch,where)
      text(b.check,where)
    }
  }
})

test('配对课的章节、主线、另一解、反馈与同步对照均有对应对象；允许起点已配好',()=>{
  for(const l of pairs) {
    const where=`pair/${l.id}`
    text(chapters[l.chapter],where)
    targets(['LDF',l.edge],where)
    moves(l.setup,where)
    if(!l.steps.length)assert.ok(success(l,initial(l)),where)
    for(const step of [...l.steps,...(l.other??[])]) {
      text(step.title,where)
      text(step.why,where)
      moves([step.move],where)
      assert.ok(['edge','corner'].includes(step.track),where)
    }
    const q=l.question
    if(!q)continue
    question(q,[q.answer],where)
    for(const [i,feedback] of Object.entries(q.feedback??{})) {
      assert.ok(Object.hasOwn(q.options,i),where)
      text(feedback,where)
    }
    if(q.comparison) {
      distinct(q.comparison.ids,where)
      for(const id of q.comparison.ids)assert.ok(pairs.some(other=>other.id===id),`${where} → ${id}`)
    }
  }
})

test('实物摆题两处自检只引用题面上的角棱，含无高亮的盲题',()=>{
  for(const scene of [...units,...pairs.filter(l=>l.physicalSetup)]) {
    const start=startOf(scene)
    const checks=setupChecks(scene,standard)
    assert.equal(checks.length,2,scene.id)
    targets(checks.map(c=>c.id),scene.id)
    for(const c of checks) {
      assert.ok(c.id.length>=2,scene.id)
      const {stickers,p}=find(start,c.id)
      const slot=solved.find(q=>q.p.every((n,i)=>n===p[i])).id
      const position=[...slot].map(f=>f==='D'?'下':directions[f])
      assert.deepEqual([...c.position].sort(),position.sort(),scene.id)
      assert.equal(c.name,[...c.id].map(f=>standard[f]).join('')+(c.id.length===2?'棱':'角'),scene.id)
      const facing=[...c.id].map(f=>`${standard[f]}朝${directions[faceOf(stickers[f])]}`)
      assert.equal(c.description,facing.join('，'),scene.id)
    }
  }
})

test('整解与分课对接：右桥与 A 线收尾逐贴同题，顶角卡和借底手顺一致',()=>{
  const stages=Object.fromEntries(solves[0].stages.map(s=>[s.id,s]))
  for(const [stage,path] of [[stages.sb,'sb/workspace'],[stages.ep,'ep/back']]) {
    const u=unit(path)
    assert.deepEqual(stage.frames[0],startOf(u),path)
    assert.deepEqual(stage.moves,routeOf(u),path)
  }
  // 借底时四棱未必相同，不能把相同解法当成相同题面。
  assert.deepEqual(stages.lr.moves,routeOf(unit('lr/store')))
  const orient=routeOf(unit('cards/o-u'))
  assert.deepEqual(stages.cmll.beats[1].moves,orient)
  assert.deepEqual(stages.cmll.beats[3].moves,routeOf(unit('cards/j')))
  assert.deepEqual(unit('basics/stages').beats[2].moves,orient)
})

test('独立练习的起点不重复其他题面，也未出现在分课、配对和两条整解的演示整步中',()=>{
  // 按固定块序读全部贴纸的朝向，不以打乱字符串或题号判断重题。
  const signature=c=>c.flatMap(p=>Object.values(p.stickers).map(faceOf)).join('')
  const seen=new Map()
  function remember(frames,path) {
    frames.forEach((c,i)=>seen.set(signature(c),`${path} 第 ${i} 手`))
  }
  for(const u of units)if(!u.blind)remember(timeline(startOf(u),routeOf(u)),key(u))
  for(const l of pairs)for(const steps of [l.steps,l.other].filter(Boolean))
    remember(timeline(initial(l),steps.map(s=>s.move)),`pair/${l.id}`)
  for(const solve of solves)remember(solve.frames,'solve')
  for(const u of units.filter(u=>u.blind)) {
    assert.deepEqual(u.targets,[],key(u))
    const state=signature(startOf(u))
    assert.ok(!seen.has(state),`${key(u)} 重复 ${seen.get(state)}`)
    seen.set(state,key(u))
  }
})

test('基础双桥练习：前色中心从摆题到每组停点均在顶面，双桥完成也不改变它',()=>{
  const u=unit('basics/basics-practice')
  let cube=startOf(u)
  assert.ok(u.check.includes(`顶中心${standard.F}`))
  assert.equal(faceOf(find(cube,'F').stickers.F),'U')
  for(const b of u.beats) {
    cube=apply(cube,b.moves)
    assert.equal(faceOf(find(cube,'F').stickers.F),'U',b.title)
  }
})
