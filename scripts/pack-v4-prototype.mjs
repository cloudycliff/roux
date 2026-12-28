// Standalone review copy. The main build remains untouched.
import {build} from 'vite'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const result=await build({configFile:false,root:resolve('app'),base:'./',build:{
  write:false,assetsInlineLimit:100000,rollupOptions:{input:resolve('app/prototype.html')},
}})
const items=result.output
const js=items.find(q=>q.type==='chunk'&&q.isEntry).code
const css=items.filter(q=>q.fileName.endsWith('.css')).map(q=>q.source).join('\n')
const icon='data:image/svg+xml;base64,'+(await readFile('app/cube.svg')).toString('base64')
const page=(await readFile('app/prototype.html','utf8'))
  .replace('/cube.svg',icon)
  .replace('</head>',()=>'<style>'+css+'</style></head>')
  .replace('<script type="module" src="/prototype/Learn.tsx"></script>',()=>'<script type="module">'+js.replaceAll('/cube.svg',icon).replace(/<\/script/gi,'<\\/script')+'</script>')
await mkdir('releases',{recursive:true})
await writeFile('releases/Roux-V4-prototype.html',page)
console.log('Review copy: releases/Roux-V4-prototype.html')
