import test from 'node:test'
import assert from 'node:assert/strict'
import { act } from 'react'
import { mountLesson } from './ui-harness.mjs'
import { solveLandmarks, solveRoute, solveVersion } from '../app/solve.ts'
import { schemeFor, standard } from '../app/cube.ts'

const take='[data-action="trial"]'
const back='.solve-trial .stage-top .link'
const prepare='[data-action="prepare"]'
const play='button[aria-label="播放"]'
const saved=id=>JSON.parse(localStorage.getItem('roux.solve.'+id))

function seek(time) {
  const input=document.querySelector('.scrub input')
  act(()=>{
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,String(time))
    input.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
}
function turn(click,move) {
  const suffix=move.length===1?1:move.endsWith('2')?3:2
  click(`.manual .segment button:nth-child(${suffix})`)
  const index=[...document.querySelectorAll('.keys button')].findIndex(el=>el.textContent===move)
  click(`.keys button:nth-child(${index+1})`)
}

test('整解接管：取最近整步，按局面接受另一条 EO，查卡、改色、回演示和换线不串手顺',async t=>{
  const {$,click,tick}=await mountLesson(t,'#solve/eo')
  seek(5.72)
  click(take)
  assert.equal($('.solve-trial').dataset.origin,'6')
  assert.equal($('.solve').dataset.time,'6')
  assert.equal($('.transport'),null)
  click('.submit-unit')
  assert.match($('.feedback').textContent,/四坏/)
  turn(click,"M'")
  assert.ok($('.submit-unit').disabled)
  assert.equal($('.solve-trial .feedback'),null)
  tick(20)
  click('.submit-unit')
  assert.match($('.feedback.ok').textContent,/方向全好/)
  click('.solve-links a[href="#cards"]')
  click('.return-bar')
  assert.equal($('.history span').textContent,"M'")
  click('.config');click('.presets button:last-child');click('dialog .primary')
  click('.submit-unit')
  assert.ok($('.feedback.ok'))
  click(back)
  assert.equal($('.solve').dataset.time,'6')
  assert.equal($('.solve').dataset.branch,'A')
  click('.solve-fork button:last-child')
  click(take)
  assert.equal($('.history span').textContent,'还没有转动')
  turn(click,'M');tick(20)
  click(back)
  click('.solve-fork button:first-child')
  seek(1.12)
  click('[data-action="resume-trial"]')
  assert.equal($('.history span').textContent,"M'")
  assert.equal($('.solve-trial').dataset.origin,'6')
  click(back)
  assert.equal($('.solve').dataset.time,'1')
  click(take)
  turn(click,'U');tick(20)
  click(back)
  seek(6)
  click(take)
  assert.equal($('.history span').textContent,"M'")
  click('.history [title="撤销"]');tick(20)
  click('.submit-unit')
  assert.match($('.feedback').textContent,/四坏/)
  assert.equal(localStorage.getItem('roux.submissions'),null)
})

test('整解接管：七段可核对、重试回到接管点，半手离开不记入个人手顺',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#solve/setup')
  for(const stage of solveRoute(standard,'A').stages) {
    go('#solve/'+stage.id)
    const origin=stage.moves.length-1
    seek(origin)
    click(take)
    click('.submit-unit')
    assert.ok($('.feedback:not(.ok)'),stage.id)
    turn(click,stage.moves.at(-1));tick(20)
    click('.submit-unit')
    assert.ok($('.feedback.ok'),stage.id)
    const reset=[...document.querySelectorAll('.history button')].find(el=>el.textContent.includes('重试'))
    act(()=>reset.click())
    click('.submit-unit')
    assert.ok($('.feedback:not(.ok)'),stage.id)
    turn(click,'R');tick(2)
    click(back)
    assert.equal(saved(stage.id).step,origin)
    click(take)
    assert.equal($('.history span').textContent,'还没有转动')
    click(back)
  }
})

test('整解实物：从正确打乱拿法执行 5B 全程前缀，刷新核对，返回不多走一步',async t=>{
  const scheme=schemeFor('白','绿')
  const route=solveRoute(scheme,'B')
  const stage=route.stages.find(s=>s.id==='lr')
  const target=stage.begin+3
  const {$,click,tick,go}=await mountLesson(t,'#solve/eo',{'roux.orientation':'白绿'})
  click('.solve-fork button:last-child')
  click('.solve-nav [data-stage="lr"]')
  seek(2.8)
  click(prepare)
  assert.equal($('.solve-setup').dataset.target,String(target))
  assert.equal($('.solve-setup').dataset.time,'0')
  assert.equal($('.solve-hold').textContent,`打乱拿法${scheme.L}顶${scheme.B}前${scheme.U}左`)
  assert.deepEqual([...document.querySelectorAll('.solve-groups code b')].map(el=>el.textContent),route.moves.slice(0,target))
  assert.equal($('.solve-caption strong').textContent,'U2')
  assert.ok($('.solve-confirm .primary').disabled)
  click('[aria-label="下一手"]');tick(70)
  assert.equal(saved('lr').setupStep,1)
  go('#home');go('#solve/lr')
  assert.equal($('.solve-setup').dataset.time,'1')
  assert.equal($('.transport'),null)
  click('.solve-confirm .primary')
  click(play);tick(6000)
  assert.equal($('.solve-setup').dataset.time,String(target))
  assert.equal($('.solve-confirm p').textContent,solveLandmarks(stage.frames[3],scheme))
  click('.solve-confirm .primary');tick(150)
  assert.equal($('.solve').dataset.time,'3')
  assert.equal($('.solve').dataset.branch,'B')
  assert.equal(saved('lr').setupStep,undefined)
  assert.equal($('.solve-caption strong').textContent,stage.moves[3])
  assert.equal(localStorage.getItem('roux.submissions'),null)
  click(prepare)
  click('.solve-setup .stage-top .link')
  assert.ok($('.solve-confirm'))
  assert.equal($('.transport'),null)
})

test('整解接管：丢弃损坏或越界的接管与摆题记录，保留合法演示停点',async t=>{
  const progress={version:solveVersion,step:1,physical:false,branch:'B',grouped:false}
  const {$,click,go}=await mountLesson(t,'#solve/ep',{
    'roux.solve.ep':JSON.stringify({...progress,trial:1}),
    'roux.solve.trials.ep.B':JSON.stringify({version:solveVersion,last:20,histories:{1:['bad'],20:['R']}}),
    'roux.solve.lr':JSON.stringify({...progress,physical:true,setupStep:1200}),
  })
  assert.equal($('.solve').dataset.time,'1')
  assert.equal($('.solve-trial'),null)
  click(take)
  assert.equal($('.history span').textContent,'还没有转动')
  go('#solve/lr')
  assert.equal($('.solve-setup'),null)
  assert.ok($('.solve-confirm'))
  assert.equal($('.solve').dataset.time,'1')
})
