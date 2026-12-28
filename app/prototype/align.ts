import {grid,guide,type Point} from './vision.ts'

// Fit the three visible grids to sticker boundaries, starting near the live guide.
// Compare both sides AND the seam itself (two neighbouring stickers can match).
export function fitGrid(data:Uint8ClampedArray):Point[]{
  function distance(a:number,b:number){
    return Math.min(220,Math.abs(data[a]-data[b])+Math.abs(data[a+1]-data[b+1])+Math.abs(data[a+2]-data[b+2]))
  }
  const pixel=(x:number,y:number)=>4*(Math.floor(x)+600*Math.floor(y))
  function score(p:Point[],width:number){
    let total=0
    for(let f=0;f<3;f++)for(let d=0;d<2;d++)for(let k=0;k<=3;k++){
      const at=(v:number)=>d?grid(p,f,k/3,v):grid(p,f,v,k/3)
      const a=at(0),b=at(1)
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
      if(len<65||!Number.isFinite(len))return -Infinity
      const u=width*dy/len,v=-width*dx/len
      for(let j=0;j<6;j++){
        const [x,y]=at((j+.5)/6)
        if(x<width||x>=600-width||y<width||y>=600-width)continue
        const l=pixel(x-u,y-v),r=pixel(x+u,y+v),m=pixel(x,y)
        const edge=(distance(l,m)+distance(m,r)+distance(l,r))/3
        total+=edge*((k===0||k===3) ? .6 : 1)
      }
    }
    return total
  }
  const valid=(p:Point[])=>p.every(([x,y])=>x>0&&x<600&&y>0&&y<600)
  let best=guide,bestScore=score(guide,13)
  const baseline=bestScore
  for(const angle of [0,-.12,.12])for(const size of [1,.93,.86,.79,.72,1.06]){
    const c=Math.cos(angle)*size,s=Math.sin(angle)*size
    const shape=guide.map(([x,y])=>[c*(x-300)-s*(y-300),s*(x-300)+c*(y-300)])
    for(let x=252;x<=348;x+=16)for(let y=252;y<=348;y+=16){
      const p:Point[]=shape.map(([dx,dy])=>[x+dx,y+dy])
      if(!valid(p))continue
      const q=score(p,13)
      if(q>bestScore){best=p;bestScore=q}
    }
  }
  if(bestScore<2400)return guide
  if(bestScore<baseline*1.06)best=guide
  // Refine perspective locally. Limit displacement to avoid fitting unrelated edges.
  const seed=best
  for(const step of [16,10,6,3,2]){
    const w=Math.max(6,step)
    bestScore=score(best,w)
    for(let i=0;i<7;i++){
      const [x,y]=best[i]
      for(const a of [-step,0,step])for(const b of [-step,0,step]){
        if(!a&&!b||Math.hypot(x+a-seed[i][0],y+b-seed[i][1])>44)continue
        const p=best.slice()
        p[i]=[x+a,y+b]
        if(!valid(p))continue
        const q=score(p,w)
        if(q>bestScore+12){best=p;bestScore=q}
      }
    }
  }
  return score(best,7)>score(guide,7)*1.05?best:guide
}
