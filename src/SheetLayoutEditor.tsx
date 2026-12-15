import {useMemo} from 'react'
import type {DrawingSheet,RoomZone,StudioProject,SheetViewportConfig} from './types'
import {sheetSVG,scaleNumber} from './sheets'

type Props={sheet:DrawingSheet;project:StudioProject;rooms:RoomZone[];dimensions:any[];onChange:(sheet:DrawingSheet)=>void}
export default function SheetLayoutEditor({sheet,project,rooms,dimensions,onChange}:Props){
 const views=sheet.layoutViews||[]
 const levels=Array.from(new Set(['Todos',...(project.levels||[]).map(l=>l.name),...project.elements.map(e=>e.level).filter((l):l is string=>!!l)]))
 const valid=views.every(v=>Number.isFinite(v.scale)&&v.scale>0)
 const preview=useMemo(()=>{try{return sheetSVG(sheet,project,rooms,dimensions)}catch{return ''}},[sheet,project,rooms,dimensions])
 const change=(list:SheetViewportConfig[])=>onChange({...sheet,layoutViews:list})
 const update=(id:string,patch:Partial<SheetViewportConfig>)=>change(views.map(v=>v.id===id?{...v,...patch}:v))
 const add=()=>{const scale=scaleNumber(sheet.scale);const base=Number.isFinite(scale)?scale:100
  const next=()=>({id:crypto.randomUUID(),title:'Vista '+(views.length+1),level:sheet.level,scale:base,panX:0,panY:0})
  change(views.length?[...views,next()]:[{...next(),title:sheet.level}])
 }
 if(sheet.view!=='Planta')return null
 return <div style={{display:'grid',gap:8}}>
  <b>Layout · viewports (até 4)</b>
  {preview&&<img alt="Pré-visualização do layout" src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(preview)} style={{width:'100%',background:'white',border:'1px solid #888'}}/>}
  <div className="row"><button onClick={add} disabled={views.length>=4}>{views.length?'+ Viewport':'Personalizar viewport'}</button>{views.length>0&&<button onClick={()=>change([])}>Repor vista única</button>}</div>
  {views.map((v,i)=><fieldset key={v.id} style={{minWidth:0,padding:8}}>
    <legend>Viewport {i+1}</legend>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(110px,1fr))',gap:6}}>
     <label>Título<input value={v.title} onChange={e=>update(v.id,{title:e.target.value})}/></label>
     <label>Piso<select value={v.level} onChange={e=>update(v.id,{level:e.target.value})}>{levels.map(l=><option key={l}>{l}</option>)}</select></label>
     <label>Escala 1:<input type="number" min="0.01" step="any" value={v.scale||''} onChange={e=>update(v.id,{scale:Number(e.target.value)})}/></label>
     <label>PAN X (m)<input type="number" step="0.1" value={v.panX||0} onChange={e=>update(v.id,{panX:Number(e.target.value)||0})}/></label>
     <label>PAN Y (m)<input type="number" step="0.1" value={v.panY||0} onChange={e=>update(v.id,{panY:Number(e.target.value)||0})}/></label>
    </div>
    <div className="row"><button onClick={()=>update(v.id,{panX:0,panY:0})}>Centrar vista</button><button onClick={()=>change(views.filter(x=>x.id!==v.id))}>Remover</button></div>
  </fieldset>)}
  {!valid&&<small>Introduza denominadores positivos em todas as viewports.</small>}
  <small>O PAN altera apenas o centro da vista. As escalas permanecem fixas. A disposição é automática conforme o formato da folha.</small>
 </div>
}
