import assert from 'node:assert/strict'
import test from 'node:test'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'
import { apply, complete, find, schemes, solved, standard, turn } from '../app/cube.ts'
import { seq } from '../app/course.ts'
import { eoHelp, epHelp, lrHelp } from '../app/edgeHelp.ts'
import {milestone,samples,layouts,finishes,recognize} from '../app/edgeStudy.ts'
import {eoExample,eoReady,epOrder,route} from '../app/prototype/flow.ts'
import { eoDone, eoState, lrDone, epDone } from '../app/lse.ts'

// Generate real sticker states independently of the helper's route choices.
function examples(observe,actions){
  const states=new Map([[observe(solved),solved]])
  for(const cube of states.values())for(const moves of actions){
    const next=apply(cube,moves)
    if(!states.has(observe(next)))states.set(observe(next),next)
  }
  return [...states.values()]
}
const slots={UF:'UF',LU:'UL',UB:'UB',RU:'UR',DF:'DF',DB:'DB'}
const at=(c,id)=>slots[Object.keys(slots).find(k=>find(solved,k).p.join()===find(c,id).p.join())]
function front(c){
  const corner=c.find(q=>q.p.join()==='-1,1,1')
  return Object.keys(corner.stickers).find(f=>corner.stickers[f][2]===1)
}
const sides=c=>[at(c,'LU'),at(c,'RU'),front(c)]
const four=['UF','UB','DF','DB']
const order=c=>four.map(p=>four.find(id=>at(c,id)===p))
const bridges=solved.filter(q=>q.p[0]&&q.p[1]<=0)
function play(c,steps){
  assert.ok(steps)
  for(const {moves,title,why} of steps){
    assert.ok(moves.length&&title&&why)
    for(const move of moves){
      assert.match(move,/^[UM]['2]?$/)
      c=turn(c,move)
      assert.ok(bridges.every(q=>complete(c,q.id)))
    }
  }
  return c
}

test('EO：32 种坏棱分布 × 两种中心轴，中心反色也能接续',()=>{
  const states=examples(c=>eoState(c).bad.sort().join()+eoState(c).axis,[['M'],['U']])
  assert.equal(states.length,64)
  for(const c of states){
    const {bad,axis}=eoState(c)
    const steps=eoHelp(bad.reverse(),axis)
    assert.equal(steps.length===0,eoDone(c))
    assert.ok(eoDone(play(c,steps)))
    // The same bad slots and axis with centres half a turn away.
    const other=apply(c,seq("U2 M' U2 M2 U2 M' U2 M2"))
    assert.deepEqual(eoState(other).bad,eoState(c).bad)
    assert.notEqual(eoState(other).top,eoState(c).top)
    assert.ok(eoDone(play(other,steps)))
  }
  assert.equal(eoHelp(['UF'],true),undefined)
})

test('左右顶棱：30 对位置 × 四种正面角贴，已同排时只调顶',()=>{
  const states=examples(c=>sides(c).join(),[['U'],['M2'],seq("M' U2 M"),seq("M U2 M'")])
  assert.equal(states.length,120)
  for(const c of states){
    const steps=lrHelp(standard,...sides(c))
    assert.equal(steps.length===0,lrDone(c))
    assert.ok(lrDone(play(c,steps)))
  }
  assert.deepEqual(lrHelp(standard,...sides(turn(solved,'U')))[0].moves,["U'"])
  assert.equal(lrHelp(standard,'DF','DF','F'),undefined)
})

test('末四棱：中心归正后 12 种排列都还原；拒绝奇置换与重复',()=>{
  const states=examples(c=>order(c).join(),[seq("M U2 M' U2"),seq("U2 M' U2 M")])
  assert.equal(states.length,12)
  for(const c of states){
    const ids=order(c)
    const steps=epHelp(standard,ids)
    assert.equal(steps.length===0,ids.join()===four.join())
    assert.deepEqual(play(c,steps),solved)
    assert.equal(epHelp(standard,[ids[1],ids[0],...ids.slice(2)]),undefined)
  }
  assert.equal(epHelp(standard,['UF','UF','DF','DB']),undefined)
})

test('24 种持方各 20 个固定种子打乱，逐段重读实物并连解',()=>{
  let seed=25
  const moves=seq("M M' M2 U U' U2")
  for(const s of schemes)for(let i=0;i<20;i++){
    const scramble=Array.from({length:30},()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      return moves[seed%moves.length]
    })
    let c=apply(solved,scramble)
    const {bad,axis}=eoState(c)
    c=play(c,eoHelp(bad,axis))
    assert.ok(eoDone(c))
    c=play(c,lrHelp(s,...sides(c)))
    assert.ok(lrDone(c))
    if(!complete(c,'U'))c=turn(c,'M2')
    assert.ok(complete(c,'U')&&complete(c,'F'))
    assert.deepEqual(play(c,epHelp(s,order(c))),solved)
  }
})

test('组件：按图选六棱，换持方清空，重复点选可撤销，四棱只需选前面两条',async t=>{
  const dom=new JSDOM('<div id="root"></div>')
  const {window}=dom
  Object.assign(globalThis,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
  const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},appType:'custom'})
  const root=createRoot(document.querySelector('#root'))
  t.after(async()=>{act(()=>root.unmount());await vite.close();window.close()})
  const {EdgeHelp}=await vite.ssrLoadModule('/EdgeHelp.tsx')
  const show=(stage,scheme=standard)=>act(()=>root.render(createElement(EdgeHelp,{stage,scheme})))
  const el=sel=>document.querySelector(sel)
  const click=sel=>act(()=>el(sel).click())
  const text=()=>document.body.textContent
  show('eo')
  assert.ok(!el('select,input'))
  click('[data-axis=fb]')
  click('[data-top="0"]')
  assert.equal(document.querySelectorAll('[data-bad]').length,2)
  click('[data-bad=none]')
  assert.match(text(),/顶中心/)
  assert.equal(el('code').textContent,'M')
  click('.ed-steps button:last-child')
  assert.ok(el('.ed-change'))
  const s=schemes.find(s=>s.D!==standard.D)
  show('eo',s)
  assert.ok(!el('.ed-plan,[data-top]'))
  show('lr',s)
  assert.ok(text().includes(s.U+s.L))
  click('[data-place=DF]');click('[data-place=DF]')
  assert.ok(!el('[aria-pressed=true]'))
  click('[data-place=DF]');click('[data-place=DB]')
  assert.ok(el('.ed-main').disabled)
  click('[data-front=F]');click('.ed-main')
  assert.match(text(),/两条都藏好了/)
  click('.ed-steps button:last-child')
  assert.match(text(),/沿对角提起/)
  show('ep')
  click('[data-center=other]')
  assert.match(text(),/六棱方向/)
  assert.ok(!el('[data-upper]'))
  click('[data-center=D]')
  click('[data-upper=UF]')
  assert.equal(document.querySelectorAll('[data-lower]').length,3)
  click('[data-lower=DF]')
  assert.equal(el('code').textContent,'M2')
  click('.ed-back')
  click('[data-center=U]')
  click('[data-upper=UF]')
  click('[data-lower=DF]')
  assert.match(text(),/可以跳过/)
})

test('顶底图覆盖 64 种方向状态，前面两棱和中心唯一确定所有 24 种收尾',()=>{
  const all=[0,1,2,3,4].flatMap(n=>layouts(n))
  assert.equal(new Set(all.map(a=>a.join())).size,32)
  for(const bad of all)for(const axis of [true,false]){
    const c=eoExample(bad,axis)
    assert.equal(eoState(c).axis,axis)
    assert.deepEqual(eoState(c).bad.sort(),[...bad].sort())
    const path=route('eo',c)
    assert.ok(eoDone(path.at(-1).end))
    for(const [i,step] of path.entries()){
      const goal=milestone('eo',path,i)
      if(!goal)continue
      if(eoReady(step.cube)){
        assert.equal(eoState(goal.cube).middle.length,4)
        assert.deepEqual(turn(goal.cube,step.moves.at(-1)),step.end)
      }else{
        assert.ok(eoReady(goal.cube))
        assert.ok(path.slice(i).some(b=>b.end===goal.cube))
      }
    }
  }
  for(const flipped of [false,true])for(const top of four){
    const choices=finishes(top,flipped)
    assert.equal(new Set(choices.map(q=>q.order[2])).size,3)
    for(const {cube,order} of choices){
      assert.equal(eoState(cube).top,flipped?'D':'U')
      assert.equal(order[0],top)
      assert.deepEqual(epOrder(cube),order)
      const path=route('ep',cube)
      assert.ok(epDone(path.at(-1).end))
      for(const [i,step] of path.entries()){
        const goal=milestone('ep',path,i)
        if(!goal)continue
        const order=epOrder(goal.cube)
        if(order[2]!=='DF')assert.equal(order[0],'DF')
        else assert.equal(order[1],'DB')
      }
    }
  }
})

test('三阶段十二个例题的每组图解都来自实际动作，目标在所有持方下不变',()=>{
  for(const [stage,done] of [['eo',eoDone],['lr',lrDone],['ep',epDone]]){
    for(const {cube} of samples(stage))for(const scheme of schemes){
      assert.ok(recognize(stage,cube,scheme))
      let c=cube
      for(const step of route(stage,c,scheme)){
        assert.deepEqual(c,step.cube)
        c=apply(c,step.moves)
        assert.deepEqual(c,step.end)
        assert.doesNotMatch(step.why+step.aim+step.body,/undefined/)
      }
      assert.ok(done(c))
    }
  }
})
