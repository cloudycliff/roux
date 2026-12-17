import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, complete, faceOf, find, schemes, solved, turn } from '../app/cube.ts'
import { cmll, suggestCard } from '../app/cmll.ts'
import { routeOf, seq } from '../app/course.ts'
import { bothDone } from '../app/bridges.ts'
import { eoDone, eoState, lrDone } from '../app/lse.ts'
import { alignment, edgeAt } from '../app/edgeFlowModel.ts'
import { slot } from '../app/labModel.ts'
import { eoHelp, lrHelp, epHelp, four } from '../app/edgeHelp.ts'
import { beginnerCourse, fromEnd } from '../app/beginner.ts'
import { bridgesByStep, observation, optionsFor } from '../app/bridgeLookup.ts'
import { scramble } from '../app/catalog.ts'

// Read the same stickers the learner is asked about, never the scramble history.
const top=c=>['ULF','URF','URB','ULB'].map(p=>c.find(q=>q.id.length===3&&slot(c,q.id)===p))
const sticker=(q,side)=>Object.keys(q.stickers).find(f=>faceOf(q.stickers[f])===side)
function finish(c,s){
  assert.ok(bothDone(c))
  const cards=cmll(s).filter(u=>u.topic==='cards')
  const use=id=>routeOf(cards.find(card=>card.id===id))
  const signature=top(c).map(q=>faceOf(q.stickers.U)).join('')
  if(signature!=='UUUU'){
    const {adjust,id}=suggestCard(signature)
    c=apply(c,[...seq(adjust),...use(id)])
  }
  const positions=top(c)
  const pairs=['F','R','B','L'].filter((side,i)=>
    sticker(positions[i],side)===sticker(positions[(i+1)%4],side))
  if(!pairs.length)c=apply(c,use('y'))
  if(pairs.length===1){
    const pre={L:'',F:'U',B:"U'",R:'U2'}[pairs[0]]
    c=apply(c,[...seq(pre),...use('j')])
  }
  c=apply(c,alignment(c))
  const play=steps=>{c=apply(c,steps.flatMap(b=>b.moves))}
  const {bad,axis}=eoState(c)
  play(eoHelp(bad,axis))
  assert.ok(eoDone(c))
  play(lrHelp(s,slot(c,'LU'),slot(c,'RU'),sticker(top(c)[0],'F')))
  assert.ok(lrDone(c))
  if(!complete(c,'U'))c=turn(c,'M2')
  play(epHelp(s,four.map(p=>edgeAt(c,p))))
  assert.deepEqual(c,solved)
}

test('实物查解：完成双桥后不看示范，按观察结果查卡、对齐、收六棱',()=>{
  for(const s of schemes){
    const {get}=beginnerCourse(s)
    finish(apply(solved,get('orient').setup),s)
  }
})

function readTargets(c,targets){
  return targets.map(id=>observation(find(c,id))).join('/')
}
test('搭桥查解：六阶段全部合法位置与朝向，反推的局部演示和输入一致',()=>{
  const reserved=[]
  for(const [stage,targets] of Object.entries(bridgesByStep)){
    const routes=optionsFor(stage)
    const possible=targets.reduce((n,id)=>n*id.length*
      solved.filter(q=>q.id.length===id.length&&!reserved.includes(q.id)).length,1)
    assert.equal(routes.size,possible)
    for(const [input,steps] of routes){
      let c=apply(solved,fromEnd(steps.flat()))
      assert.equal(readTargets(c,targets),input)
      for(const group of steps){
        c=apply(c,group)
        assert.ok(reserved.every(id=>complete(c,id)))
      }
      assert.ok(targets.every(id=>complete(c,id)))
    }
    reserved.push(...targets)
  }
})
test('24 种持方 × 10 个陌生全打乱：按当前局部观察搭双桥、查卡、还原六面',()=>{
  let seed=0
  for(const s of schemes)for(let i=0;i<10;i++){
    let c=apply(solved,scramble(++seed))
    for(const [stage,targets] of Object.entries(bridgesByStep)){
      const steps=optionsFor(stage).get(readTargets(c,targets))
      assert.ok(steps,`seed ${seed}: ${stage}`)
      c=apply(c,steps.flat())
      assert.ok(targets.every(id=>complete(c,id)))
    }
    finish(c,s)
  }
})
