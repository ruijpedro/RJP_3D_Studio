import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {resolve} from 'node:path'
export default defineConfig({plugins:[react()],base:'./',publicDir:false,build:{outDir:'dist-cad',emptyOutDir:true,rollupOptions:{input:resolve(process.cwd(),'cad-studio.html')}}})
