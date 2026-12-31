export type TermKey=
  |'fb'|'sb'|'cmll'|'lse'|'eo'|'lr'|'ep'|'eolr'
  |'m'|'r'|'z'|'s'|'as'|'h'|'pi'|'j'|'y'
  |'goodEdge'|'badEdge'|'slot'

export type GlossaryEntry={
  code:string
  label:string
  plain:string
}

export const glossary:Record<TermKey,GlossaryEntry>={
  fb:{
    code:'FB',
    label:'左桥 (FB)',
    plain:'First Block。左手边下两排拼成的 1×2×3 整块，是桥式解法的第一座桥。',
  },
  sb:{
    code:'SB',
    label:'右桥 (SB)',
    plain:'Second Block。右手边下两排的 1×2×3 整块，搭完后和左桥合称“双桥”，中间竖层留空。',
  },
  cmll:{
    code:'CMLL',
    label:'顶角复原 (CMLL)',
    plain:'保住双桥的前提下，把顶层 4 个角块一次或分两步（先翻正、再换位）复原，暂时不管棱块。',
  },
  lse:{
    code:'LSE',
    label:'最后六棱 (LSE)',
    plain:'Last Six Edges。剩下顶层 4 条棱和底层前后 2 条棱，全程只转顶层 (U) 和中层 (M) 就能收尾。',
  },
  eo:{
    code:'EO',
    label:'六棱翻正 (EO)',
    plain:'Edge Orientation。把最后 6 条棱的顶/底色全部翻到朝上或朝下，让它们都变成“好棱”。',
  },
  lr:{
    code:'UL/UR',
    label:'左右顶棱 (UL/UR)',
    plain:'属于左面和右面的 2 条顶层棱块。常先把它们藏到底层，再用中层半圈 (M2) 沿对角提起接回双桥。',
  },
  ep:{
    code:'EP',
    label:'最后四棱 (EP)',
    plain:'Edge Permutation。左右两面已复原，最后只排好中层里的 4 条棱即可六面还原。',
  },
  eolr:{
    code:'EOLR',
    label:'翻棱兼备左右棱 (EOLR)',
    plain:'进阶技巧：在做六棱翻正 (EO) 的同时，顺手把左右顶棱 (UL/UR) 摆到底层或直接接好，省去停顿。',
  },
  m:{
    code:"M / M'",
    label:'中层 (M / M′)',
    plain:'夹在左右两桥之间的中间竖层。口诀：M 前面往下滚，M′ 前面往上勾，M2 转半圈。',
  },
  r:{
    code:"r / r'",
    label:'右两层 (r / r′)',
    plain:'小写 r 表示右层连同中层一起转（宽转），左桥保持不动。',
  },
  z:{
    code:"z / z'",
    label:'整颗旋转 (z / z′)',
    plain:'正对前面像转方向盘一样整体旋转 90°（z 顺时针，z′ 逆时针），不打散任何块。',
  },
  s:{
    code:'S',
    label:'小鱼 (S)',
    plain:'Sune。只有 1 个顶角顶色朝上、另 3 个角顺着绕一圈的经典翻角公式（R U R′ U R U2 R′）。',
  },
  as:{
    code:'AS',
    label:'反小鱼 (AS)',
    plain:'Antisune。小鱼的镜像形态，同样只有 1 个顶角朝上，但另外 3 张顶色贴纸朝向相反。',
  },
  h:{
    code:'H',
    label:'双车灯 (H)',
    plain:'4 个顶角都不朝上，前后或左右两面各有 1 对同向的顶色贴纸，像两对车灯。',
  },
  pi:{
    code:'Pi',
    label:'单车灯 (Pi)',
    plain:'4 个顶角都不朝上，一面有 1 对顶色车灯，对面两张顶色贴纸背向两侧。',
  },
  j:{
    code:'J-perm',
    label:'邻角换 (J-perm)',
    plain:'把左侧已经成对的两个角留在左边，交换右侧相邻的两个顶角。',
  },
  y:{
    code:'Y-perm',
    label:'对角换 (Y-perm)',
    plain:'四个侧面都找不到同色对时，一次交换斜对角的两个顶角（入门阶段也可用两遍 J-perm 代替）。',
  },
  goodEdge:{
    code:'✓',
    label:'好棱',
    plain:'在六棱翻正 (EO) 中，朝上或朝下的贴纸属于顶色/底色，说明方向已经对了。',
  },
  badEdge:{
    code:'×',
    label:'坏棱',
    plain:'在六棱翻正 (EO) 中，朝上或朝下的贴纸不是顶色/底色，需要凑进中层翻正。',
  },
  slot:{
    code:'入槽',
    label:'入槽',
    plain:'把已经配好色的一对角块和棱块当作一整块，一起放进桥上对应的空位。',
  },
}

export const termLabel=(key:TermKey)=>glossary[key].label
