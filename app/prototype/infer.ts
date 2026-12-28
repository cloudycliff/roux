import type {Color} from '../cube.ts'

export type Slot={home:Color[],spots:number[]}
export type Costs=Partial<Record<Color,number>>
type Placement={piece:number,shift:number,score:number,colors:Color[]}
type Path={score:number,steps:Placement[]}

// A cyclic shift keeps the handedness of every corner. Assign each physical
// piece once, so the six colour totals are guaranteed without repainting cells.
function assignments(slots:Slot[],costs:Costs[]){
  const n=slots.length,size=slots[0].home.length
  const choices=slots.map(({spots})=>slots.flatMap(({home},piece)=>{
    const list:Placement[]=[]
    for(let shift=0;shift<size;shift++){
      const colors=spots.map((_,k)=>home[(k+size-shift)%size])
      const score=spots.reduce((v,p,k)=>v+(costs[p][colors[k]]??Infinity),0)
      if(Number.isFinite(score))list.push({piece,shift,score,colors})
    }
    return list
  }))
  // For each subset, orientation sum and inversion parity, only the cheapest
  // two paths can contribute to the best two distinct complete readings.
  const memo=new Map<number,Path[]>()
  function search(i:number,used:number,turns:number,parity:number):Path[]{
    if(i===n)return turns===0&&parity===0?[{score:0,steps:[]}]:[]
    const key=(used*size+turns)*2+parity
    const cached=memo.get(key)
    if(cached)return cached
    const best:Path[]=[]
    for(const p of choices[i]){
      const bit=1<<p.piece
      if(used&bit)continue
      let next=parity
      for(let higher=used>>(p.piece+1);higher;higher&=higher-1)next^=1
      for(const tail of search(i+1,used|bit,(turns+p.shift)%size,next)){
        const score=p.score+tail.score
        if(best.length===2&&score>=best[1].score)continue
        const path={score,steps:[p,...tail.steps]}
        if(!best.length||score<best[0].score)best.unshift(path)
        else best[1]=path
        if(best.length>2)best.pop()
      }
    }
    memo.set(key,best)
    return best
  }
  return [0,1].map(parity=>search(0,0,0,parity))
}

export function rankReadings(edges:Slot[],corners:Slot[],costs:Costs[],raw:Color[]){
  const e=assignments(edges,costs),c=assignments(corners,costs)
  const slots=[...edges,...corners]
  // Edge and corner permutations must have the same parity.
  return e.flatMap((paths,parity)=>paths.flatMap(a=>c[parity].map(b=>{
    const values=raw.slice()
    ;[...a.steps,...b.steps].forEach((p,i)=>slots[i].spots.forEach((pos,j)=>values[pos]=p.colors[j]))
    return {values,score:a.score+b.score}
  }))).sort((a,b)=>a.score-b.score)
}
