import assert from 'node:assert/strict'
import test from 'node:test'
import {left,right} from '../app/beginner.ts'
import {apply,solved,turn,complete} from '../app/cube.ts'
import {optionsFor,bridgesByStep} from '../app/bridgeLookup.ts'
import {example} from '../app/prototype/bridgePlan.ts'
import {fresh,withHelp,reached,levelOf} from '../app/prototype/soloModel.ts'
import {readCorners} from '../app/cmll.ts'
import {eoState,eoDone,lrDone,epDone} from '../app/lse.ts'
import {places} from '../app/edgeHelp.ts'
import {epExample,epOrder,lrRead,lrExample,eoExample,cornerExample,route} from '../app/prototype/flow.ts'
import {scramble} from '../app/catalog.ts'
import {plan,locationMoves,slot} from '../app/prototype/bridgePlan.ts'
import {find,faceOf} from '../app/cube.ts'
import {seq} from '../app/course.ts'
function anchor(c){
  if(complete(c,'LD'))return c
  c=apply(c,seq(locationMoves[slot(c,'LD')]))
  if(faceOf(find(c,'LD').stickers.L)==='U')c=apply(c,seq("M' U2"))
  return apply(c,seq('U L2'))
}

export function run(c,unit){
  const beats=route(unit,c)
  for(const b of beats){
    assert.deepEqual(c,b.cube)
    if(b.cues)assert.equal(b.cues.length,b.moves.length)
    for(const m of b.moves){
      c=turn(c,m)
      if(['rd','rf','rb'].includes(unit))assert.ok(left.every(id=>complete(c,id)))
    }
    assert.deepEqual(c,b.end)
  }
  assert.equal(beats.at(-1).phase,4)
  return c
}
for(const unit of ['rd','rf','rb'])test('实物右桥逐手保护左桥 '+unit,()=>{
  const options=optionsFor(unit)
  assert.equal(options.size,{rd:18,rf:288,rb:210}[unit])
  for(const k of options.keys()){
    const c=run(example(unit,k.split('/')),unit)
    assert.ok(bridgesByStep[unit].every(id=>complete(c,id)),k)
  }
})
export function bridges(seed){
  let c=anchor(apply(solved,scramble(seed)))
  for(const unit of ['lf','lb'])c=plan(unit,c).at(-1).end
  for(const unit of ['rd','rf','rb'])c=run(c,unit)
  assert.ok([...left,...right].every(id=>complete(c,id)))
  return c
}
test('两步顶角覆盖所有朝向、换位和真实双桥衔接',()=>{
  let legal=0
  for(const a of 'ULF')for(const b of 'URF')for(const d of 'URB')for(const e of 'ULB'){
    const sig=a+b+d+e,c=cornerExample('orient',sig)
    if(!c)continue
    legal++
    assert.equal(readCorners(c).signature,sig)
    assert.equal(readCorners(run(c,'orient')).signature,'UUUU')
  }
  assert.equal(legal,27)
  for(const key of ['F','R','B','L','all','none']){
    const c=cornerExample('permute',key)
    assert.equal(readCorners(c).pairs.length,key==='all'?4:key==='none'?0:1)
    assert.equal(readCorners(run(c,'permute')).pairs.length,4)
  }
  for(let i=1;i<=80;i++){
    const c=topSolved(i)
    assert.equal(readCorners(c).pairs.length,4)
    assert.ok([...left,...right].every(id=>complete(c,id)))
  }
})
test('六棱方向：所有好坏分布、两种中心轴和非法输入',()=>{
  const positions=Object.keys(places)
  for(const axis of [true,false])for(let mask=0;mask<64;mask++){
    const bad=positions.filter((_,i)=>mask&(1<<i))
    const c=eoExample(bad,axis)
    if(bad.length%2){assert.equal(c,undefined);continue}
    assert.deepEqual(eoState(c).bad.sort(),bad.sort())
    assert.equal(eoState(c).axis,axis)
    assert.ok(eoDone(run(c,'eo')))
  }
  for(let i=1;i<=60;i++)assert.ok(eoDone(run(topSolved(i),'eo')))
})
test('左右顶棱：120 种两棱位置与顶角偏移',()=>{
  for(const a of Object.keys(places))for(const b of Object.keys(places))for(const color of 'FRBL'){
    const c=lrExample(a,b,color)
    if(a===b){assert.equal(c,undefined);continue}
    assert.deepEqual(lrRead(c),{a,b,color})
    assert.ok(lrDone(run(c,'lr')))
  }
  for(let i=1;i<=80;i++)assert.ok(lrDone(lrSolved(i)))
})
function lrSolved(i){return run(run(topSolved(i),'eo'),'lr')}
test('收尾：两种中心位置和全部四棱排列，120 次乱方跟练复原',()=>{
  const permutations=a=>a.length?a.flatMap(id=>permutations(a.filter(v=>v!==id)).map(rest=>[id,...rest])):[[]]
  for(const red of [false,true]){
    let count=0
    for(const order of permutations(['UF','UB','DF','DB'])){
      const c=epExample(order,red)
      if(!c)continue
      count++
      assert.deepEqual(epOrder(c),order)
      assert.equal(complete(c,'U'),!red)
      assert.ok(epDone(run(c,'ep')))
    }
    assert.equal(count,12)
  }
  for(let i=1;i<=120;i++)assert.ok(epDone(run(lrSolved(i),'ep')))
})
test('独立还原：检测已完成阶段，求助后不能恢复独立成绩',()=>{
  const r=fresh(true)
  assert.equal(levelOf(r),'alone')
  const helped=withHelp(withHelp(r,2),2)
  assert.deepEqual(helped.help,[2])
  assert.equal(levelOf({...helped,step:5}),'helped')
  assert.equal(levelOf({...r,external:true}),'helped')
  for(let i=1;i<=30;i++){
    const c=bridges(i)
    assert.ok(reached(c)>=2)
    const corners=run(run(c,'orient'),'permute')
    assert.ok(reached(corners)>=3)
    const eo=run(corners,'eo')
    assert.ok(reached(eo)>=4)
    const lr=run(eo,'lr')
    assert.ok(reached(lr)>=5)
    assert.equal(reached(run(lr,'ep')),6)
  }
})
function topSolved(i){return run(run(bridges(i),'orient'),'permute')}
test('任意打乱连续完成双桥',()=>{for(let i=1;i<=60;i++)bridges(i)})
