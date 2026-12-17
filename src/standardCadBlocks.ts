// RJP original schematic 2D symbols. Model geometry in mm, not manufacturer products.
type Point=[number,number]
type Shape={kind:'line';a:Point;b:Point}|{kind:'circle';c:Point;r:number}|{kind:'arc';c:Point;r:number;start:number;end:number}
export type StandardBlock={id:string;name:string;category:string;size:string;shapes:Shape[]}
const line=(a:Point,b:Point):Shape=>({kind:'line',a,b})
const circle=(c:Point,r:number):Shape=>({kind:'circle',c,r})
const arc=(c:Point,r:number,start:number,end:number):Shape=>({kind:'arc',c,r,start,end})
const rect=(x:number,y:number,w:number,h:number)=>[line([x,y],[x+w,y]),line([x+w,y],[x+w,y+h]),line([x+w,y+h],[x,y+h]),line([x,y+h],[x,y])]
const door=(w:number):Shape[]=>[line([0,0],[0,w]),arc([0,0],w,0,90),line([w-40,-60],[w+40,-60]),line([-40,-60],[40,-60])]
const poly=(points:Point[],closed=false):Shape[]=>points.slice(1).map((p,i)=>line(points[i],p)).concat(closed&&points.length>2?[line(points[points.length-1],points[0])]:[])
const grate=(w:number,h:number,n:number)=>[...rect(-w/2,-h/2,w,h),...Array.from({length:n},(_,i)=>line([-w/2+(i+1)*w/(n+1),-h/2],[-w/2+(i+1)*w/(n+1),h/2]))]
const pipe=(d:number,l:number)=>[line([0,-d/2],[l,-d/2]),line([0,d/2],[l,d/2]),line([0,-d/2],[0,d/2]),line([l,-d/2],[l,d/2])]
const sectionI=(h:number,b:number,tw:number,tf:number)=>poly([[-b/2,-h/2],[b/2,-h/2],[b/2,-h/2+tf],[tw/2,-h/2+tf],[tw/2,h/2-tf],[b/2,h/2-tf],[b/2,h/2],[-b/2,h/2],[-b/2,h/2-tf],[-tw/2,h/2-tf],[-tw/2,-h/2+tf],[-b/2,-h/2+tf]],true)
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
 {id:'porta70',name:'Porta 70 cm',category:'Arquitetura',size:'Vão nominal 700 mm',shapes:door(700)},
 {id:'janela150',name:'Janela 150 cm',category:'Arquitetura',size:'1500 × 150 mm',shapes:[...rect(0,0,1500,150),line([0,75],[1500,75]),line([750,0],[750,150])]},
 {id:'escada90',name:'Escada reta',category:'Arquitetura',size:'900 × 2800 mm; 10 pisadas de 280 mm (planta)',shapes:[...rect(0,0,900,2800),...Array.from({length:9},(_,i)=>line([0,(i+1)*280],[900,(i+1)*280])),line([450,250],[450,2550]),...poly([[300,2380],[450,2550],[600,2380]])]},
 {id:'pilar40x40',name:'Pilar 40 × 40',category:'Estruturas',size:'400 × 400 mm',shapes:[...rect(-200,-200,400,400),line([-200,-200],[200,200]),line([-200,200],[200,-200])]},
 {id:'viga25x50',name:'Viga retangular 25 × 50',category:'Estruturas',size:'250 × 500 mm (secção)',shapes:rect(-125,-250,250,500)},
 {id:'perfilI',name:'Perfil I genérico',category:'Estruturas',size:'h=200; b=100; alma=6; banzo=10 mm (não normalizado)',shapes:sectionI(200,100,6,10)},
 {id:'sapata120',name:'Sapata isolada',category:'Estruturas',size:'1200 × 1200 mm; pilar 300 × 300 mm (planta)',shapes:[...rect(-600,-600,1200,1200),...rect(-150,-150,300,300)]},
 {id:'tubo110',name:'Tubo Ø110',category:'Hidráulica',size:'Diâmetro geométrico 110 mm; troço 1000 mm',shapes:pipe(110,1000)},
 {id:'tubo200',name:'Tubo Ø200',category:'Hidráulica',size:'Diâmetro geométrico 200 mm; troço 1000 mm',shapes:pipe(200,1000)},
 {id:'valvula',name:'Válvula de seccionamento',category:'Hidráulica',size:'Símbolo esquemático 200 × 120 mm',shapes:[...poly([[-100,-60],[0,0],[-100,60]],true),...poly([[100,-60],[0,0],[100,60]],true),line([0,0],[0,100]),line([-50,100],[50,100])]},
 {id:'curva90',name:'Curva de tubagem 90°',category:'Hidráulica',size:'R médio 150 mm; largura 100 mm (esquema)',shapes:[arc([0,0],100,0,90),arc([0,0],200,0,90),line([100,0],[200,0]),line([0,100],[0,200])]},
 {id:'caixavisita',name:'Caixa de visita circular',category:'Drenagem',size:'Ø1000 exterior; Ø600 abertura (esquema)',shapes:[circle([0,0],500),circle([0,0],300),line([-700,0],[-500,0]),line([500,0],[700,0])]},
 {id:'sumidouro',name:'Sumidouro retangular',category:'Drenagem',size:'500 × 300 mm (grelha)',shapes:grate(500,300,7)},
 {id:'aqueduto600',name:'Aqueduto circular Ø600',category:'Drenagem',size:'Ø600 interior; Ø800 exterior (secção esquemática)',shapes:[circle([0,0],300),circle([0,0],400)]},
 {id:'valeta',name:'Valeta trapezoidal',category:'Drenagem',size:'Base 300; profundidade 300; topo 900 mm',shapes:poly([[-450,0],[-150,-300],[150,-300],[450,0]])},
 {id:'caixa60',name:'Caixa de drenagem quadrada',category:'Drenagem',size:'600 × 600 exterior; 400 × 400 interior (planta)',shapes:[...rect(-300,-300,600,600),...rect(-200,-200,400,400)]},
 {id:'tomada',name:'Tomada elétrica',category:'Eletricidade',size:'Símbolo gráfico nominal Ø100 mm (não normalizado)',shapes:[circle([0,0],50),line([-15,-35],[-15,35]),line([15,-35],[15,35]),line([0,50],[0,90])]},
 {id:'interruptor',name:'Interruptor simples',category:'Eletricidade',size:'Símbolo gráfico nominal Ø60 mm',shapes:[circle([0,0],30),line([0,30],[70,100]),line([70,100],[100,100])]},
 {id:'luminaria',name:'Ponto de luz',category:'Eletricidade',size:'Símbolo gráfico nominal Ø100 mm',shapes:[circle([0,0],50),line([-35,-35],[35,35]),line([-35,35],[35,-35])]},
 {id:'quadro',name:'Quadro elétrico',category:'Eletricidade',size:'400 × 300 mm (esquema)',shapes:[...rect(0,0,400,300),...poly([[230,240],[140,150],[230,150],[140,60]])]},
 {id:'via1668',name:'Via férrea 1668',category:'Ferrovia',size:'Distância entre linhas de referência 1668 mm; troço 3000 mm',shapes:[line([0,-834],[3000,-834]),line([0,834],[3000,834]),...Array.from({length:5},(_,i)=>rect(200+i*600,-1300,220,2600)).flat()]},
 {id:'travessa2600',name:'Travessa esquemática',category:'Ferrovia',size:'2600 × 250 mm (planta; não é modelo IP)',shapes:[...rect(-125,-1300,250,2600),...rect(-90,-920,180,172),...rect(-90,748,180,172)]},
 {id:'pn',name:'Passagem de nível (símbolo)',category:'Ferrovia',size:'Esquema de cruzamento 3000 × 3000 mm',shapes:[line([-1500,-834],[1500,-834]),line([-1500,834],[1500,834]),line([-600,-1500],[-600,1500]),line([600,-1500],[600,1500]),line([-600,-834],[600,834]),line([-600,834],[600,-834])]},
 {id:'norte',name:'Seta de norte',category:'Pormenores',size:'Símbolo gráfico 300 × 600 mm',shapes:[...poly([[0,600],[-150,0],[0,120],[150,0]],true),line([0,120],[0,600])]},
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
