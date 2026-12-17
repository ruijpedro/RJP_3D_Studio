import {useEffect,useRef,useState} from 'react'
import {standardBlocks,standardBlockFile,standardBlockPreview} from './standardCadBlocks'

type Entry={id:string;name:string;category:string;bytes:Blob;size:number;added:string}
const DB='rjp3d-cad-library:'+location.pathname.replace(/\/$/,'')
const STORE='drawings'
function openDB():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const req=indexedDB.open(DB,1)
 req.onupgradeneeded=()=>{req.result.createObjectStore(STORE,{keyPath:'id'})}
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
 req.onblocked=()=>reject(new Error('Base de dados bloqueada por outra janela.'))
})}
async function request<T>(mode:IDBTransactionMode,op:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await openDB()
 try{return await new Promise<T>((resolve,reject)=>{
  const tx=db.transaction(STORE,mode),r=op(tx.objectStore(STORE))
  tx.oncomplete=()=>resolve(r.result)
  tx.onabort=()=>reject(tx.error||r.error||new Error('Operação cancelada.'))
  tx.onerror=()=>reject(tx.error||r.error)
 })}finally{db.close()}
}
const list=()=>request<Entry[]>('readonly',s=>s.getAll())
export async function saveCadLibraryFile(file:File,category='Pormenores'):Promise<boolean>{
 if(!/\.(dwg|dxf)$/i.test(file.name)||!file.size||file.size>50*1024*1024)throw new Error('Ficheiro CAD inválido ou superior a 50 MB.')
 const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
 if(await request<Entry|undefined>('readonly',s=>s.get(id)))return false
 await request('readwrite',s=>s.add({id,name:file.name,category,bytes:file,size:file.size,added:new Date().toISOString()} satisfies Entry))
 window.dispatchEvent(new Event('rjp-cad-library-changed'))
 return true
}

const categories=['Arquitetura','Estruturas','Instalações','Mobiliário','Hidráulica','Drenagem','Eletricidade','Ferrovia','Pormenores','Desenhos','Outros']
export default function CadBlockLibrary({onReuse,onOpenCad}:{onReuse?:(file:File)=>Promise<string>;onOpenCad?:(file:File)=>void}){
 const [entries,setEntries]=useState<Entry[]>([]),[query,setQuery]=useState(''),[category,setCategory]=useState('Arquitetura'),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 const input=useRef<HTMLInputElement>(null)
 const [showStandard,setShowStandard]=useState(false),[filter,setFilter]=useState('Todas')
 useEffect(()=>{let active=true;let serial=0;const refresh=()=>{const revision=++serial;list().then(x=>{if(active&&revision===serial)setEntries(x)}).catch(e=>{if(active&&revision===serial)setMessage('Não foi possível abrir a biblioteca: '+String(e))})};window.addEventListener('rjp-cad-library-changed',refresh);window.addEventListener('focus',refresh);refresh();return()=>{active=false;window.removeEventListener('rjp-cad-library-changed',refresh);window.removeEventListener('focus',refresh)}},[])
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setMessage('');try{await fn()}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 const add=(files:File[])=>run(async()=>{
  let count=0,ignored=0
  for(const file of files){
   if(!/\.(dwg|dxf)$/i.test(file.name)||!file.size||file.size>50*1024*1024){ignored++;continue}
   if(!await saveCadLibraryFile(file,category)){ignored++;continue}
   count++
  }
  setEntries(await list());setMessage(count+' ficheiro(s) guardado(s); '+ignored+' ignorado(s) (duplicados, formato ou tamanho inválido).')
 })
 const download=(entry:Entry)=>{const a=document.createElement('a'),url=URL.createObjectURL(entry.bytes);a.href=url;a.download=entry.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 const visible=entries.filter(e=>filter==='Todas'||e.category===filter).filter(e=>(e.name+' '+e.category).toLocaleLowerCase('pt').includes(query.toLocaleLowerCase('pt'))).sort((a,b)=>a.name.localeCompare(b.name,'pt'))
 return <section className="page"><div className="page-title"><h2>Biblioteca CAD · DWG / DXF</h2><p>Guarde os ficheiros originais dos seus blocos e pormenores para reutilização.</p></div>
  <div className="row"><input aria-label="Pesquisar blocos" placeholder="Pesquisar blocos" value={query} onChange={e=>setQuery(e.target.value)}/><label>Categoria <select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button disabled={busy} onClick={()=>input.current?.click()}>+ Importar DWG / DXF</button>
  <input hidden ref={input} type="file" accept=".dwg,.dxf" multiple onChange={e=>{const files=Array.from(e.target.files||[]);e.currentTarget.value='';if(files.length)void add(files)}}/></div>
  <div className="row"><button onClick={()=>setShowStandard(v=>!v)} aria-expanded={showStandard}>Blocos RJP de origem</button><label>Filtrar <select aria-label="Filtrar categoria" value={filter} onChange={e=>setFilter(e.target.value)}>{['Todas',...categories].map(c=><option key={c}>{c}</option>)}</select></label></div>
  {showStandard&&<div><p>{standardBlocks.length} símbolos esquemáticos originais em milímetros. Verifique dimensões e unidades antes de utilizar em projeto.</p><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:8}}>{standardBlocks.filter(b=>(filter==='Todas'||b.category===filter)&&(b.name+' '+b.category).toLocaleLowerCase('pt').includes(query.toLocaleLowerCase('pt'))).map(b=><article key={b.id} style={{padding:8,border:'1px solid #77808c',borderRadius:8}}>
    <img alt={b.name+' · pré-visualização'} src={standardBlockPreview(b)} style={{width:'100%',height:110,objectFit:'contain',background:'#202832'}}/><b>{b.name}</b><p>{b.size}</p>
    <button disabled={busy} onClick={()=>void run(async()=>{const saved=await saveCadLibraryFile(standardBlockFile(b),b.category);setEntries(await list());setMessage(saved?'Bloco RJP guardado: '+b.name:'Bloco já existe: '+b.name)})}>Guardar bloco</button>
    {onOpenCad&&<button disabled={busy} onClick={()=>onOpenCad(standardBlockFile(b))}>Abrir modelo RJP</button>}
  </article>)}</div><button disabled={busy} onClick={()=>void run(async()=>{let count=0;for(const b of standardBlocks)if(await saveCadLibraryFile(standardBlockFile(b),b.category))count++;setEntries(await list());setMessage(count+' blocos RJP adicionados à biblioteca.')})}>Adicionar os {standardBlocks.length} blocos</button></div>}
  <p role="status">{message}</p><small>{entries.length} ficheiro(s) · armazenamento local do browser · até 50 MB por ficheiro · mantenha cópias de segurança.</small>
  <div style={{display:'grid',gap:8,marginTop:12}}>{visible.map(entry=><article key={entry.id} style={{border:'1px solid #77808c',borderRadius:8,padding:12}}>
   <b>{entry.name}</b><p>{entry.category} · {(entry.size/1024).toFixed(1)} KB</p>
   <div className="row">{onReuse&&<button disabled={busy} onClick={()=>void run(async()=>setMessage(await onReuse(new File([entry.bytes],entry.name))))}>Usar como referência</button>}{onOpenCad&&/\.dxf$/i.test(entry.name)&&<button disabled={busy} onClick={()=>onOpenCad(new File([entry.bytes],entry.name))}>Abrir no CAD 2D</button>}<button onClick={()=>download(entry)}>Descarregar original</button><button disabled={busy} onClick={()=>{if(confirm('Remover '+entry.name+' da biblioteca local?'))void run(async()=>{await request('readwrite',s=>s.delete(entry.id));setEntries(await list())})}}>Remover</button></div>
  </article>)}{!visible.length&&<p>Não existem ficheiros nesta pesquisa.</p>}</div>
  <p>Abra um DXF diretamente no CAD 2D, selecione os objetos, copie com ponto base e cole como bloco no desenho de destino. Para DWG, mantenha o original e converta para DXF antes de editar. A fidelidade dos blocos dinâmicos ainda não está validada.</p>
 </section>
}
