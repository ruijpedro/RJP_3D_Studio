import {rename,access,cp} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
await access('public/cadcraft/index.html')
execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--config','vite.cad.config.ts'],{stdio:'inherit'})
await rename('dist-cad/cad-studio.html','dist-cad/index.html')
await cp('public/cadcraft','dist-cad/cadcraft',{recursive:true})
await access('dist-cad/cadcraft/index.html')
