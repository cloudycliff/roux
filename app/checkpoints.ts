import {left,right,type SolveStep} from './beginner.ts'
import {faces,type Face} from './cube.ts'

export const landmarks=['lb','rb','permute','ep'] as const
export const independentGoals=['lb','rb','permute','eo','lr','ep'] as const

// Side panels are viewed head on. Top and bottom use the same "near at bottom"
// projection as the bridge and edge diagrams.
const axes:Record<Face,string>={F:'LRUD',B:'RLUD',L:'BFUD',R:'FBUD',U:'LRBF',D:'LRBF'}
export function faceSlots(face:Face){
  const [l,r,u,d]=axes[face]
  return Array.from({length:9},(_,i)=>{
    const here=face+[l,'',r][i%3]+[u,'',d][Math.floor(i/3)]
    return faces.filter(f=>here.includes(f)).join('')
  })
}
const checks:Record<SolveStep,{panels:string,ids?:string[],next:string,miss:string}>={
  ld:{panels:'LD',ids:['L','LD'],next:'左底棱固定好了。接下来找和它共用左色和底色的左前角。',miss:'如果底下的颜色不对，说明这条棱翻反了，取出翻正再放回。'},
  lf:{panels:'',next:'两张共享色都对齐了，这一对配好了！入槽时把它们当作一整块移动。',miss:'如果两块只是挨着、侧面颜色交叉了，先退回藏棱，换一边再提棱。'},
  insert:{panels:'LFD',ids:left.slice(0,4),next:'保住左前这四格，接着去配左后一对。',miss:'检查前面和底下的短边。如果两块配好了却放错槽位，重新核对入槽方向。'},
  lb:{panels:'LFBD',ids:left,next:'左桥 (FB) 完成了！后面都要保住左侧下两排，接下来先找右底棱。',miss:'光看左面同色还不够——如果前后短边颜色对调了，说明前后两对装反了。'},
  rd:{panels:'LRD',ids:[...left,'R','RD'],next:'右底棱就位了。下一对入槽时会暂时借开右层，最后关回右层它就会跟着回来。',miss:'先确认左桥没动，再核对右中心正下方这条棱的两个颜色。'},
  rf:{panels:'RFD',ids:[...left,...right.slice(0,4)],next:'右前四格拼好了，轮到最后一对右后角棱。做完记得回头再看一眼右前四格。',miss:'右底棱没回来？检查是不是少转了最后一步“关回右层”。'},
  rb:{panels:'LRFBD',ids:[...left,...right],next:'双桥（左桥 FB + 右桥 SB）完整了！接下来只看顶层四个角，中层 (M) 可以先不管。',miss:'沿两边的底排看一圈，哪一端颜色不对，就回到那一对检查入槽。'},
  orient:{panels:'U',next:'四个顶角的顶色都朝上了！接下来绕四个侧面看最上排，两头同色就算一对。',miss:'只看四个拐角，别数中心和棱。只要侧面还有顶色角贴，就再做一遍小鱼 (S)。'},
  permute:{panels:'UFRBL',next:'顶角复原 (CMLL) 达成！四个侧面顶排两头都同色，就可以进入最后六棱 (LSE) 了。',miss:'侧面只找到一对，或一对也没有，都还要做邻角换 (J-perm)。中间那格棱块先不用比。'},
  eo:{panels:'UD',next:'六棱翻正 (EO) 完成！方向全对了，位置可以先不对。接下来找属于左面和右面的左右顶棱 (UL/UR)。',miss:'如果六条棱都对了，但顶中心不是顶/底色，也要先调回中心轴。'},
  lr:{panels:'LRF',ids:[...left,...right,'LU','RU','LUF','RUF','LUB','RUB'],next:'左右顶棱 (UL/UR) 接回双桥，左右两面都拼齐了！最后只剩中层 (M) 的四条棱。',miss:'两条棱都夹在同色角之间却接不上桥？转动顶层 (U) 整体对齐看看。'},
  ep:{panels:'UDFBRL',next:'六个面各自九格同色，恭喜你还原了整颗魔方！',miss:'背面和底面最容易漏看。如果只差中层四条棱，先核对顶中心是否已转正。'}
}
export function checkpoint(id:SolveStep){
  const {panels,ids,...copy}=checks[id]
  return {...copy,panels:[...panels].map(f=>{
    const face=f as Face
    const cells=faceSlots(face).map((slot,i)=>{
      if(id==='eo')return (face==='U'?[1,3,4,5,7]:[1,7]).includes(i)?'either':null
      if(id==='orient'||id==='permute'){
        if(face==='U')return slot.length===3?face:null
        return i===0||i===2?'pair':null
      }
      return !ids||ids.includes(slot)?face:null
    })
    return {face,cells}
  })}
}
