import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, complete, faceOf, find, schemes, solved, standard, turn } from '../app/cube.ts'
import { bothDone } from '../app/bridges.ts'
import { routeOf, seq, startOf } from '../app/course.ts'
import { cmll, signatureHelp, suggestCard } from '../app/cmll.ts'
import { route } from '../app/prototype/flow.ts'

const units=cmll(standard)
const unit=id=>units.find(u=>u.id===id)
const cards=units.filter(u=>u.topic==='cards')
const grade=(id,c)=>unit(id).assess(c,[],false)
const play=(id,c)=>apply(c,routeOf(unit(id)))
const signatures={'o-h':'FFBB','o-pi':'LFBL','o-u':'LUUL','o-t':'FUUB','o-l':'UFUL','o-s':'UFRB','o-as':'FRUL'}
const ids=['LUF','RUF','RUB','LUB']
const adjustments=['','U','U2',"U'"]

// Read by position, independently of lesson observations, hints and grading.
function corners(c){
  const bySlot=new Map(ids.map(id=>find(c,id)).map(q=>[q.p.join(),q]))
  return ['-1,1,1','1,1,1','1,1,-1','-1,1,-1'].map(p=>bySlot.get(p))
}
const signature=c=>corners(c).map(q=>faceOf(q.stickers.U)).join('')
const state=c=>corners(c).map(q=>q.id+faceOf(q.stickers.U)).join('/')
const aligned=c=>ids.every(id=>complete(c,id))
function pairs(c){
  const visible={F:[],R:[],B:[],L:[]}
  for(const q of corners(c)){
    for(const [role,n] of Object.entries(q.stickers)){
      if(role!=='U')visible[faceOf(n)].push(role)
    }
  }
  return Object.keys(visible).filter(side=>visible[side][0]===visible[side][1])
}

test('每题从完整双桥开始；24 种持方的路线、自检、提示与盲题',()=>{
  assert.equal(new Set(units.map(u=>u.id)).size,units.length)
  assert.deepEqual(cards.map(u=>u.id),[...Object.keys(signatures),'j','y'])
  assert.ok(units.filter(u=>u.blind).length>=2)
  for(const u of units){
    assert.match(u.id,/^[a-z][a-z-]*$/)
    assert.ok(u.check && u.hints.length && u.intro && u.beats.length)
    assert.ok(u.beats.every(b=>b.moves.length && b.why && b.title))
    assert.ok(u.targets.every(id=>ids.includes(id)))
    assert.ok(u.related.every(({href})=>/^#(cmll|eo|cards)$/.test(href) || cards.some(k=>href===`#cards/${k.id}`)))
    if(u.blind){
      assert.deepEqual(u.targets,[])
      assert.equal(u.question,undefined)
      assert.equal(u.observe,undefined)
      assert.doesNotMatch(u.title+u.intro,/[a-z]|邻换|对角|同色对/i)
      for(const other of units.filter(k=>k!==u)){
        for(const m of adjustments)assert.notEqual(state(startOf(u)),state(apply(startOf(other),seq(m))))
      }
    } else if(u.topic==='cmll'){
      const {answers,options,prompt,explain}=u.question
      assert.ok(prompt && explain && answers.length && answers.every(i=>options[i]))
    }
  }
  for(const s of schemes){
    const colors=Object.fromEntries(Object.entries(standard).map(([role,color])=>[color,s[role]]))
    const localized=cmll(s)
    assert.equal(JSON.stringify(localized),JSON.stringify(units).replace(/[白黄红橙蓝绿]/g,color=>colors[color]))
    for(const u of localized){
      const c=startOf(u),moves=routeOf(u),end=apply(c,moves)
      assert.ok(bothDone(c),u.id)
      if(!u.blind)assert.ok(u.observe(c).includes(s.U))
      assert.equal(u.assess(c,moves,false).ok,false,u.id)
      assert.ok(bothDone(end) && aligned(end),u.id)
      assert.ok(u.assess(end,moves,false).ok,u.id)
      assert.ok(u.assess(turn(end,'M'),[],true).ok,u.id)
      for(const m of ['D','L','R'])assert.equal(u.assess(turn(end,m),moves,false).ok,false,u.id)
    }
  }
})

test('签名按位置读取；预转同时改变位置和朝向；无效输入不猜卡',()=>{
  assert.match(signatureHelp,/左前上.*右前上.*右后上.*左后上/)
  for(const [id,text] of Object.entries(signatures)){
    assert.ok(unit(id).title.includes(text))
    assert.equal(signature(startOf(unit(id))),text)
    assert.deepEqual(suggestCard(` ${text.toLowerCase()} `),{id,adjust:''})
    for(const m of adjustments){
      const c=apply(startOf(unit(id)),seq(m))
      const result=suggestCard(signature(c))
      assert.equal(result.id,id)
      assert.equal(signature(apply(c,seq(result.adjust))),text)
    }
  }
  for(const text of ['','UUF','UUUU','UUUB','FFFF','UUUUU','DUUU','LFBL!'])assert.equal(suggestCard(text),null)
  assert.deepEqual(suggestCard('LRUU'),{id:'o-t',adjust:'U'})
  assert.deepEqual(pairs(startOf(unit('j'))),['L'])
  assert.deepEqual(pairs(startOf(unit('y'))),[])
  assert.deepEqual(routeOf(unit('o-l')),seq("F' r U R' U' r' F R"))
  for(const id of ['o-s','o-as']){
    const other=id==='o-s'?'o-as':'o-s'
    for(const m of adjustments)assert.notEqual(signature(play(other,apply(startOf(unit(id)),seq(m)))),'UUUU')
  }
})

test('同为 LUUL，一题直接完成，一题先邻换再对齐；零对与跳过各有停点',()=>{
  const a=startOf(unit('read')),b=startOf(unit('pairs'))
  assert.equal(signature(a),'LUUL')
  assert.equal(signature(b),'LUUL')
  assert.ok(aligned(play('o-u',a)))
  const after=play('o-u',b)
  assert.equal(signature(after),'UUUU')
  assert.deepEqual(pairs(after),['B'])
  assert.ok(grade('o-u',after).ok)
  assert.match(grade('pairs',after).message,/J-perm/)
  const left=turn(after,"U'")
  assert.deepEqual(pairs(left),['L'])
  const swapped=play('j',left)
  assert.equal(pairs(swapped).length,4)
  assert.ok(grade('j',swapped).ok)
  assert.match(grade('pairs',swapped).message,/对齐/)
  assert.ok(grade('pairs',apply(swapped,seq('U U U'))).ok)
  const zero=startOf(unit('diagonal-swap'))
  assert.match(grade('diagonal-swap',zero).message,/对角换/)
  const mid=apply(zero,unit('y').beats[0].moves)
  assert.ok(bothDone(mid))
  assert.equal(signature(mid),'FUUB')
  assert.deepEqual(routeOf(unit('y')).slice(unit('y').beats[0].moves.length),routeOf(unit('o-t')))
  const offset=play('y',zero)
  assert.ok(grade('y',offset).ok && !aligned(offset))
  assert.ok(aligned(turn(offset,'U2')))
  const skip=startOf(unit('align'))
  assert.equal(pairs(skip).length,4)
  assert.ok(grade('align',apply(skip,seq("U' U2"))).ok)
  assert.match(grade('align',turn(solved,'D')).message,/双桥/)
})

// Generate reachable states with legal moves, not 648 synthetic sticker assignments.
// The generators (U, Sune, T-perm) are independent of the cards under test.
function allStates(){
  const generators=[seq('U'),seq("R U R' U R U2 R'"),seq("R U R' U' R' F R2 U' R' U' R U R' F'")]
  const states=new Map([[state(solved),solved]])
  for(const c of states.values()){
    for(const moves of generators){
      const next=apply(c,moves),key=state(next)
      if(!states.has(key))states.set(key,next)
    }
  }
  return states
}

test('入门两公式覆盖 648 种顶角状态，每轮只摆顶层，最多三遍小鱼、两遍邻换',()=>{
  const states=allStates()
  assert.equal(states.size,648)
  const maxima=[]
  for(let c of states.values()){
    for(const [stage,id,max] of [['orient','o-s',3],['permute','j',2]]){
      const beats=route(stage,c)
      let rounds=0
      for(const b of beats){
        if(!b.moves.length)continue
        if(b.moves.length===1)assert.ok(adjustments.includes(b.moves[0]))
        else{
          rounds++
          assert.deepEqual(b.moves,routeOf(unit(id)))
          if(stage==='orient'){
            const sig=signature(c)
            assert.equal(sig[0],'LUF'[sig.split('U').length-1])
          }
        }
        c=apply(c,b.moves)
        assert.ok(bothDone(c))
        if(stage==='permute')assert.equal(signature(c),'UUUU')
      }
      assert.ok(rounds<=max)
      if(rounds===max)maxima.push(stage)
      assert.equal(signature(c),'UUUU')
    }
    assert.ok(adjustments.some(turns=>aligned(apply(c,seq(turns)))))
  }
  assert.equal(new Set(maxima).size,2)
})

test('648 种合法角态：预转 → 七选一或跳过 → J / Y / 跳过 → 最终对齐',()=>{
  const states=allStates()
  assert.equal(states.size,648)
  const orientations=new Map(),used=new Set(),pre=new Set(),final=new Set(),pairTurns=new Set()
  const counts={skip:0,j:0,y:0}
  for(let c of states.values()){
    assert.ok(bothDone(c))
    const text=signature(c)
    orientations.set(text,(orientations.get(text)??0)+1)
    const result=suggestCard(text)
    if(text==='UUUU')assert.equal(result,null)
    else {
      assert.ok(result,text)
      const {id,adjust}=result
      pre.add(adjust)
      used.add(id)
      c=apply(c,seq(adjust))
      assert.equal(signature(c),signatures[id])
      c=play(id,c)
      assert.ok(grade(id,c).ok)
    }
    assert.equal(signature(c),'UUUU')
    assert.ok(bothDone(c))
    const sides=pairs(c)
    if(sides.length===4)counts.skip++
    else {
      assert.ok(sides.length===1 || sides.length===0)
      const id=sides.length?'j':'y'
      counts[id]++
      if(id==='j'){
        const m={L:'',F:'U',R:'U2',B:"U'"}[sides[0]]
        pairTurns.add(m)
        c=apply(c,seq(m))
        assert.deepEqual(pairs(c),['L'])
      }
      c=play(id,c)
      assert.ok(grade(id,c).ok)
    }
    assert.ok(bothDone(c))
    assert.equal(signature(c),'UUUU')
    assert.equal(pairs(c).length,4)
    assert.equal(grade('read',c).ok,aligned(c))
    const m=adjustments.find(a=>aligned(apply(c,seq(a))))
    assert.notEqual(m,undefined)
    final.add(m)
    c=apply(c,seq(m))
    assert.ok(bothDone(c) && aligned(c) && grade('read',c).ok)
  }
  assert.equal(orientations.size,27)
  assert.deepEqual(new Set(orientations.values()),new Set([24]))
  assert.deepEqual(used,new Set(Object.keys(signatures)))
  for(const turns of [pre,pairTurns,final])assert.deepEqual(turns,new Set(adjustments))
  assert.deepEqual(counts,{skip:108,j:432,y:108})
})
