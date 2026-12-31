import test from 'node:test'
import assert from 'node:assert/strict'
import { mountLesson } from './ui-harness.mjs'
import { pathway, lessonUrl, lessonNames } from '../app/learning.ts'

const saved=k=>JSON.parse(localStorage.getItem('roux.'+k))

test('首页三条路径，零基础一路到独立练习，进度不被目录覆盖',async t=>{
  const {$,click}=await mountLesson(t,'')
  assert.deepEqual(Array.from(document.querySelectorAll('.site-nav a'),a=>a.textContent),['学习课程','实战练习','公式与工具','我的学习'])
  assert.deepEqual(Array.from(document.querySelectorAll('.home-help a'),a=>a.hash),['#learn/pieces','#learn/map','#advanced'])
  click('.home-actions a')
  click('.pick-piece button:nth-child(2)')
  assert.match($('.pick-piece p').textContent,/棱块/)
  click('.self-check button')
  for(const id of pathway){
    assert.equal($('.beginner').dataset.lesson,id)
    assert.equal($('h1').textContent,lessonNames[id])
    assert.equal($('.site-nav a[aria-current]').hash,'#courses')
    assert.ok($('.stage-links [aria-current]'))
    if(id!=='solo')click('.next-unit')
  }
  click('.site-nav a[href="#courses"]')
  click('.site-nav a[href="#me"]')
  assert.match($('.home-map h2').textContent,/1 \/ 18/)
  assert.equal(saved('resume').href,'#learn/solo')
  assert.equal(saved('submissions'),null)
})

test('原理目录始终保留：选角棱配对、内层切章、返回左桥',async t=>{
  const {$,click}=await mountLesson(t,'#eo/compare')
  const selector='.stage-links a'
  const items=()=>Array.from(document.querySelectorAll(selector),a=>a.hash)
  const original=items()
  click('.course-rail>button')
  click('.stage-links a[href="#pair"]')
  assert.deepEqual(items(),original)
  assert.equal($('.stage-links [aria-current]').hash,'#pair')
  assert.equal($('.level-tabs [aria-current]').textContent,'原理精通')
  assert.deepEqual(original.slice(0,7),['#pair','#fb','#sb','#cmll','#eo','#lr','#ep'])
  click('.chapters button:nth-child(2)')
  assert.deepEqual(items(),original)
  click('.stage-links a[href="#fb"]')
  assert.equal($('.stage-links [aria-current]').hash,'#fb')
})

test('看四个目标、逐段完整跟练、实物摆题和选修返回不丢整步',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#learn/map',{'roux.orientation':'白绿'})
  assert.match($('.stage-top').textContent,/白底 · 绿左/)
  const step=()=>+$('.first-player').dataset.step
  for(const [i,end] of [8,15,35,47].entries()){
    click(`.beat-list button:nth-child(${i+1})`)
    assert.equal(step(),end)
  }
  go('#learn/follow')
  click('.first-player .primary');tick(180)
  assert.equal(step(),1)
  click('.first-player .primary');tick(180)
  assert.equal(step(),2)
  go('#learn/insert')
  click('.first-notes .secondary')
  click('.physical [aria-label="下一手"]');tick(100)
  go('#me')
  click('.home-actions a')
  click('.beginner .panel .primary')
  assert.equal($('.physical').dataset.time,'1')
  click('.physical [aria-label="返回课程"]')
  click('.first-player [aria-label="下一手"]');tick(100)
  click('.first-notes a[href="#pair/alpha"]')
  assert.equal($('.return-bar').hash,'#learn/insert')
  click('.return-bar')
  click('.beginner .panel .primary')
  assert.equal(step(),1)
  assert.equal(saved('resume').href,lessonUrl('insert'))
})

test('陌生实物：查卡与主动求助均降级，换局后重置，明确自评',async t=>{
  const {$,click}=await mountLesson(t,'#learn/solo')
  const finish=()=>{
    click('.solo-jump summary')
    click('[data-task=ep]')
    click('.own-solve .primary')
    return saved('submissions')[0]
  }
  click('.own-solve a[href="#cards"]')
  click('.return-bar')
  assert.equal(finish().cards,true)
  assert.equal(saved('submissions')[0].level,'helped')
  click('.own-solve .primary')
  click('.rescue summary')
  assert.equal(finish().level,'helped')
  click('.own-solve .primary')
  assert.equal(finish().level,'alone')
  assert.equal(saved('submissions')[0].source,'physical')
  assert.match($('.own-solve h2').textContent,/实物自评/)
})

test('陌生实物：按实物选图找到对应卡；补课、查卡后都可以回到原步骤',async t=>{
  const {$,go,click}=await mountLesson(t,'#learn/orient')
  click('.rescue summary')
  assert.ok(!$('.corner-lookup select'))
  click('.corner-lookup [data-count="2"]')
  assert.equal(document.querySelectorAll('.corner-lookup [data-pattern]').length,12)
  click('.corner-lookup [data-pattern="LUUL"]')
  click('.corner-repick')
  click('.corner-lookup [data-count="2"]')
  click('.corner-lookup [data-pattern="LUUL"]')
  assert.equal($('.corner-lookup a').hash,'#cards/o-s')
  assert.match($('.corner-lookup').textContent,/左前上角的橙色贴纸，它应该朝前/)
  assert.match($('.corner-lookup').textContent,/先转 U'/)
  click('.corner-lookup a')
  assert.equal($('.return-bar').hash,'#learn/orient')
  click('.return-bar')
  assert.ok($('.beginner[data-lesson="orient"]'))
  go('#learn/solo')
  click('.rescue summary')
  click('.rescue a[href="#learn/ld"]')
  assert.equal($('.return-bar').hash,'#learn/solo')
  click('.return-bar')
  assert.match($('.own-solve').textContent,/本局用过辅助/)
})

test('陌生实物：同位置不同朝向分开处理，分组跟转、跳过和冲突检查',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#learn/ld')
  click('.rescue summary')
  assert.ok(!$('.rescue select'))
  click('[data-layer=D]');click('[data-slot=LD]');click('[data-pose="LD:L"]')
  assert.match($('.rescue').textContent,/已经归位/)
  click('.bd-match .bd-tabs button')
  click('[data-layer=D]');click('[data-slot=LD]');click('[data-pose="LD:D"]')
  assert.ok($('.bridge-trace .cube'))
  click('.bridge-trace [aria-label="播放下一段"]');tick(700)
  assert.ok($('.bridge-trace .bd-change'))
  assert.ok(Number($('.bridge-trace input[type=range]').value)>0)
  go('#learn/lf')
  click('.rescue summary')
  click('[data-layer=D]')
  assert.ok($('[data-slot=LD]').disabled)
  click('[data-layer=U]');click('[data-slot=LU]');click('[data-pose="LU:U"]')
  assert.ok(!$('.bridge-trace'))
  click('[data-slot=LUF]')
  assert.equal(document.querySelectorAll('[data-pose]').length,3)
  click('[data-pose="LUF:L"]')
  assert.ok($('.bridge-trace'))
})

test('实物换位按一对所在的面给出转法，也能处理零对和四对',async t=>{
  const {$,click}=await mountLesson(t,'#learn/permute')
  click('.rescue summary')
  for(const [key,expected] of [['F',/先转 U，/],['R',/先转 U2/],['B',/先转 U'/],['L',/换过来/],['none',/先做一遍 J/],['FRBL',/四面都成对/]]){
    click('.corner-lookup [data-pattern="'+key+'"]')
    assert.match($('.corner-lookup').textContent,expected)
    if(key==='FRBL')assert.ok(!$('.corner-lookup a'))
    else assert.equal($('.corner-lookup a').hash,'#cards/j')
    if(['L','none','FRBL'].includes(key))assert.doesNotMatch($('.corner-lookup').textContent,/先转/)
    click('.corner-repick')
  }
})

test('六棱基础课图解默认对准本课，实物选图在前，例图可以切换',async t=>{
  const {$,go,click}=await mountLesson(t,'#learn/eo')
  for(const [stage,title] of [['eo','四坏'],['lr','都在底面'],['ep','中心颠倒']]){
    go('#learn/'+stage)
    assert.ok($('.rescue').compareDocumentPosition($('.ed-guide'))&4)
    assert.equal($('.ed-guide [aria-pressed=true]').textContent,title+'本课')
    assert.ok($('.beat-why .ed-change'))
    click('.ed-guide .ed-options button')
    assert.ok($('.ed-plan code'))
    click('.rescue summary')
    assert.ok($('.ed-match'))
    assert.ok(!$('.ed-match select'))
  }
})

test('完整跟练各段自动对照同一颗魔方，并能直接按实物求助',async t=>{
  const {$,click,tick}=await mountLesson(t,'#learn/follow')
  assert.ok($('[data-current=ld] .bd-change'))
  for(const [n,id,diagram] of [[5,'rd','.bd-change'],[8,'orient','.fc-diagram'],[11,'lr','.ed-change']]){
    click('.beat-list button:nth-child('+n+')')
    tick(12000)
    assert.ok($('[data-current='+id+'] '+diagram))
    click('.rescue summary')
    assert.ok($('.rescue .bd-match,.rescue .corner-match,.rescue .ed-match'))
  }
})

test('认块、辨朝向、追顶棱和四个停点图与模型同步',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#learn/pieces')
  for(const id of ['L','LD','LDF']){
    click('.ff-grid [data-piece="'+id+'"]')
    assert.equal(document.querySelectorAll('.ff-chip span').length,id.length)
    assert.equal($('.pick-piece [aria-pressed=true]').textContent,['','中心','棱','角'][id.length])
  }
  go('#learn/hold')
  click('[data-hold="0"]')
  assert.match($('.first-figure [role=status]').textContent,/位置找对了/)
  click('[data-hold="1"]')
  assert.match($('.first-figure [role=status]').textContent,/到家/)
  go('#learn/turn')
  click('[data-dest=RU]')
  assert.match($('.first-figure [aria-live]').textContent,/再点一次/)
  for(const [i,id] of ['LU','UF','UB','UF'].entries()){
    click('.ff-moves button:nth-child('+(i+1)+')')
    tick(120)
    click('[data-dest='+id+']')
    assert.match($('.first-figure [aria-live]').textContent,/对了/)
  }
  go('#learn/map')
  for(const [i,id] of ['lb','rb','permute','ep'].entries()){
    click('[data-stop="'+i+'"]')
    assert.ok($('[data-check='+id+']'))
    assert.equal($('.ff-cards [aria-pressed=true]').dataset.stop,String(i))
  }
})

test('V5：实物跟练并入主站随持方换色，独立还原双模式互切，页内速查抽屉不离页',async t=>{
  const {$,click,go}=await mountLesson(t,'#guided',{'roux.orientation':'白绿'})
  assert.ok($('.site-nav'))
  assert.ok($('[data-guided="true"]'))
  assert.match($('[data-guided="true"]').textContent,/白/)
  assert.match($('[data-guided="true"]').textContent,/绿/)
  assert.equal($('.quick-drawer .qd-body'),null)
  click('.quick-btn')
  assert.ok($('.quick-drawer[open] .qd-demo .cube'))
  assert.match($('.quick-drawer').textContent,/黄/)
  click('.qd-tabs button:nth-child(2)')
  assert.match($('.quick-drawer').textContent,/EO/)
  click('.qd-tabs button:nth-child(3)')
  assert.match($('.quick-drawer').textContent,/白底 · 绿左/)
  click('[aria-label="关闭速查"]')
  assert.equal($('.quick-drawer .qd-body'),null)
  assert.equal($('.return-bar'),null)
  go('#solo')
  assert.ok($('.own-solve'))
  assert.ok($('.solo-mode-switch a[href="#challenge"]'))
  click('.solo-mode-switch a[href="#challenge"]')
  assert.ok($('.lesson[data-unit^="challenge/"]'))
  assert.ok($('.solo-mode-switch a[href="#learn/solo"]'))
})
