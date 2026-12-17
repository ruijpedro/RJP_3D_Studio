// RJP original schematic 2D symbols. Model geometry in mm, not manufacturer products.
type Point=[number,number]
type Shape={kind:'line';a:Point;b:Point}|{kind:'circle';c:Point;r:number}|{kind:'arc';c:Point;r:number;start:number;end:number}
export type StandardBlock={id:string;name:string;category:string;size:string;shapes:Shape[]}
const line=(a:Point,b:Point):Shape=>({kind:'line',a,b})
const circle=(c:Point,r:number):Shape=>({kind:'circle',c,r})
const arc=(c:Point,r:number,start:number,end:number):Shape=>({kind:'arc',c,r,start,end})
const rect=(x:number,y:number,w:number,h:number)=>[line([x,y],[x+w,y]),line([x+w,y],[x+w,y+h]),line([x+w,y+h],[x,y+h]),line([x,y+h],[x,y])]
const door=(w:number):Shape[]=>[line([0,0],[0,w]),arc([0,0],w,0,90),line([w-40,-60],[w+40,-60]),line([-40,-60],[40,-60])]
export const standardBlocks:StandardBlock[]=[
 {id:'porta80',name:'Porta 80 cm',category:'Arquitetura',size:'Vão nominal 800 mm',shapes:door(800)},
 {id:'porta90',name:'Porta 90 cm',category:'Arquitetura',size:'Vão nominal 900 mm',shapes:door(900)},
 {id:'janela120',name:'Janela 120 cm',category:'Arquitetura',size:'1200 × 150 mm',shapes:[...rect(0,0,1200,150),line([0,75],[1200,75]),line([600,0],[600,150])]},
 {id:'pilar30',name:'Pilar 30 × 30',category:'Estruturas',size:'300 × 300 mm',shapes:[...rect(-150,-150,300,300),line([-150,-150],[150,150]),line([-150,150],[150,-150])]},
 {id:'pilar40',name:'Pilar circular Ø40',category:'Estruturas',size:'Ø400 mm',shapes:[circle([0,0],200),line([-200,0],[200,0]),line([0,-200],[0,200])]},
 {id:'cama160',name:'Cama de casal',category:'Mobiliário',size:'1600 × 2000 mm',shapes:[...rect(0,0,1600,2000),...rect(100,1450,650,450),...rect(850,1450,650,450),line([0,1350],[1600,1350])]},
 {id:'mesa120',name:'Mesa de jantar',category:'Mobiliário',size:'1200 × 800 mm (mesa)',shapes:[...rect(0,0,1200,800),...rect(100,-450,400,400),...rect(700,-450,400,400),...rect(100,850,400,400),...rect(700,850,400,400)]},
 {id:'sofa200',name:'Sofá 2 m',category:'Mobiliário',size:'2000 × 850 mm',shapes:[...rect(0,0,2000,850),...rect(150,0,1700,650),line([1000,0],[1000,650]),line([150,650],[1850,650])]},
 {id:'duche90',name:'Base de duche',category:'Instalações',size:'900 × 900 mm',shapes:[...rect(0,0,900,900),...rect(35,35,830,830),circle([450,450],45)]},
 {id:'lavatorio60',name:'Lavatório',category:'Instalações',size:'600 × 450 mm',shapes:[...rect(0,0,600,450),circle([300,215],150),circle([300,215],20),circle([300,405],15)]},
 {id:'wc',name:'Sanita (esquema)',category:'Instalações',size:'400 × 700 mm',shapes:[...rect(0,500,400,200),line([0,500],[0,200]),line([400,500],[400,200]),arc([200,200],200,180,360),circle([200,270],110)]},
 {id:'ralo',name:'Ralo de pavimento',category:'Instalações',size:'150 × 150 mm',shapes:[...rect(-75,-75,150,150),circle([0,0],50),...[-30,0,30].map(x=>line([x,-35],[x,35]))]},
]
export function standardBlockFile(b:StandardBlock):File{
 const pairs:(string|number)[]=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,9,'$INSBASE',10,0,20,0,30,0,0,'ENDSEC',0,'SECTION',2,'ENTITIES']
 for(const s of b.shapes){
  if(s.kind==='line')pairs.push(0,'LINE',8,'0',10,...[s.a[0],20,s.a[1],30,0],11,s.b[0],21,s.b[1],31,0)
  else {pairs.push(0,s.kind==='arc'?'ARC':'CIRCLE',8,'0',10,s.c[0],20,s.c[1],30,0,40,s.r);if(s.kind==='arc')pairs.push(50,s.start,51,s.end)}
 }
 pairs.push(0,'ENDSEC',0,'EOF','')
 return new File([pairs.join('\n')],'RJP-'+b.id+'.dxf',{type:'application/dxf'})
}
export function standardBlockPreview(b:StandardBlock){
 const xs:number[]=[],ys:number[]=[]
 for(const s of b.shapes){if(s.kind==='line'){xs.push(s.a[0],s.b[0]);ys.push(s.a[1],s.b[1])}else{xs.push(s.c[0]-s.r,s.c[0]+s.r);ys.push(s.c[1]-s.r,s.c[1]+s.r)}}
 const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,p=Math.max(w,h)*.1
 const parts=b.shapes.map(s=>{if(s.kind==='line')return '<line x1="'+s.a[0]+'" y1="'+(-s.a[1])+'" x2="'+s.b[0]+'" y2="'+(-s.b[1])+'"/>';if(s.kind==='circle')return '<circle cx="'+s.c[0]+'" cy="'+(-s.c[1])+'" r="'+s.r+'"/>';const pt=(a:number)=>[s.c[0]+s.r*Math.cos(a*Math.PI/180),-s.c[1]-s.r*Math.sin(a*Math.PI/180)];return '<path d="M '+pt(s.start).join(' ')+' A '+s.r+' '+s.r+' 0 '+(s.end-s.start>180?1:0)+' 0 '+pt(s.end).join(' ')+'"/>'})
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[x-p,-y-h-p,w+2*p,h+2*p].join(' ')+'"><g fill="none" stroke="#dbeafe" stroke-width="'+Math.max(w,h)/90+'" stroke-linecap="round">'+parts.join('')+'</g></svg>')
}
