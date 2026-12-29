import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,standard,turn} from '../app/cube.ts'
import {bothDone} from '../app/bridges.ts'
import {readCorners,cmll} from '../app/cmll.ts'
import {routeOf} from '../app/course.ts'
import {route} from '../app/prototype/flow.ts'
import {families,positionsFor,exampleFor,shapeOf,studyPath} from '../app/cornerStudy.ts'
import {mountLesson} from './ui-harness.mjs'

test('顶角图解的同视角对照和两种解法都来自实际动作',()=>{
  const cards=cmll(standard).filter(u=>u.topic==='cards')
  for(const {count,examples} of families)for(const name of examples){
    const start=exampleFor(name)
    let rotated=start
    for(let i=0;i<4;i++){
      assert.equal(shapeOf(rotated),name)
      assert.equal(readCorners(rotated).signature.split('U').length-1,count)
      rotated=turn(rotated,'U')
    }
    for(const reuse of [false,true]){
      const steps=studyPath(name,reuse)
      let c=start
      assert.equal(steps.length===0,name==='done')
      for(const {moves,end} of steps){
        c=apply(c,moves)
        assert.deepEqual(c,end)
        assert.ok(bothDone(c))
        if(moves.length>1){
          const id=reuse?(count===4?'j':'o-s'):(count===4?'':'o-')+name.toLowerCase()
          assert.deepEqual(moves,routeOf(cards.find(u=>u.id===id)))
        }
      }
      assert.equal(readCorners(c).signature,'UUUU')
      if(count===4)assert.equal(readCorners(c).pairs.length,4)
    }
  }
  const sig=n=>readCorners(exampleFor(n)).signature
  assert.deepEqual(['U','T','S','AS'].map(sig),['LUUL','FUUB','UFRB','URBL'])
})

test('按图选择覆盖所有未定向的 26 种朝向和 6 种成对情况，选完能接着做',()=>{
  const keys=new Set()
  for(const {count,examples} of families)for(const name of examples){
    for(const {key,cube} of positionsFor(name)){
      assert.ok(!keys.has(key))
      keys.add(key)
      const {signature,pairs}=readCorners(cube)
      assert.equal(key,count===4?pairs.join('')||'none':signature)
      const last=route(count===4?'permute':'orient',cube).at(-1)
      assert.ok(bothDone(last.end))
      assert.equal(readCorners(last.end).signature,'UUUU')
      if(count===4)assert.equal(readCorners(last.end).pairs.length,4)
    }
  }
  assert.equal(keys.size,32)
  for(const k of ['L','F','R','B','none','FRBL'])assert.ok(keys.has(k))
})

test('识别题前先展示通用例图，能换组、转顶层、比较手法并回到原题',async t=>{
  const {$,click}=await mountLesson(t,'#drill/cmll-22')
  assert.ok($('.cg-body'))
  assert.ok($('.corner-guide').compareDocumentPosition($('.answers'))&4)
  assert.equal($('.cg-recipe'),null)
  const first=$('.cg-figures svg').getAttribute('aria-label')
  click('.cg-compare button')
  assert.notEqual($('.cg-figures svg').getAttribute('aria-label'),first)
  click('.cg-compare button')
  assert.equal($('.cg-figures svg').getAttribute('aria-label'),first)
  assert.equal($('.manual'),null)
  for(const [i,name] of [[2,'S'],[4,'J']]){
    click('.cg-tabs button:nth-child('+i+')')
    assert.ok($('.cg-action').textContent.includes(name))
    click('.cg-action')
    assert.ok(!$('.cg-recipe .cg-tabs'))
    assert.equal(document.querySelectorAll('.cg-recipe li').length,1)
    assert.equal($('.cg-recipe-line b').textContent,name==='J'?'J-perm':name)
  }
  click('.cg-figures button:nth-child(2)')
  click('.cg-action')
  assert.match($('.cg-recipe-line').textContent,/Y-perm/)
  click('.cg-recipe .cg-tabs button:last-child')
  assert.equal(document.querySelectorAll('.cg-recipe li').length,3)
  assert.match($('.cg-recipe li:nth-child(2)').textContent,/已经在左面/)
  click('.cg-end')
  assert.equal($('.cg-body'),null)
  assert.equal(document.querySelectorAll('.answers button').length,8)
  assert.equal($('.manual'),null)
  assert.equal(JSON.parse(localStorage.getItem('roux.unit.drill/cmll-22')).assisted,true)
})
