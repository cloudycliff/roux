import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, complete, find, schemes, solved, standard, timeline, turn } from '../app/cube.ts'
import { bothDone } from '../app/bridges.ts'
import { eoDone, eoState, epDone, lrDone } from '../app/lse.ts'
import { seq } from '../app/course.ts'
import { slot } from '../app/labModel.ts'
import { setupChecks } from '../app/setup.ts'
import {
  alignment, attached, checkFlow, edgeAt, edgeCases, finish, nameOf, offset, questions,
} from '../app/edgeFlowModel.ts'

const lifts=edgeCases.filter(q=>q.part==='lift')
const combined=edgeCases.filter(q=>q.part!=='lift')
const start=q=>apply(solved,q.setup)
const bad=c=>eoState(c).bad.sort().join()
const targets=c=>['LU','RU'].map(id=>slot(c,id)).join()
const corners=['LUF','LUB','RUF','RUB']
const poses=['','U','U2',"U'"].map(text=>apply(solved,seq(text)))

function protectedFrame(c) {
  assert.ok(bothDone(c))
  const i=poses.findIndex(p=>corners.every(id=>JSON.stringify(find(c,id))===JSON.stringify(find(p,id))))
  assert.notEqual(i,-1,'顶角必须只差一个整体 U 偏移')
  assert.equal(offset(c),['','U','U2',"U'"][i])
  assert.ok(complete(apply(c,alignment(c)),'LUF'))
}

test('所有实物设置和 64 条路线逐手保护双桥和四角关系；EP 前必须严格对齐',()=>{
  assert.equal(new Set(edgeCases.map(q=>q.id)).size,56)
  assert.equal(new Set(edgeCases.map(q=>JSON.stringify(start(q)))).size,56)
  assert.equal(edgeCases.flatMap(q=>q.routes).length,64)
  for(const q of edgeCases){
    assert.ok(q.hint&&q.why&&q.setup.length)
    const setup=timeline(solved,q.setup)
    setup.forEach(protectedFrame)
    const c=setup.at(-1)
    assert.ok(!lrDone(c))
    for(const r of q.routes){
      const f=timeline(c,r.moves)
      assert.ok(r.moves.every(m=>/^[UM]['2]?$/.test(m)))
      f.forEach(protectedFrame)
      assert.ok(r.stops.every((stop,i)=>stop.to>(r.stops[i-1]?.to??0)))
      assert.equal(r.stops.at(-1).to,r.moves.length)
      assert.ok(eoDone(f[r.eo]))
      assert.ok(!f.slice(0,r.eo).some(eoDone),'首次完成 EO 时核对目标')
      assert.ok(lrDone(f[r.lr]))
      assert.equal(r.center-r.lr,complete(f[r.lr],'U')?0:1)
      assert.ok(lrDone(f[r.center])&&complete(f[r.center],'U'))
      assert.equal(epDone(f[r.center]),r.center===r.moves.length)
      assert.deepEqual(f.at(-1),solved)
      assert.ok(!f.slice(0,-1).some(epDone))
      if(r.kind==='joint'){
        assert.ok(attached(f[r.eo]))
        assert.deepEqual(r.moves.slice(r.eo,r.lr),alignment(f[r.eo]))
        if(r.lr!==r.eo)assert.throws(()=>finish(f[r.eo]),/对齐/)
      }
      if(r.kind==='split'){
        assert.ok(!attached(f[r.eo]),'常规 EO 完成后还需要独立的 LR')
        assert.ok(['LU','RU'].every(id=>slot(f[r.lr-2],id).startsWith('D')))
        assert.equal(r.moves[r.lr-2],'M2')
      }
    }
  }
})

test('提棱前 48 个不同题面：两种接应 × 两个中心方向 × 十二种 EP，易混题只差中心',()=>{
  assert.equal(lifts.length,48)
  const signatures=new Set()
  for(const q of lifts){
    const c=start(q),r=q.routes[0],after=turn(c,'M2')
    assert.ok(eoDone(c))
    assert.match(checkFlow(c,standard),/角已配好/)
    assert.match(checkFlow(turn(c,'U2'),standard),/先别提/)
    assert.equal(slot(after,edgeAt(c,'DF')),'UB')
    assert.equal(slot(after,edgeAt(c,'DB')),'UF')
    assert.equal(edgeAt(after,'DF'),edgeAt(c,'UB'))
    assert.equal(edgeAt(after,'DB'),edgeAt(c,'UF'))
    assert.ok(attached(after))
    assert.equal(r.lr,2)
    signatures.add([offset(c),eoState(c).top,r.code].join())
  }
  assert.equal(signatures.size,48)
  const [a,b,d]=lifts.map(q=>apply(start(q),q.routes[0].moves.slice(0,2)))
  assert.deepEqual(a,solved)
  assert.deepEqual(b.filter(q=>q.id.length!==1),solved.filter(q=>q.id.length!==1))
  assert.ok(lrDone(b)&&!epDone(b)&&!complete(b,'U'))
  assert.ok(!epDone(turn(b,'M2')))
  assert.match(checkFlow(b,standard),/调完仍要排四棱/)
  assert.ok(epDone(turn(d,'M2')))
  assert.match(checkFlow(d,standard),/恰好能复原/)
})

test('EOLR 在 EO 当拍接上两色带，覆盖不同坏棱、目标、中心、对齐方向及整段反例',()=>{
  assert.equal(combined.length,8)
  const states=combined.map(start)
  assert.deepEqual(new Set(states.map(c=>eoState(c).bad.length)),new Set([2,4,6]))
  assert.deepEqual(new Set(states.map(c=>eoState(c).top)),new Set(['U','D','F','B']))
  assert.ok(new Set(states.map(targets)).size>=6)
  assert.ok(new Set(states.map(bad)).size>=5)
  assert.equal(bad(states[0]),bad(states[1]))
  assert.equal(eoState(states[0]).top,eoState(states[1]).top)
  assert.equal(offset(states[0]),offset(states[1]))
  assert.notEqual(targets(states[0]),targets(states[1]))
  const first=combined[0].routes[1]
  const wrong=apply(states[1],first.moves.slice(0,first.eo))
  assert.ok(eoDone(wrong)&&!attached(wrong),'只照抄坏棱图案不够')
  assert.match(checkFlow(wrong,standard),/借空底位/)
  const offsets=new Set()
  for(const q of combined){
    const [split,joint]=q.routes
    assert.ok(joint.lr<split.lr)
    const atEO=apply(start(q),joint.moves.slice(0,joint.eo))
    offsets.add(offset(atEO))
    assert.ok(['UF,UB','UB,UF','UL,UR'].includes(targets(atEO)))
    assert.ok(['U','D'].includes(eoState(atEO).top))
  }
  assert.deepEqual(offsets,new Set(['','U',"U'"]))
  assert.ok(combined.some(({routes:[a,b]})=>b.moves.length>a.moves.length))
  assert.ok(combined.some(({routes:[a,b]})=>b.moves.length<a.moves.length))
  const [a,b]=combined.find(q=>q.id==='mix-bottom').routes
  assert.deepEqual([a.lr,b.lr,a.moves.length,b.moves.length],[10,8,10,13])
})

test('24 种持方按贴纸核对每个预测选项和实物摆题；选择依据与配色无关',()=>{
  for(const q of edgeCases){
    const c=start(q),r=q.routes.at(-1),lr=apply(c,r.moves.slice(0,r.lr))
    const indices=questions(q,standard).map(a=>a.correct)
    for(const s of schemes){
      assert.equal(setupChecks(q,s).length,2)
      const quiz=questions(q,s)
      assert.deepEqual(quiz.map(a=>a.correct),indices)
      for(const a of quiz){
        assert.equal(new Set(a.options).size,a.options.length)
        assert.ok(a.options[a.correct])
      }
      const ans=quiz.map(a=>a.options[a.correct])
      const center=ans[q.part==='lift'?1:2]
      assert.ok(center.endsWith(s[eoState(lr).top]+'在顶'))
      if(q.part==='lift'){
        assert.equal(ans[0],['DF','DB'].map(p=>nameOf(edgeAt(lr,p),s)).join(' / '))
        assert.equal(ans[2].startsWith('跳过'),epDone(complete(lr,'U')?lr:turn(lr,'M2')))
      } else {
        for(const plan of quiz[0].options){
          const end=apply(c,seq(plan))
          assert.ok(eoDone(end))
          assert.equal(attached(end),plan===ans[0])
          if(plan===ans[0])assert.ok(lrDone(apply(end,seq(ans[1]==='不转'?'':ans[1]))))
        }
      }
    }
  }
})
