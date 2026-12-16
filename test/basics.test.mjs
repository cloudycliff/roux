import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, complete, faceOf, find, position, schemes, solved, standard, turn } from '../app/cube.ts'
import { routeOf, seq, startOf } from '../app/course.ts'
import { basics } from '../app/basics.ts'
import { bothDone, leftDone } from '../app/bridges.ts'
import { eoDone, eoState, epDone, lrDone } from '../app/lse.ts'

const units=basics(standard)
const unit=id=>units.find(u=>u.id===id)
const run=(u,text)=>apply(startOf(u),seq(text))
const grade=(u,text)=>u.assess(run(u,text),seq(text),false)
function stops(u) {
  const frames=[startOf(u)]
  for(const b of u.beats)frames.push(apply(frames.at(-1),b.moves))
  return frames
}
// Sticker directions in ID order, so an in-place twist cannot pass as solved.
function check(c,expected) {
  for(const [id,dirs] of Object.entries(expected)) {
    assert.equal([...id].map(f=>faceOf(find(c,id).stickers[f])).join(''),dirs,id)
  }
}

test('基础课：稳定入口、分组理由、有效目标和独立题面',()=>{
  assert.deepEqual(units.map(u=>u.id),['pieces','frame','notation','cross','stages','basics-practice'])
  for(const u of units) {
    assert.equal(u.topic,'basics')
    assert.ok(u.title && u.intro && u.setup.length && u.check)
    assert.ok(u.beats.length>=2 && u.beats.every(b=>b.title && b.why && b.moves.length))
    assert.ok(u.hints.length>=3 && u.hints.every(Boolean))
    assert.ok(u.targets.every(id=>id && find(solved,id)))
    assert.ok(u.related.length && u.related.every(link=>link.label && /^#[a-z-]+(\/[a-z-]+)?$/.test(link.href)))
    if(!u.blind) {
      const {prompt,options,answers,explain}=u.question
      assert.ok(prompt && explain && answers.length && answers.every(i=>options[i]))
      assert.ok(answers.length<options.length)
    }
  }
  const blind=unit('basics-practice')
  assert.equal(blind.blind,true)
  assert.deepEqual(blind.targets,[])
  assert.equal(blind.question,undefined)
  assert.equal(blind.observe,undefined)
  assert.doesNotMatch(blind.title+blind.intro,/[UDRLFBMESrz]|上右|左后/)
  for(const demo of units.filter(u=>!u.blind)) {
    for(const c of stops(demo))assert.notDeepEqual(startOf(blind),c)
  }
})

test('24 种持方：文案、动态观察和反馈随色，摆题不能交卷，所有示范可通过',()=>{
  assert.equal(schemes.length,24)
  for(const s of schemes) {
    const localized=basics(s)
    const colors=Object.fromEntries(Object.entries(standard).map(([role,color])=>[color,s[role]]))
    const recolor=text=>text?.replace(/[白黄红橙蓝绿]/g,color=>colors[color])
    assert.equal(JSON.stringify(localized),recolor(JSON.stringify(units)))
    for(const u of localized) {
      const original=unit(u.id),route=routeOf(u),start=startOf(u),end=apply(start,route)
      assert.equal(u.assess(start,[],false).ok,false,u.id)
      assert.ok(u.assess(end,route,false).ok,u.id)
      assert.ok(u.assess(end,route,true).ok,u.id)
      for(const c of stops(u)) {
        assert.equal(u.observe?.(c),recolor(original.observe?.(c)))
        assert.equal(u.assess(c,[],false).message,recolor(original.assess(c,[],false).message))
      }
    }
  }
})

test('角在原位但扭转；只还棱或挪开中心不能过，无关块可不同',()=>{
  const u=unit('pieces'),[start,middle,end]=stops(u)
  assert.deepEqual(find(start,'LDF').p,position('LDF'))
  check(start,{L:'L',LD:'DF',LDF:'DFL'})
  check(middle,{L:'L',LD:'LF',LDF:'LFU'})
  check(end,{L:'L',LD:'LD',LDF:'LDF'})
  assert.match(grade(u,"F L L' U' L").message,/棱已对/)
  assert.match(grade(u,'F L E').message,/中心不在左/)
  assert.ok(grade(u,'F L U R M').ok)
})

test("整方 z' 恢复中心，单转前面不能代替；接受先转层再换向、逐层换向",()=>{
  const u=unit('frame'),[start,held,end]=stops(u)
  check(start,{L:'U',D:'L',F:'F',UF:'RD'})
  check(held,{L:'L',D:'D',F:'F',UF:'UR'})
  check(end,{UF:'UF'})
  assert.equal(grade(u,"F' U").ok,false)
  assert.equal(grade(u,"z'").ok,false)
  assert.ok(grade(u,"R z'").ok)
  assert.ok(grade(u,"F' S' B U D").ok)
})

test("U 移动顶棱，M 移动中心，r 等价于 R M' 而不是 R",()=>{
  const u=unit('notation'),[a,b,c,d,e]=stops(u)
  check(a,{UF:'UR',U:'U',RD:'RB'})
  check(b,{UF:'UF',U:'U',RD:'RB'})
  check(c,{UF:'FD',U:'F',B:'U',LU:'FU',RD:'RB'})
  check(d,{UF:'FD',U:'F',LU:'LU',RD:'RB'})
  assert.deepEqual(e,solved)
  assert.ok(grade(u,"U M U R M'").ok)
  for(const mistake of ["U' M U r","U M' U r",'U M U R'])assert.equal(grade(u,mistake).ok,false)
  assert.match(grade(u,'U M U R').message,/中列/)
})

test('左面同色、底十字完整分别不充分，左桥可以先于底十字完成',()=>{
  const u=unit('cross'),[start,same,end]=stops(u)
  check(start,{LD:'LF',LB:'LD'})
  for(const q of same.filter(q=>q.id.includes('L')))assert.equal(faceOf(q.stickers.L),'L')
  assert.equal(grade(u,'B').ok,false)
  const cross=apply(solved,seq("L' U' L"))
  assert.ok(['LD','RD','DF','DB'].every(id=>complete(cross,id)))
  const result=u.assess(cross,[],false)
  assert.equal(result.ok,false)
  assert.match(result.message,/四枚底棱都对/)
  assert.ok(leftDone(end))
  assert.ok(['RD','DF','DB'].every(id=>!complete(end,id)))
  assert.ok(grade(u,'B L M U R2').ok)
})

test('六个组末端逐段达标，顶角相对对齐可过，顶色都朝上不一定过',()=>{
  const u=unit('stages'),frames=stops(u)
  const [start,left,both,cmll,eo,lr,end]=frames
  const goals=['左桥','右桥','顶角','六棱方向','左右顶棱','最后四棱','六面复原']
  assert.equal(frames.length,goals.length)
  frames.forEach((c,i)=>assert.ok(u.observe(c).startsWith(goals[i])))
  check(start,{F:'U',LD:'LF',RD:'RU'})
  assert.ok(leftDone(left) && !bothDone(left))
  assert.ok(bothDone(both))
  const signature=['LUF','RUF','RUB','LUB'].map(id=>{
    const piece=both.find(q=>q.p.every((v,i)=>v===position(id)[i]))
    return faceOf(piece.stickers.U)
  }).join('')
  assert.equal(signature,'LUUL')
  const adjacent=apply(solved,seq("R U R' F' R U R' U' R' F R2 U' R'"))
  assert.ok(['LUF','RUF','RUB','LUB'].every(id=>faceOf(find(adjacent,id).stickers.U)==='U'))
  assert.match(u.observe(adjacent),/^顶角/)
  assert.match(u.observe(turn(cmll,'U')),/^六棱方向/)
  assert.equal(eoState(cmll).middle.length,4)
  assert.ok(eoDone(eo) && !lrDone(eo))
  check(eo,{LU:'FD',RU:'BD',U:'U'})
  assert.ok(lrDone(lr) && !epDone(lr))
  check(lr,{U:'D',LU:'LU',RU:'RU'})
  assert.deepEqual(end,solved)
  assert.ok(grade(u,"R2 L F R U R' U' F' M U M2 U' M M").ok)
})

test('盲题允许先右后左，不要求中列归位，不能只过一座桥',()=>{
  const u=unit('basics-practice'),[start,front,left,end]=stops(u)
  check(start,{F:'U',D:'F',RD:'RU',LD:'LB',RB:'UF'})
  check(front,{RB:'RF',RD:'RU',LD:'LB'})
  assert.ok(leftDone(left) && !bothDone(left))
  assert.equal(grade(u,"F L'").ok,false)
  assert.equal(grade(u,'F R2').ok,false)
  assert.ok(bothDone(end) && !epDone(end))
  assert.ok(grade(u,"F R2 L' U").ok)
  assert.ok(grade(u,"F R2 L' M").ok)
})
