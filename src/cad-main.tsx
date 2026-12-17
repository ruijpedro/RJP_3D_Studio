import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import CadCraftLab from './CadCraftLab'
import CadBlockLibrary from './CadBlockLibrary'
import './cad-standalone.css'

function CadStudio(){
 const [open,setOpen]=useState(true),[file,setFile]=useState<File|null>(null)
 return <>
  <main style={{display:open?'none':'block'}} aria-hidden={open}>
   <header className="cad-header"><h1>RJP CAD Studio</h1><button onClick={()=>setOpen(true)}>Regressar ao desenho</button></header>
   <CadBlockLibrary onOpenCad={f=>{setFile(f);setOpen(true)}}/>
  </main>
  <CadCraftLab standalone open={open} onClose={()=>setOpen(false)} file={file} onFileHandled={()=>setFile(null)}/>
 </>
}
createRoot(document.getElementById('root')!).render(<CadStudio/>)
