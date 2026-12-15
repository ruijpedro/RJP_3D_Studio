import { useState } from 'react'

const groups = [
  ['Navegação', 'PAN · ZOOM E · ZOOM'],
  ['Desenho', 'LINE · PLINE · RECTANG · CIRCLE · ARC · ERASE'],
  ['Edição', 'MOVE · COPY · ROTATE · SCALE · MIRROR · OFFSET · TRIM · EXTEND'],
  ['Precisão', 'OSNAP · ORTHO · GRID · SNAP · DIST · AREA · DIM'],
  ['Organização', 'LAYER · BLOCK · INSERT · HATCH · TEXT · MTEXT'],
  ['Operações', 'UNDO · REDO · JOIN · EXPLODE · ARRAY · FILLET · CHAMFER'],
]

export default function CadCraftLab({open,onClose}:{open:boolean;onClose:()=>void}){
  const [help,setHelp]=useState(false)
  const src=new URL('./cadcraft/index.html',document.baseURI).href
  return <div data-testid="cadcraft-lab" style={{position:'fixed',inset:0,zIndex:10000,display:open?'flex':'none',flexDirection:'column',background:'#151b23',color:'#f1f5f9',paddingTop:'env(safe-area-inset-top)',paddingBottom:'env(safe-area-inset-bottom)'}}>
    <div style={{display:'flex',gap:8,alignItems:'center',padding:8,flexWrap:'wrap',background:'#202a36'}}>
      <button onClick={onClose}>Voltar ao Studio 3D</button>
      <strong>CAD 2D · Experimental</strong>
      <button onClick={()=>setHelp(v=>!v)} aria-expanded={help}>PAN / Comandos</button>
    </div>
    {help&&<div style={{padding:12,maxHeight:'40vh',overflow:'auto',fontSize:14}}>
      <strong>PAN e zoom</strong>
      <p>Na área CAD: arraste com o botão central do rato para deslocar; use a roda para zoom. No telemóvel, experimente a pinça. Na linha de comandos, experimente PAN e ZOOM E (enquadrar). Gestos e comandos sujeitos à validação do motor no dispositivo.</p>
      {groups.map(([group,commands])=><p key={group}><b>{group}:</b> {commands}</p>)}
      <p>Guarde o desenho CAD antes de fechar ou atualizar. A transferência automática para BIM/3D ainda não está implementada; utilize DXF como formato de intercâmbio. Trabalhe sobre cópias.</p>
    </div>}
    <iframe title="CADCraft 2D" src={src} referrerPolicy="no-referrer" style={{border:0,width:'100%',flex:'1 1 0',minHeight:0,background:'#151b23'}}/>
  </div>
}
