import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, complete, find, schemes, solved, standard, turn } from '../app/cube.ts'
import { routeOf, seq, startOf } from '../app/course.ts'
import { eoDone, eoState, epDone, lrDone, lse } from '../app/lse.ts'

const lessons=lse(standard)
const unit=id=>lessons.find(u=>u.id===id)
const play=(id,text)=>apply(startOf(unit(id)),seq(text))
const bad=c=>eoState(c).bad.sort().join(' ')
const pos=(c,id)=>find(c,id).p.join()
const at=(c,id,home)=>pos(c,id)===pos(solved,home)
const check=(id,c)=>unit(id).assess(c,[],false)

test('三章各有示范、易混题和新题；所有持方逐题验收，不能空手通过',()=>{
  assert.equal(lessons[0].id,'direction')
  assert.equal(new Set(lessons.map(u=>u.id)).size,lessons.length)
  for(const topic of ['eo','lr','ep']){
    const group=lessons.filter(u=>u.topic===topic)
    assert.ok(group.some(u=>!u.blind && u.beats.length>1))
    assert.ok(group.some(u=>u.question))
    assert.ok(group.some(u=>u.blind))
    for(const u of group.filter(u=>u.blind)){
      assert.deepEqual(u.targets,[])
      assert.doesNotMatch(u.title+u.intro,/[MU]['2]?/)
      for(const demo of group.filter(d=>!d.blind))assert.notDeepEqual(startOf(u),startOf(demo))
    }
  }
  for(const s of schemes){
    const units=lse(s)
    assert.deepEqual(units.map(routeOf),lessons.map(routeOf))
    assert.deepEqual(units.map(u=>u.setup),lessons.map(u=>u.setup))
    for(const u of units){
      const c=startOf(u),moves=routeOf(u)
      assert.ok(u.beats.every(b=>b.why && b.moves.length))
      assert.ok(u.targets.every(id=>find(c,id)))
      assert.ok(u.related.every(link=>/^#(solve\/)?(eo|lr|ep|cards)$/.test(link.href)))
      assert.ok(u.hints.length && u.check)
      if(!u.blind)assert.ok(u.observe(c))
      assert.equal(u.assess(c,moves,false).ok,false,u.id)
      const end=apply(c,moves)
      assert.ok(u.assess(end,moves,false).ok,u.id)
      assert.ok(u.assess(end,[],true).ok,u.id)
      if(u.topic==='ep')assert.deepEqual(end,solved)
    }
    assert.ok(units[0].intro.includes(`${s.U}顶${s.D}底`))
    const axis=units.find(u=>u.id==='axis'),lr=units.find(u=>u.id==='diagonal')
    assert.ok(axis.observe(startOf(axis)).includes(`顶中心${s.F}`))
    assert.ok(lr.observe(startOf(lr)).includes(`${s.U}${s.L}在 DF · ${s.U}${s.R}在 DB`))
    const ep=units.find(u=>u.id==='back')
    assert.ok(ep.observe(startOf(ep)).includes(`UB ${s.D}${s.B}`))
  }
})

test('C3–C5：四坏保持两拍；两种换人和两种翻法均可，半转对照不通过',()=>{
  const frames=['',"M'","M' U","M' U M"].map(text=>play('direction',text))
  assert.deepEqual(frames.map(bad),['DF UF UL UR','DB DF UL UR','DB DF UB UF',''])
  assert.deepEqual(frames.map(c=>eoState(c).middle.length),[2,2,4,0])
  assert.deepEqual(frames[1],startOf(unit('compare')))
  assert.deepEqual(unit('compare').question.answers.map(i=>unit('compare').question.options[i]),['U',"U'"])
  for(const m of ['U',"U'"]){
    const q=play('compare',m)
    assert.ok(check('compare',q).ok)
    assert.match(unit('compare').observe(q),/全场 4 坏 · 中层 4 坏/)
    for(const end of ['M',"M'"])assert.ok(check('direction',turn(q,end)).ok)
  }
  assert.ok(!check('compare',play('compare','U2')).ok)
  assert.equal(bad(play('compare','U2 M')),bad(frames[0]))
  const swapped=play('direction',"M' U' M")
  assert.ok(eoDone(swapped) && !lrDone(swapped))
  assert.ok(at(swapped,'LU','RU') && at(swapped,'RU','LU'))
  assert.ok(check('eo-practice',play('eo-practice',"M U' M'")).ok)
  assert.ok(!check('eo-practice',play('eo-practice',"M' U M")).ok)
})

test('C7：二坏能先变四坏；零坏中心错误单独反馈，反色中心允许通过',()=>{
  assert.equal(bad(startOf(unit('two'))),'UB UL')
  assert.equal(bad(play('two',"M'")),'DF UB UF UL')
  const c=startOf(unit('axis'))
  for(const state of [c,turn(c,'M2')]){
    assert.equal(bad(state),'')
    assert.equal(eoState(state).axis,false)
    const r=check('axis',state)
    assert.equal(r.ok,false)
    assert.match(r.message,/方向全好.*中心轴/)
    assert.doesNotMatch(r.message,/翻|坏棱/)
    assert.ok(eoDone(apply(state,routeOf(unit('axis')))))
  }
  const corrected=apply(c,routeOf(unit('axis')))
  assert.equal(eoState(corrected).top,'D')
  assert.ok(eoDone(corrected) && !lrDone(corrected))
  assert.ok(!eoDone(turn(solved,'D')))
  assert.ok(!eoDone(apply(solved,seq("R U R' U R U2 R'"))))
})

test('左右棱沿对角提升；区分色向、顶层偏移、棱互换与中心半转',()=>{
  const afterLift=play('diagonal','U M2')
  assert.ok(at(afterLift,'LU','UB') && at(afterLift,'RU','UF'))
  assert.match(check('diagonal',afterLift).message,/顶层/)
  const swapped=play('diagonal',"U' M2 U")
  assert.ok(eoDone(swapped) && !lrDone(swapped))
  assert.match(check('diagonal',swapped).message,/左右顶棱还没归位/)
  const saved=play('store',"U2 M' U2 M U' M U2 M'")
  assert.ok(at(saved,'LU','DB') && at(saved,'RU','DF') && eoDone(saved))
  const centre=turn(solved,'M2')
  const one=unit('one-stored')
  const long=apply(startOf(one),routeOf(one))
  assert.equal(eoState(long).top,'D')
  assert.ok(long.filter(p=>p.id.length>1).every(p=>complete(long,p.id)))
  assert.ok(lrDone(long) && !epDone(long))
  assert.match(check('back',turn(long,'M2')).message,/棱还没归位/)
  const shortcut=play('one-stored',"U' M' U2 M U'")
  assert.ok(check('one-stored',shortcut).ok && epDone(shortcut))
  assert.ok(lrDone(centre) && !epDone(centre))
  assert.match(check('back',centre).message,/中心仍差半圈/)
  assert.ok(check('centres',play('centres','M2 M2 U2 M2 U2')).ok)
})

test('两道三循环的上、前可见贴相同，背贴不同；反向操作和中间态都不算完成',()=>{
  const a=startOf(unit('back')),b=startOf(unit('front'))
  const stickers=(c,axis)=>c.flatMap(q=>Object.entries(q.stickers)
    .filter(([,n])=>n[axis]===1).map(([color])=>q.p.join()+color)).sort()
  assert.deepEqual(stickers(a,1),stickers(b,1))
  assert.deepEqual(stickers(a,2),stickers(b,2))
  assert.ok(at(a,'DB','UB') && at(b,'DF','UB'))
  assert.ok(!epDone(play('back',"U2 M U2 M'")))
  assert.ok(!epDone(play('back',"M U2 M'")))
  assert.match(check('back',a).message,/棱还没归位/)
})

// Enumerate only the observations used by each method, keeping real sticker states.
function examples(key,actions){
  const states=new Map([[key(solved),solved]])
  for(const c of states.values())for(const moves of actions){
    const next=apply(c,moves)
    if(!states.has(key(next)))states.set(key(next),next)
  }
  return [...states.values()]
}
function align(c,ready){
  for(let i=0;i<4;i++){
    if(ready(c))return c
    c=turn(c,'U')
  }
  assert.fail('四种顶层方向均无法满足条件')
}

test('EO 保底步骤覆盖 32 种坏棱分布 × 两种中心轴',()=>{
  const states=examples(c=>bad(c)+eoState(c).axis,[['M'],['U']])
  assert.equal(states.length,64)
  const inM=c=>eoState(c).middle.length
  const bottom=c=>eoState(c).bad.filter(p=>p.startsWith('D')).length
  for(let c of states){
    if(eoState(c).bad.length===6)c=turn(c,'M')
    if(eoState(c).bad.length===2){
      if(bottom(c)===2 || (bottom(c)===0 && inM(c)!==1)){
        c=turn(align(c,k=>inM(k)===2),'M')
      }
      c=turn(align(c,k=>inM(k)===1),'M')
    }
    if(eoState(c).bad.length===4){
      if(bottom(c)===0 || (bottom(c)===2 && inM(c)===3))c=turn(c,'M2')
      if(bottom(c)===1){
        const front=!eoState(c).bad.includes('DF')
        c=align(c,k=>!eoState(k).bad.includes(front?'UF':'UB'))
        c=turn(c,front?'M':"M'")
      }
      c=turn(align(c,k=>inM(k)===4),'M')
    }
    assert.equal(bad(c),'')
    if(!eoState(c).axis)c=apply(c,routeOf(unit('axis')))
    assert.ok(eoDone(c))
  }
})

test('借底法覆盖左右顶棱的 30 种位置 × 四种顶角偏移',()=>{
  const [front,back]=[1,3].map(i=>unit('store').beats[i].moves)
  const states=examples(c=>['LU','RU','LUF'].map(id=>pos(c,id)).join('/'),[['U'],['M2'],front,back])
  assert.equal(states.length,120)
  const target=(c,home)=>['LU','RU'].some(id=>at(c,id,home))
  for(let c of states){
    assert.ok(eoDone(c))
    if(lrDone(c))continue
    for(const [bottom,top,swap] of [['DF','UF',front],['DB','UB',back]]){
      if(!target(c,bottom))c=apply(align(c,k=>target(k,top)),swap)
    }
    const leftFront=at(c,'LU','DF')
    c=align(c,k=>find(k,'LUF').stickers.L[2]===(leftFront?-1:1))
    c=align(turn(c,'M2'),k=>complete(k,'LUF'))
    assert.ok(lrDone(c))
  }
})

test('按下前、下后顺序逐枚送回，覆盖中心调正后的 12 种排列',()=>{
  const front=routeOf(unit('front')),back=routeOf(unit('back'))
  const states=examples(c=>['UF','UB','DF','DB'].map(id=>pos(c,id)).join('/'),[front,back])
  assert.equal(states.length,12)
  for(let c of states){
    assert.ok(lrDone(c) && complete(c,'U'))
    if(at(c,'DF','DB'))c=apply(c,back)
    if(!complete(c,'DF'))c=apply(c,at(c,'DF','UF')?[...front.slice(1),'U2']:front)
    assert.ok(complete(c,'DF'))
    if(!complete(c,'DB'))c=apply(c,at(c,'DB','UB')?back:['U2',...back.slice(0,-1)])
    assert.deepEqual(c,solved)
  }
})
