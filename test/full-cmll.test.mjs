import assert from 'node:assert/strict'
import test from 'node:test'
import { bothDone } from '../app/bridges.ts'
import { apply, complete, faceOf, find, schemes, solved, standard, turn } from '../app/cube.ts'
import { seq } from '../app/course.ts'
import { fullCases, identifyCmll } from '../app/fullCmll.ts'

const cases=fullCases(standard)
const signatures={O:'UUUU',H:'FFBB',Pi:'LFBL',U:'LUUL',T:'FUUB',L:'UFUL',S:'UFRB',AS:'FRUL'}
const codes=['0123','0132','0213','0231','0312','0321']
const ids=['LUF','RUF','RUB','LUB']
const slots=['-1,1,1','1,1,1','1,1,-1','-1,1,-1']
const done=c=>bothDone(c) && ids.every(id=>complete(c,id))

// Read pieces at the four fixed positions, independently of the search and lookup.
function read(c){
  const pieces=slots.map(pos=>c.find(q=>q.p.join()===pos))
  const signature=pieces.map(q=>faceOf(q.stickers.U)).join('')
  const order=pieces.map(q=>ids.indexOf(q.id))
  return {
    signature,code:order.map(n=>(n-order[0]+4)%4).join(''),key:signature+order.join(''),
    sticker:(i,f)=>Object.keys(pieces[i].stickers).find(k=>faceOf(pieces[i].stickers[k])===f),
  }
}

test('42 个唯一小类：起手签名、相对角排列、两条独立手顺与每拍借角位置',()=>{
  assert.equal(cases.length,42)
  assert.equal(new Set(cases.map(u=>u.id)).size,42)
  for(const [group,sig] of Object.entries(signatures)){
    const rows=cases.filter(u=>u.group===group)
    const expected=group==='O'?['0213','0321']:group==='H'?['0123','0132','0213','0321']:codes
    assert.deepEqual(rows.map(u=>u.code),expected)
    for(const [i,u] of rows.entries()){
      assert.equal(u.id,`${group.toLowerCase()}-${i+1}`)
      const c=apply(solved,u.setup)
      assert.ok(bothDone(c) && !done(c),u.id)
      assert.equal(u.signature,sig)
      assert.equal(read(c).signature,sig)
      assert.equal(read(c).code,u.code)
      assert.deepEqual(identifyCmll(c),{id:u.id,pre:[],post:[]})
      assert.ok(u.cue.includes(standard.U) && u.title && u.grip)
      assert.match(u.grip,/[RLFrU]/)
      assert.ok(u.moves.length<=12 && u.beats.length>=2)
      assert.notDeepEqual(u.moves,u.alternate)
      assert.deepEqual(u.beats.flatMap(b=>b.moves),u.moves)
      assert.ok(done(apply(c,u.alternate)),u.id)
      let step=c
      for(const b of u.beats){
        assert.ok(b.title && b.why && b.moves.length)
        step=apply(step,b.moves)
        const named=b.title.match(/(左|右)(前|后)下角/)
        if(!named)continue
        const q=find(step,(named[1]==='左'?'L':'R')+'D'+(named[2]==='前'?'F':'B'))
        const [x,y,z]=q.p
        assert.ok(b.why.includes((x===1?'右':'左')+(z===1?'前':'后')+(y===1?'上':'下')),u.id)
      }
      assert.ok(done(step),u.id)
    }
  }
  for(const s of schemes){
    const colors=Object.fromEntries(Object.keys(s).map(f=>[standard[f],s[f]]))
    assert.equal(JSON.stringify(fullCases(s)),JSON.stringify(cases).replace(/[白黄红橙蓝绿]/g,k=>colors[k]))
  }
})

// Use only the stickers called out in the U/T/L and fish comparisons,
// not the four complete corner identities or absolute colour names.
function recognition(group,sticker){
  const relation=(a,b)=>{
    const side='FRBL'
    assert.ok(side.includes(a) && side.includes(b))
    return ['同','邻','对','邻'][Math.abs(side.indexOf(a)-side.indexOf(b))]
  }
  const top=(i,j)=>relation(sticker(i,'U'),sticker(j,'U'))
  const right=()=>relation(sticker(1,'R'),sticker(2,'R'))
  const front=sticker(0,'F')
  if(group==='T'){
    if(top(0,3)==='邻')return '顶邻前角相'+relation(sticker(0,'L'),sticker(1,'F'))
    return `顶${top(0,3)}右${right()}`
  }
  if(group==='U'||group==='L'){
    const pair=top(group==='U'?0:1,3)
    if(pair==='邻')return '顶邻前跨'+relation(front,sticker(1,'R'))
    return `顶${pair}右${right()}`
  }
  if(group==='S'){
    if(top(2,3)==='对')return '后对前后'+relation(front,sticker(2,'B'))
    return (top(1,3)==='对'?'斜':'右')+'对前右'+relation(front,sticker(1,'R'))
  }
  if(group==='AS'){
    if(top(0,3)==='对')return '左对左右'+relation(sticker(0,'L'),sticker(2,'R'))
    return (top(1,3)==='对'?'斜':'前')+'对前右'+relation(sticker(1,'F'),sticker(2,'R'))
  }
  if(group==='O')return relation(sticker(3,'L'),sticker(0,'L'))==='同'?'左侧一对':'四侧无对'
  if(group==='H'){
    const rows=Number(top(0,1)==='同')+Number(top(2,3)==='同')
    const cols=Number(top(0,3)==='同')+Number(top(1,2)==='同')
    return '顶面'+(rows===2?'两排':cols===2?'两列':rows?'一排':'一列')
  }
  if(top(1,3)==='同')return top(0,2)==='同'?'两条斜线':'右前连左后'
  if(top(0,2)==='同')return '左前连右后'
  if(top(0,3)==='同')return top(1,2)==='同'?'两列同色':'左列同色'
  assert.equal(top(1,2),'同')
  return '右列同色'
}

test('独立生成 648 种合法角态；任意顶层角度识别，主备手顺均还原，跳过仍对齐',()=>{
  const generators=[seq('U'),seq("R U R' U R U2 R'"),seq("R U R' U' R' F R2 U' R' U' R U R' F'")]
  const states=new Map([[read(solved).key,solved]])
  for(const c of states.values())for(const g of generators){
    const next=apply(c,g),key=read(next).key
    if(!states.has(key))states.set(key,next)
  }
  assert.equal(states.size,648)
  const counts=new Map()
  for(const c of states.values()){
    const match=identifyCmll(c)
    assert.ok(match,read(c).key)
    assert.deepEqual(identifyCmll(turn(c,'M')),match)
    const {id,pre,post}=match
    counts.set(id,(counts.get(id)??0)+1)
    for(const adjust of [pre,post])assert.ok(adjust.length<=1 && adjust.every(m=>/^U['2]?$/.test(m)))
    if(id==='skip'){
      assert.deepEqual(pre,[])
      assert.ok(done(apply(c,post)))
      continue
    }
    const u=cases.find(k=>k.id===id)
    const {signature,code,sticker}=read(apply(c,pre))
    assert.equal(signature,u.signature)
    assert.equal(code,u.code)
    assert.equal(u.title.split(' · ').slice(1).join(''),recognition(u.group,sticker),id)
    for(const route of [u.moves,u.alternate])assert.ok(done(apply(c,[...pre,...route,...post])),id)
  }
  assert.equal(counts.size,43)
  assert.equal(counts.get('skip'),4)
  for(const u of cases){
    const expected=u.id==='o-2'?4:['h-1','h-4'].includes(u.id)?8:16
    assert.equal(counts.get(u.id),expected,u.id)
  }
})

test('未完成双桥、缺块、镜像贴纸与孤立扭角均不返回手顺',()=>{
  for(const m of ['R','F','L','D','B','r','z'])assert.equal(identifyCmll(turn(solved,m)),null)
  assert.equal(identifyCmll([]),null)
  const invalid=structuredClone(solved)
  const corner=find(invalid,'RUF')
  const {U,R,F}=corner.stickers
  corner.stickers={U,R:F,F:R}
  assert.equal(identifyCmll(invalid),null)
  corner.stickers={U:R,R:F,F:U}
  assert.equal(identifyCmll(invalid),null)
})
