import test from 'node:test'
import assert from 'node:assert/strict'
import { act } from 'react'
import { mountLesson } from './ui-harness.mjs'
import { challenge, curriculum, scramble } from '../app/catalog.ts'
import { apply, standard, turn } from '../app/cube.ts'
import { routeOf, startOf } from '../app/course.ts'
import { inverseMove } from '../app/setup.ts'
import { classify, pathOf } from '../app/progress.ts'

function input(el,text) {
  act(()=>{
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(el,text)
    el.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
}
const saved=k=>JSON.parse(localStorage.getItem('roux.'+k))
const play='button[aria-label="播放"]'
const real='button[aria-label="拿实物跟练"]'

test('首页 → 课程目录 → 整解对比：分组停顿，中途补课、返回，5B 连续到六面完成',async t=>{
  const {$,click,tick}=await mountLesson(t,'')
  assert.ok($('.roux-home .cube'))
  assert.ok($('.home-actions a[href="#guided"]'))
  click('.site-nav a[href="#courses"]')
  assert.ok($('.course-index a[href="#guided"]'))
  click('.course-extras a[href="#solve"]')
  click('.tools button');click(play);tick(900)
  assert.equal($('.solve').dataset.time,'5')
  click('.tools button')
  for(const id of ['setup','fb','sb','cmll','eo','lr','ep']) {
    assert.equal($('.solve').dataset.stage,id)
    if(id==='cmll') {
      click('[aria-label="下一手"]');tick(60)
      click('.solve-links a[href="#cards"]')
      assert.equal(document.querySelectorAll('.formula-link[href^="#cards/"]').length,9)
      input($('#signature'),'lruu')
      assert.match($('.lookup [role=status]').textContent,/先转 U/)
      click('.lookup a')
      assert.equal($('.lesson').dataset.unit,'cards/o-t')
      click('.return-bar')
      assert.equal($('.solve').dataset.time,'1')
    }
    click(play);tick(1500)
    if(id==='eo') {
      assert.equal($('.solve').dataset.time,'6')
      click('.solve-fork button:last-child')
      click(play);tick(100)
    }
    if(['eo','lr','ep'].includes(id))assert.equal($('.solve').dataset.branch,'B')
    if(id!=='ep')click('[data-action="next"]')
  }
  assert.match($('.solve-caption').textContent,/示例已复原/)
  click('.brand')
  assert.equal($('.home-actions a[href^="#"]').getAttribute('href'),'#solve/ep')
})

test('普通终点与全程保护分别验收；EO 的两个可选答案都能独立验证',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#sb/protect')
  click('.answers button')
  click(play);tick(180)
  assert.match($('.lesson .panel p.feedback').textContent,/双桥完成/)
  click('.strict-rule input')
  assert.match($('.lesson .panel p.feedback').textContent,/第 1 手/)
  for(const [i,choice] of [[2,'U'],[3,"U'"]]) {
    go('#eo/compare')
    if($('.answers .feedback'))click('.answers .feedback button')
    assert.equal($('[data-eo]'),null)
    click(`.answers button:nth-of-type(${i})`)
    assert.match($('.answers .ok').textContent,/正确/)
    assert.equal(document.querySelectorAll('[data-eo="bad"]').length,2)
    click('.modes button:nth-child(2)')
    const pos=choice==='U'?1:2
    click('.manual .segment button:nth-child('+pos+')')
    click('.keys button')
    tick(20)
    click('.submit-unit')
    assert.match($('.lesson .panel').textContent,/四坏都进了中层/)
    click('.history button:nth-of-type(2)')
    click('.modes button:first-child')
    go('#home')
  }
})

test('独立挑战：相同种子可复现，整方转动不改变六面同色判定',()=>{
  for(let seed=1;seed<=50;seed++) {
    const u=challenge(seed,standard)
    assert.deepEqual(u.setup,scramble(seed))
    assert.equal(u.setup.length,20)
    assert.ok(!u.assess(startOf(u),[],false).ok)
    const inverse=[...u.setup].reverse().map(inverseMove)
    const restored=apply(startOf(u),inverse)
    assert.ok(u.assess(turn(restored,'z'),inverse,false).ok)
  }
  const p={seen:false,shown:false,assisted:false,hint:0}
  assert.equal(classify(p,true,false),'alone')
  assert.equal(classify(p,true,true),'helped')
  assert.equal(classify({...p,shown:true},true,false),'guided')
  assert.equal(classify({...p,seen:true},true,false),'review')
})

test('陈旧停点不造成越界，虚拟挑战按实际状态判定，只记录一次',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#fb/anchor',{'roux.unit.fb/anchor':'{"version":0,"step":900}'})
  assert.match($('.lesson [role=status]').textContent,/旧进度/)
  go('#challenge/851')
  for(const m of scramble(851).reverse().map(inverseMove)) {
    const n=m.length===1?1:m.endsWith('2')?3:2
    click(`.manual .segment button:nth-child(${n})`)
    const j=[...document.querySelectorAll('.keys button')].findIndex(b=>b.textContent===m)
    click(`.keys button:nth-child(${j+1})`);tick(20)
  }
  click('.submit-unit')
  assert.match($('.lesson .panel').textContent,/六面全部同色/)
  assert.equal($('.submit-unit'),null)
  const log=saved('submissions')
  assert.equal(log.length,1)
  assert.equal(log[0].source,'virtual')
  assert.equal(log[0].level,'review')
  assert.match($('.panel').textContent,/倒转了打乱/)
})

test('整解实物：中途离开后重新确认，能回到原整步',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#solve/setup')
  click(real);click(play);tick(320)
  const stop=$('.solve').dataset.time
  assert.equal(stop,'5')
  go('#home');click('.home-actions a[href^="#solve/"]')
  assert.ok($('.solve-confirm'))
  assert.equal($('.transport'),null)
  click('.solve-confirm .primary')
  assert.equal($('.solve').dataset.time,stop)
})

test('独立挑战：保留虚拟手顺，实物续接确认，查卡和复练不冒充独立完成',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#challenge/123')
  assert.equal($('.lesson .beats, .lesson .tools'),null)
  click('.keys button');tick(15)
  click('.related a[href="#cards"]')
  click('.return-bar')
  assert.equal($('.history span').textContent,'U')
  click(real);click('[aria-label="下一手"]');tick(80)
  go('#home');click('.home-actions a[href^="#challenge/"]')
  assert.ok($('.resume-real'))
  click('.resume-real .primary')
  assert.equal($('.physical').dataset.time,'1')
  click('[aria-label="连续摆题"]');tick(2200)
  click('[aria-label="我摆好了"]')
  click('.submit-unit')
  assert.equal(saved('submissions')[0].level,'helped')
  assert.equal(saved('submissions')[0].source,'physical')
  assert.equal(saved('submissions')[0].cards,true)
  click('.feedback button');click('.submit-unit')
  assert.equal(saved('submissions')[0].level,'review')
  click('.unit-head button')
  assert.notEqual($('.lesson').dataset.unit,'challenge/123')
  go('#home')
  localStorage.setItem('roux.orientation','白绿')
  window.confirm=()=>true
  click('.site-nav a[href="#me"]')
  click('.home-stats button')
  assert.equal(saved('submissions'),null)
  assert.equal(localStorage.getItem('roux.orientation'),'白绿')
})

test('回首页再查卡不污染旧挑战，定向补课后能继续原题，正常进下一章不算求助',async t=>{
  const {$,go,click}=await mountLesson(t,'#challenge/25')
  go('#home')
  click('.site-nav a[href="#cards"]')
  assert.equal($('.return-bar'),null)
  assert.equal(saved('cards.challenge/25'),null)
  go('#fb/left-mix')
  click('.next-unit')
  assert.equal($('.return-bar'),null)
  assert.equal(saved('help.fb/left-mix'),null)
  go('#fb/left-mix')
  click('.stage-links a[href="#fb"]')
  assert.equal(saved('help.fb/left-mix'),true)
  click('.return-bar')
  assert.equal($('.lesson').dataset.unit,'fb/left-mix')
})

test('实物分课：参考演示后回到实物自检，不覆盖摆题或写成独立完成',async t=>{
  const {$,click,tick}=await mountLesson(t,'#eo/eo-practice')
  click(real);click('[aria-label="连续摆题"]');tick(300)
  click('[aria-label="我摆好了"]')
  click('.hint-row button:last-child');tick(200)
  assert.ok($('.beats'))
  click('.lesson .panel > button.link')
  click('.submit-unit')
  assert.equal(saved('submissions')[0].source,'physical')
  assert.equal(saved('submissions')[0].level,'guided')
  click(real)
  assert.equal($('.physical').dataset.time,'3')
})

test('无求助的实物挑战单独记为自评，可从我的学习回原题',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#challenge/770')
  click(real);click('[aria-label="连续摆题"]');tick(2200)
  click('[aria-label="我摆好了"]')
  click('.submit-unit')
  const [entry]=saved('submissions')
  assert.equal(entry.level,'alone')
  assert.equal(entry.source,'physical')
  assert.equal(entry.cards,false)
  go('#home')
  click('.site-nav a[href="#me"]')
  click('.recent summary')
  assert.match($('.recent a').textContent,/独立完成.*实物自评/)
  click('.recent a')
  click('.resume-real .primary')
  assert.equal($('.lesson').dataset.unit,'challenge/770')
})

test('全部课程路由可打开，盲题无默认辅助，每个参考动画停在合法末手',async t=>{
  const {$,go,click,tick}=await mountLesson(t,'#home')
  for(const u of curriculum(standard)) {
    go('#'+pathOf(u))
    assert.equal($('.lesson').dataset.unit,pathOf(u))
    if(u.blind) {
      assert.equal($('.beats, .lesson .tools, .transport'),null)
      click('.hint-row button:last-child')
    } else {
      if(u.question)click('.answers button')
      click(play)
    }
    tick(1800)
    assert.equal(+$('.scrub input').value,routeOf(u).length,pathOf(u))
    assert.match($('.panel').textContent,new RegExp('自检'),pathOf(u))
  }
})

test('V5 路由兼容：全部新旧入口正常打开且无节点不存在提示',async t=>{
  const {$,go}=await mountLesson(t,'#home')
  const routes=[
    '#home','#courses','#me',
    '#learn/pieces','#learn/follow','#learn/solo','#solo','#guided',
    '#basics','#pair','#fb','#sb','#cmll','#eo','#lr','#ep',
    '#advanced','#advanced/blocks','#advanced/corners','#advanced/eo','#advanced/edges',
    '#drill','#challenge','#cards','#full','#solve','#examples','#lab',
  ]
  for(const href of routes) {
    go(href)
    assert.equal($('.site-notice'),null,`不应提示节点不存在：${href}`)
    assert.ok($('header .site-nav'),`应保留主导航：${href}`)
  }
})
