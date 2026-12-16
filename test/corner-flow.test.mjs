import assert from 'node:assert/strict'
import test from 'node:test'
import { bothDone } from '../app/bridges.ts'
import { apply, complete, find, schemes, solved, standard, turn } from '../app/cube.ts'
import { fullCases, identifyCmll } from '../app/fullCmll.ts'
import { corners, six, slot } from '../app/labModel.ts'
import { epDone } from '../app/lse.ts'
import {
  backgrounds, checkCorners, exercise, handsFor, lanes, newRound, other, pairOf, pairs,
  recognize, resetPractice, resume, tracking,
} from '../app/cornerFlowModel.ts'

const cards=fullCases(standard)
const pi=cards.find(c=>c.id==='pi-3')

test('21 对覆盖完整库；重选不会改写首答，合练只换非标准角度',()=>{
  assert.equal(pairs.length,21)
  assert.deepEqual(pairs.flat().sort(),cards.map(c=>c.id).sort())
  for(const card of cards){
    const pair=pairOf(card.id)
    assert.equal(pair.length,2)
    const peer=pair.find(id=>id!==card.id)
    assert.equal(cards.find(c=>c.id===peer).group,card.group)
    const q=newRound('read',card.id,'main')
    assert.equal(q.angle,0)
    assert.equal(recognize(q,card.id),'right')
    q.answer=recognize(q,peer)
    assert.equal(q.answer,'retry')
    const restored=resume(q,cards)
    restored.answer=recognize(restored,card.id)
    assert.equal(restored.answer,'fixed')
    assert.equal(recognize(restored,peer),'fixed')
    for(const previous of [0,1,2,3]){
      const mix=newRound('mix',card.id,'alt',previous)
      assert.ok(mix.angle!==previous&&mix.angle>0&&mix.angle<=3)
      assert.equal(mix.answer,'new')
    }
  }
})

test('42 式 × 4 角度 × 3 底局：同图异棱，主备分拍都恢复双桥与顶角，末拍必有可追的移动棱',()=>{
  assert.ok(backgrounds.length>=3)
  for(const card of cards)for(const angle of [0,1,2,3]){
    const seen=new Set()
    const reference=apply(solved,card.setup)
    for(const bg of backgrounds.keys()){
      const ex=exercise(card,angle,bg)
      assert.deepEqual(ex.start,apply(solved,ex.setup))
      assert.equal(identifyCmll(ex.start).id,card.id)
      const standardStart=apply(ex.start,ex.pre)
      for(const id of corners)assert.deepEqual(find(standardStart,id),find(reference,id))
      seen.add(JSON.stringify(six.map(id=>find(ex.start,id))))
      for(const lane of lanes) {
        const {end,moves,beats,stop,frames}=ex[lane]
        assert.deepEqual(moves,[...ex.pre,...(lane==='main'?card.moves:card.alternate)])
        assert.ok(beats.length>=2&&stop>ex.pre.length&&stop<moves.length)
        assert.equal(stop,beats.at(-1).from)
        let n=ex.pre.length
        for(const b of beats){
          assert.equal(n,b.from)
          assert.ok(b.moves.length>0)
          assert.deepEqual(b.moves,moves.slice(b.from,b.to))
          n=b.to
        }
        assert.equal(n,moves.length)
        assert.ok(bothDone(end)&&corners.every(id=>complete(end,id)),card.id)
        assert.ok(!epDone(end),card.id)
        assert.equal(checkCorners(end).ok,true)
        const t=tracking(ex,lane)
        assert.ok(six.includes(t.id))
        assert.equal(t.before,frames[stop])
        assert.notEqual(slot(t.before,t.id),t.finish)
        assert.equal(slot(end,t.id),t.finish)
        const good=id=>Math.abs((find(end,id).stickers.U??find(end,id).stickers.D)[1])===1
        assert.equal(t.good,good(t.id))
        assert.equal(t.count,six.filter(id=>!good(id)).length)
        assert.equal(t.axis,Math.abs(find(end,'U').p[1])===1)
      }
    }
    assert.equal(seen.size,backgrounds.length)
  }
})

test('Pi 3 对照：乙主手顺剩 M2，备选四坏；丙中心偏轴，换持方只改显示',()=>{
  const ex=exercise(pi,1,1)
  assert.deepEqual(ex.main.end,turn(solved,'M2'))
  assert.equal(ex.main.eo.axis,true)
  assert.equal(ex.main.eo.bad.length,0)
  assert.equal(ex.alt.eo.bad.length,4)
  assert.equal(exercise(pi,1,2).main.eo.axis,false)
  for(const s of schemes){
    const c=fullCases(s).find(c=>c.id===pi.id)
    const changed=exercise(c,1,1)
    assert.ok(c.cue.includes(s.U))
    assert.deepEqual(changed.setup,ex.setup)
    assert.deepEqual(changed.alt.end,ex.alt.end)
  }
  assert.match(checkCorners(ex.start).message,/四角/)
  assert.match(checkCorners(turn(ex.main.end,'R')).message,/两桥/)
  assert.match(checkCorners(turn(ex.main.end,'U')).message,/U'/)
})

test('主备顺序与偏好分离；切换手顺或六棱背景重置游标，不串题、不覆盖个人标注',()=>{
  const h=handsFor()
  h.preferred='main'
  h.main.regrip.push(1)
  h.main.grip='左手先捏稳'
  h.alt.stuck.push(2)
  h.alt.feel='会卡住'
  h.first=other(h.first)
  const saved=handsFor(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(saved,h)
  assert.equal(saved.preferred,'main')
  assert.equal(saved.first,'alt')
  assert.deepEqual(saved.main.stuck,[])
  assert.deepEqual(saved.alt.regrip,[])
  const q=newRound('mix',pi.id,saved.first,0,true)
  Object.assign(q,{step:3,mode:'web',history:['U'],setupStep:1,guess:{good:false,count:4,axis:true}})
  assert.deepEqual(resume(q,cards),q)
  const switched=resetPractice(q,other(q.lane),2)
  assert.deepEqual(switched,{...q,background:2,lane:'main',step:0,setupStep:0,history:[],mode:'demo',guess:undefined})
  assert.equal(switched.angle,q.angle)
  assert.equal(newRound('hands',pi.id,saved.first).answer,'given')
})

test('损坏存档不能绕过末拍预测或重放非法动作',()=>{
  const q=newRound('mix',pi.id,'main')
  const path=exercise(pi,q.angle,0).main
  const bad={...q,answer:'right',mode:'web',step:1000,history:['R','bad'],guess:{axis:false,good:true,count:1}}
  const r=resume(bad,cards)
  assert.equal(r.mode,'demo')
  assert.equal(r.step,path.stop)
  assert.equal(r.guess,undefined)
  assert.deepEqual(r.history,[])
  for(const data of [null,{},'bad',{...q,id:'bad'},{...q,background:-1},{...q,angle:0},{...q,lane:'bad'}])
    assert.equal(resume(data,cards),undefined)
  assert.deepEqual(handsFor({main:{regrip:'oops',feel:3},alt:{stuck:[-1]}}),handsFor())
})
