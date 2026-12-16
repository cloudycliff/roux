import assert from 'node:assert/strict'
import test from 'node:test'
import { act } from 'react'
import { mountLesson } from './ui-harness.mjs'
import { fullCases } from '../app/fullCmll.ts'
import { standard } from '../app/cube.ts'
import { exercise, newRound, tracking } from '../app/cornerFlowModel.ts'

const route='#advanced/corners',key='roux.advanced.corners.1'
const round=()=>JSON.parse(localStorage.getItem(key))
const notes=id=>JSON.parse(localStorage.getItem(key+'.hands'))[id]
const pi=fullCases(standard).find(c=>c.id==='pi-3')
function select(selector,value) {
  const el=document.querySelector(selector)
  act(()=>{el.value=value;el.dispatchEvent(new window.Event('change',{bubbles:true}))})
}

test('顶角：先辨图、重选不改首答，主备逐拍标注与偏好可续学',async t=>{
  const q=newRound('read',pi.id,'main')
  const {$,click,go}=await mountLesson(t,route,{[key]:JSON.stringify(q)})
  assert.ok($('.corner-flow > a[href="#advanced"]'))
  assert.equal($('.corner-flow code,.cf-view,.fc-compare'),null)
  click('.corner-flow .answers [value="pi-4"]')
  assert.equal(round().answer,'retry')
  click('.corner-flow .answers [value="pi-3"]')
  assert.equal(round().answer,'fixed')
  assert.equal(notes(pi.id).mistake,true)
  assert.ok($('.fc-compare'))
  click('.cf-card .primary')
  assert.equal(round().phase,'hands')
  click('[aria-label="第 1 拍重抓"]')
  click('[aria-label="第 2 拍卡手"]')
  click('.cf-card .cf-choices button:first-child')
  select('.cf-notes select','alt')
  click('[aria-label="切换手顺"] button:last-child')
  assert.equal($('[aria-label="第 1 拍重抓"]').getAttribute('aria-pressed'),'false')
  click('.cf-next .secondary')
  assert.equal(notes(pi.id).first,'alt')
  go('#full');go(route)
  assert.equal(round().lane,'alt')
  assert.equal($('.cf-notes select').value,'alt')
  click('[aria-label="切换手顺"] button:first-child')
  assert.equal($('[aria-label="第 1 拍重抓"]').getAttribute('aria-pressed'),'true')
  assert.equal($('[aria-label="第 2 拍卡手"]').getAttribute('aria-pressed'),'true')
  assert.equal(notes(pi.id).main.feel,'顺手')
  assert.equal(localStorage.getItem('roux.study.1'),null)
})

test('顶角：只读收藏与错题，网页核对和实物摆题的进度分开',async t=>{
  const wrong=JSON.stringify([{key:'full/quiz-pi-3',path:'full/quiz-pi-3',skill:'full',mistake:true,
    stage:0,due:0,at:0,last:'wrong'}])
  const q={...newRound('hands',pi.id,'main'),mode:'web',history:pi.moves}
  const {$,click,tick,go}=await mountLesson(t,route,{
    [key]:JSON.stringify(q),'roux.favorites':'["u-3"]','roux.study.1':wrong,
  })
  click('.cf-view .secondary')
  assert.match($('.cf-view .feedback.ok').textContent,/双桥完整/)
  const source='select[aria-label="从收藏或错题选式"]'
  select(source,'u-3')
  assert.equal(round().id,'u-3')
  select(source,'pi-3')
  assert.equal(round().id,pi.id)
  assert.deepEqual(round().history,[])
  click('.cf-view .view-row .link')
  click('.physical [aria-label="下一手"]');tick(70)
  assert.equal(round().setupStep,1)
  go('#full');go(route)
  assert.equal($('.physical').getAttribute('data-time'),'1')
  click('.physical [aria-label="返回课程"]')
  assert.equal(round().step,0)
  assert.equal(localStorage.getItem('roux.study.1'),wrong)
  assert.equal(localStorage.getItem('roux.favorites'),'["u-3"]')
})

test('顶角综合：末拍前锁住终点，换持方保留预测，切底局后重新提问',async t=>{
  const q={...newRound('mix',pi.id,'main'),angle:1,background:1}
  const ex=exercise(pi,q.angle,q.background),target=tracking(ex,'main')
  const {$,click,tick}=await mountLesson(t,route,{[key]:JSON.stringify(q)})
  assert.equal($('.corner-flow code'),null)
  click('.corner-flow .answers [value="pi-3"]')
  assert.equal(Number($('.cf-view .scrub input').max),ex.main.stop)
  click('.cf-view [aria-label="播放"]');tick(800)
  assert.ok($('.cf-predict'))
  assert.equal($('.cf-result,[data-eo],.cf-example'),null)
  assert.equal($('.cf-predict .primary').disabled,true)
  click(`.cf-predict .cf-choices:nth-of-type(1) button:nth-child(${target.good?1:2})`)
  click('.cf-predict .cf-choices:nth-of-type(2) button:first-child')
  click('.cf-predict .cf-choices:nth-of-type(3) button:first-child')
  click('.cf-predict .primary')
  assert.match($('.cf-result').textContent,/三项都对/)
  assert.equal(Number($('.cf-view .scrub input').max),ex.main.moves.length)
  click('.config');click('.presets button:last-child');click('dialog .primary')
  assert.match($('.cf-example').textContent,/顶中心是白/)
  click('.cf-result + .secondary');tick(300)
  assert.equal(round().step,ex.main.moves.length)
  click('[aria-label="只换六棱背景"] button:last-child')
  assert.equal(round().background,2)
  assert.equal(round().angle,q.angle)
  assert.equal(round().step,0)
  assert.equal($('.cf-result,.cf-example'),null)
})
