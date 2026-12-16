import assert from 'node:assert/strict'
import { act } from 'react'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

export async function mountLesson(t,path='#pair/intro',storage={}) {
  const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost/'+path})
  const { window }=dom
  window.scrollTo=()=>{}
  for(const [key,value] of Object.entries(storage))window.localStorage.setItem(key,value)
  window.HTMLDialogElement.prototype.showModal=function(){ this.open=true }
  window.HTMLDialogElement.prototype.close=function(){ this.open=false }
  const frames=new Map()
  let id=0
  Object.assign(globalThis,{
    window,document:window.document,localStorage:window.localStorage,
    HTMLElement:window.HTMLElement,HTMLSelectElement:window.HTMLSelectElement,
    IS_REACT_ACT_ENVIRONMENT:true,
    requestAnimationFrame:fn=>{frames.set(++id,fn);return id},
    cancelAnimationFrame:key=>frames.delete(key),
  })
  const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},appType:'custom'})
  t.after(async()=>{await vite.close();window.close()})
  await act(async()=>{await vite.ssrLoadModule('/site.tsx')})
  const $=s=>document.querySelector(s)
  const click=s=>{
    const el=$(s)
    assert.ok(el&&!el.disabled,`可点：${s}`)
    act(()=>el.click())
  }
  function tick(n) {
    let now=performance.now()
    act(()=>{
      for(let i=0;i<n;i++){
        now+=64
        const callbacks=[...frames.values()]
        frames.clear()
        for(const cb of callbacks)cb(now)
      }
    })
  }
  function go(href) {
    window.history.pushState(null,'',href)
    act(()=>window.dispatchEvent(new window.Event('popstate')))
  }
  return {$,click,tick,go}
}
