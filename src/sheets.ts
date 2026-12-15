import type {DrawingSheet,RoomZone,StudioProject} from './types'
export type SheetViewport={id:string;title:string;view:'Planta'|'Frente'|'Direita'|'3D';level:string;scale:number;x:number;y:number;w:number;h:number;panX?:number;panY?:number}
export type ProductionSheet=DrawingSheet&{viewports?:SheetViewport[];notes?:string[]}
export const paperMM:Record<DrawingSheet['size'],[number,number]>={A4:[297,210],A3:[420,297],A2:[594,420],A1:[841,594],A0:[1189,841]}
export const scaleNumber=(s:string)=>{const m=String(s).trim().match(/^1\s*:\s*(\d+(?:[.,]\d+)?)$/);const n=m?Number(m[1].replace(',','.')):NaN;return Number.isFinite(n)&&n>0?n:NaN}
export const paperScale=(denominator:number)=>1000/denominator
export function defaultViewport(sheet:DrawingSheet):SheetViewport{
 const [W,H]=paperMM[sheet.size]
 return{id:`VP-${Date.now()}`,title:`${sheet.view} · ${sheet.level}`,view:sheet.view,level:sheet.level,scale:scaleNumber(sheet.scale),x:18,y:18,w:W-36,h:H-65}
}
export function layoutViewports(sheet:ProductionSheet):SheetViewport[]{
 const [W,H]=paperMM[sheet.size]
 const list=sheet.layoutViews?.length?sheet.layoutViews:null
 if(!list)return sheet.viewports?.length?sheet.viewports:[defaultViewport(sheet)]
 const cols=list.length===1?1:2,rows=Math.ceil(list.length/cols),gap=8
 const w=(W-36-gap*(cols-1))/cols,h=(H-65-gap*(rows-1))/rows
 return list.map((v,i)=>({...v,view:'Planta',x:18+(i%cols)*(w+gap),y:18+Math.floor(i/cols)*(h+gap),w,h}))
}
function viewportSVG(vp:SheetViewport,index:number,project:StudioProject,rooms:RoomZone[],dims:any[]){
 const clipId=index===0?'rjp-vp':`rjp-vp-${index}`
 const els=project.elements.filter(e=>vp.level==='Todos'||e.level===vp.level),walls=els.filter(e=>e.type==='wall')
 const pts=walls.flatMap(w=>{const L=w.size.x/2,a=w.rotation.z,c=Math.cos(a),s=Math.sin(a);return[[w.position.x-L*c,w.position.y-L*s],[w.position.x+L*c,w.position.y+L*s]]})
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),minx=xs.length?Math.min(...xs):0,maxx=xs.length?Math.max(...xs):0,miny=ys.length?Math.min(...ys):0,maxy=ys.length?Math.max(...ys):0,sc=paperScale(vp.scale)
 if(!Number.isFinite(sc)||sc<=0)throw new Error('Escala inválida. Utilize 1:N, por exemplo 1:50.')
 const clipped=((maxx-minx)/2+Math.abs(vp.panX||0))*sc>vp.w/2||((maxy-miny)/2+Math.abs(vp.panY||0))*sc>vp.h/2
 const centerX=(minx+maxx)/2+(vp.panX||0),centerY=(miny+maxy)/2+(vp.panY||0)
 const X=(x:number)=>vp.x+vp.w/2+(x-centerX)*sc,Y=(y:number)=>vp.y+vp.h/2-(y-centerY)*sc
 const wallSvg=walls.map(w=>{const L=w.size.x/2,a=w.rotation.z,c=Math.cos(a),s=Math.sin(a),a1=[w.position.x-L*c,w.position.y-L*s],b=[w.position.x+L*c,w.position.y+L*s];return`<line x1="${X(a1[0])}" y1="${Y(a1[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="black" stroke-width="${Math.max(.4,w.size.y*sc)}"/>`}).join('')
 const roomSvg=rooms.filter(r=>(vp.level==='Todos'||r.level===vp.level)&&r.polygon?.length).map(r=>{const p=r.polygon!,cx=p.reduce((s,q)=>s+q.x,0)/p.length,cy=p.reduce((s,q)=>s+q.y,0)/p.length;return`<text x="${X(cx)}" y="${Y(cy)}" font-size="3" text-anchor="middle">${esc(r.name)} · ${r.area.toFixed(2)} m²</text>`}).join('')
 const dimSvg=dims.filter((d:any)=>vp.level==='Todos'||d.level===vp.level).map((d:any)=>`<g><line x1="${X(d.a.x)}" y1="${Y(d.a.y)}" x2="${X(d.b.x)}" y2="${Y(d.b.y)}" stroke="#555" stroke-width=".25"/><text x="${(X(d.a.x)+X(d.b.x))/2}" y="${(Y(d.a.y)+Y(d.b.y))/2-1}" font-size="2.8" text-anchor="middle">${esc(d.text)}</text></g>`).join('')
 return {clipped,svg:`<g><rect x="${vp.x}" y="${vp.y}" width="${vp.w}" height="${vp.h}" fill="none" stroke="#777" stroke-width=".2"/><defs><clipPath id="${clipId}"><rect x="${vp.x}" y="${vp.y}" width="${vp.w}" height="${vp.h}"/></clipPath></defs><g clip-path="url(#${clipId})">${wallSvg}${roomSvg}${dimSvg}</g><text x="${vp.x}" y="${vp.y-2}" font-size="2.8" font-family="Arial">${esc(vp.title)} · 1:${esc(vp.scale)}${clipped?' · CORTE POSSÍVEL':''}</text></g>`}
}
export function sheetSVG(sheet:ProductionSheet,project:StudioProject,rooms:RoomZone[],dims:any[]=[]){
 const [W,H]=paperMM[sheet.size],views=layoutViewports(sheet)
 const rendered=views.map((v,i)=>viewportSVG(v,i,project,rooms,dims))
 const legend=views.length===1?`1:${views[0].scale} · ${views[0].level}`:'Escalas indicadas nas vistas'
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="white"/><rect x="8" y="8" width="${W-16}" height="${H-16}" fill="none" stroke="black" stroke-width=".35"/>${rendered.map(v=>v.svg).join('')}<g font-family="Arial"><path d="M 15 ${H-15} h 100 M 15 ${H-18} v 6 M 115 ${H-18} v 6" stroke="black" stroke-width=".25" fill="none"/><text x="15" y="${H-20}" font-size="3">Controlo de impressão: 100 mm</text>${rendered.some(v=>v.clipped)?`<text x="18" y="${H-35}" font-size="3" fill="#b00020">ATENÇÃO: desenho pode estar cortado na escala escolhida.</text>`:""}<rect x="${W-118}" y="${H-42}" width="110" height="34" fill="white" stroke="black" stroke-width=".3"/><text x="${W-114}" y="${H-34}" font-size="5" font-weight="bold">RJP 3D STUDIO</text><text x="${W-114}" y="${H-27}" font-size="3.5">${esc(project.name)}</text><text x="${W-114}" y="${H-20}" font-size="3.2">${esc(sheet.number)} · ${esc(sheet.title)} · Rev. ${esc(sheet.revision)}</text><text x="${W-114}" y="${H-13}" font-size="3.2">${esc(legend)} · ${esc(sheet.size)}</text></g></svg>`
}
const esc=(s:any)=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]||c))
export function downloadSheetSVG(sheet:ProductionSheet,project:StudioProject,rooms:RoomZone[],dims:any[]=[]){const svg=sheetSVG(sheet,project,rooms,dims),b=new Blob([svg],{type:'image/svg+xml'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${sheet.number}_${sheet.title}.svg`;a.click();URL.revokeObjectURL(a.href)}
export function printSheet(sheet:ProductionSheet,project:StudioProject,rooms:RoomZone[],dims:any[]=[]){const svg=sheetSVG(sheet,project,rooms,dims),[W,H]=paperMM[sheet.size];if(!window.confirm('Na impressão, escolha o formato '+sheet.size+', tamanho real / 100%, sem ajustar à página. Confirme a barra de 100 mm.'))return;const w=window.open('','_blank');if(!w){window.alert('Permita a abertura da janela de impressão ou exporte SVG.');return}w.document.write(`<html><head><title>${esc(sheet.number)}</title><style>@page{size:${W}mm ${H}mm;margin:0}body{margin:0}svg{display:block}</style></head><body>${svg}<script>onload=()=>print()</script></body></html>`);w.document.close()}
