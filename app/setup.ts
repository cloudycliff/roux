import {
  direction, find, layerOf, rotation, solved, timeline,
  type Cube, type Face, type Move, type Scheme, type Vec,
} from './cube.ts'
export type SetupSource={name:string;setup:Move[];edge?:string;targets?:string[]}

export function setupFrames(l:SetupSource):Cube[] {
  return timeline(solved,l.setup)
}

function positionName([x,y,z]:Vec):string {
  const side=x<0?'左':x>0?'右':''
  const height=y<0?'下':y>0?'上':''
  const depth=z<0?'后':z>0?'前':''
  return side?side+depth+height:height+depth
}

export function setupChecks(l:SetupSource,scheme:Scheme) {
  const cube=setupFrames(l).at(-1)!
  const ids=l.edge?['LDF',l.edge]:l.targets?.filter(id=>id.length>=2).slice(0,2)??[]
  // Blind tasks use neutral landmarks, not the correct targets or the solution.
  for(const id of ['RUF','LF'])if(ids.length<2&&!ids.includes(id))ids.push(id)
  return ids.map(id=>{
    const roles=[...id] as Face[]
    return {
      id,
      name:roles.map(f=>scheme[f]).join('')+(id.length===3?'角':'棱'),
      position:positionName(find(cube,id).p),
      description:roles.map(f=>`${scheme[f]}朝${direction(cube,id,f)}`).join('，'),
    }
  })
}

export function inverseMove(move:Move):Move {
  if(move.endsWith('2')) return move
  const layer=layerOf(move)
  return move.endsWith("'")?layer:`${layer}'`
}

const layerLabels={
  U:'顶层', D:'底层', E:'水平中层',
  L:'左层', R:'右层', M:'左右之间的中层',
  F:'前层', B:'后层', S:'前后之间的中层',
  r:'右两层', z:'正对前面，整颗魔方',
}

export function describeMove(move:Move):string {
  const name=layerOf(move)
  const label=layerLabels[name]
  if(move.endsWith('2')) return `${label}转半圈（180°）`

  // 固定从正面看：绕 X、Y 轴看前侧，绕 Z 轴看顶侧（包括后层）。
  const {axis,angle}=rotation(move)
  if(name==='z') return `${label}${angle>0?'逆':'顺'}时针转 90°`
  const row=['前列','前排','顶排'][axis]
  const toward=(angle>0?['下','右','左']:['上','左','右'])[axis]
  return `${label}${row}往${toward}转 90°`
}
