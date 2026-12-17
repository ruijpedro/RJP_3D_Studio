import {useEffect,useRef,useState} from 'react'
import {saveCadLibraryFile} from './CadBlockLibrary'
import cadSymbol from './assets/cad-studio.svg?url'

type CadAPI={execute:(command:string,params:Record<string,unknown>)=>Promise<any>;request:(method:string,params:Record<string,unknown>)=>Promise<any>}
const groups = [
  ['Navegação', 'PAN · ZOOM E · ZOOM'],
  ['Desenho', 'LINE · PLINE · RECTANG · CIRCLE · ARC · ERASE'],
  ['Edição', 'MOVE · COPY · ROTATE · SCALE · MIRROR · OFFSET · TRIM · EXTEND'],
  ['Precisão', 'OSNAP · ORTHO · GRID · SNAP · DIST · AREA · DIM'],
  ['Organização', 'LAYER · BLOCK · INSERT · HATCH · TEXT · MTEXT'],
  ['Operações', 'UNDO · REDO · JOIN · EXPLODE · ARRAY · FILLET · CHAMFER'],
]
function toBase64(file:File):Promise<string>{return new Promise((resolve,reject)=>{
 const reader=new FileReader()
 reader.onerror=()=>reject(reader.error||new Error('Erro de leitura'))
 reader.onload=()=>{const result=String(reader.result);const comma=result.indexOf(',');if(comma<0)reject(new Error('Ficheiro inválido'));else resolve(result.slice(comma+1))}
 reader.readAsDataURL(file)
})}
function value(text:string,label:string){if(!text.trim())throw new Error(label+' obrigatório.');const n=Number(text.replace(',','.'));if(!Number.isFinite(n))throw new Error(label+' inválido.');return n}
export default function CadCraftLab({open,onClose,file,onFileHandled,standalone=false}:{open:boolean;onClose:()=>void;file?:File|null;onFileHandled?:()=>void;standalone?:boolean}){
  const [help,setHelp]=useState(false),[tools,setTools]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
  const [saveName,setSaveName]=useState('Desenho'),[filesOpen,setFilesOpen]=useState(false),[drawingUnits,setDrawingUnits]=useState('4')
  const [precision,setPrecision]=useState(false),[editing,setEditing]=useState(false),[step,setStep]=useState('0.05'),[polarAngle,setPolarAngle]=useState('5')
  const [exportName,setExportName]=useState('Pormenor'),[lispOpen,setLispOpen]=useState(false),[routine,setRoutine]=useState<{name:string;text:string}|null>(null),[routineOutput,setRoutineOutput]=useState('')
  const lispKey=standalone?'rjp-cad-studio:lisp-library':'rjp3d:lisp-library'
  const [savedRoutines,setSavedRoutines]=useState<Array<{name:string;text:string}>>(()=>{try{const x=JSON.parse(localStorage.getItem(lispKey)||'[]');return Array.isArray(x)?x.filter(r=>typeof r?.name==='string'&&typeof r?.text==='string'):[]}catch{return[]}})
  const lispInput=useRef<HTMLInputElement>(null)
  const storeRoutines=(next:Array<{name:string;text:string}>)=>{try{localStorage.setItem(lispKey,JSON.stringify(next));setSavedRoutines(next);setMessage('Biblioteca LISP atualizada.')}catch(e){setMessage('Não foi possível guardar a rotina: '+String(e))}}
  const [copiedDefinition,setCopiedDefinition]=useState<{name:string;units:number}|null>(null)
  const [namedBlocks,setNamedBlocks]=useState<Array<{name:string;references?:number}>>([]),[rows,setRows]=useState('2'),[cols,setCols]=useState('2'),[rowGap,setRowGap]=useState('1'),[colGap,setColGap]=useState('1')
  const [baseX,setBaseX]=useState('0'),[baseY,setBaseY]=useState('0'),[atX,setAtX]=useState('0'),[atY,setAtY]=useState('0'),[blockName,setBlockName]=useState(''),[scale,setScale]=useState('1'),[angle,setAngle]=useState('0')
  const frame=useRef<HTMLIFrameElement>(null),fileInput=useRef<HTMLInputElement>(null),lastFile=useRef<File|null>(null),lock=useRef(false)
  const src=new URL('./cadcraft/index.html',document.baseURI).href
  const getAPI=()=>{const w=frame.current?.contentWindow as (Window&{cadcraft?:CadAPI})|null;return w?.cadcraft}
  useEffect(()=>{const timer=window.setInterval(()=>{try{setReady(typeof getAPI()?.execute==='function')}catch{setReady(false)}},250);return()=>window.clearInterval(timer)},[])
  const run=async(task:(api:CadAPI)=>Promise<void>)=>{
    if(lock.current)return
    const api=getAPI();if(!api){setMessage('Motor CAD ainda a iniciar.');return}
    lock.current=true;setBusy(true);setMessage('')
    try{await task(api)}catch(e){setMessage('Erro CAD: '+(e instanceof Error?e.message:String(e)))}finally{lock.current=false;setBusy(false)}
  }
  const openDrawing=async(api:CadAPI,f:File)=>{
    if(!/\.dxf$/i.test(f.name))throw new Error('O CADCraft Web abre DXF. Converta o DWG para DXF sem perder o original.')
    if(f.size===0||f.size>50*1024*1024)throw new Error('DXF vazio ou superior a 50 MB.')
    const result=await api.execute('open',{name:f.name,data:await toBase64(f)})
    if(!Number.isInteger(result?.index))throw new Error('A abertura não foi confirmada pelo motor.')
    const warnings=Array.isArray(result.warnings)&&result.warnings.length?' Avisos: '+result.warnings.join('; '):''
    setMessage('DXF aberto: '+f.name+warnings)
  }
  useEffect(()=>{
    if(!open||!ready||busy||!file||lastFile.current===file)return
    lastFile.current=file
    void run(async api=>{try{await openDrawing(api,file)}finally{onFileHandled?.()}})
  },[open,ready,busy,file,onFileHandled])
  const action=(command:string,params:Record<string,unknown>={})=>void run(async api=>{
    await api.execute(command,params);setMessage(command.toUpperCase()+' executado.')
  })
  const saveDrawing=()=>void run(async api=>{
    const name=saveName.trim().replace(/\.dxf$/i,'').replace(/[\\/:*?"<>|]/g,'_')
    if(!name)throw new Error('Indique um nome para o desenho.')
    const result=await api.execute('document.bytes',{format:'dxf',binary:false,version:2018})
    if(typeof result?.data!=='string'||!result.data)throw new Error('O motor não devolveu o DXF.')
    const bytes=Uint8Array.from(atob(result.data),c=>c.charCodeAt(0))
    const saved=await saveCadLibraryFile(new File([bytes],name+'.dxf',{type:'application/dxf'}),'Desenhos')
    setMessage((saved?'Desenho guardado: ':'Cópia idêntica já guardada: ')+name+'.dxf')
  })
  const applyUnits=()=>void run(async api=>{
    if(!confirm('Alterar a unidade declarada do desenho? A geometria existente NÃO será redimensionada.'))return
    const code=Number(drawingUnits)
    await api.execute('setvar',{name:'INSUNITS',value:code})
    const actual=await api.execute('getvar',{name:'INSUNITS'})
    if(actual.value!==code)throw new Error('A unidade não foi confirmada.')
    setMessage('Unidade do desenho: '+({4:'mm',5:'cm',6:'m'} as Record<number,string>)[code]+'. Geometria inalterada.')
  })
  const toggleDraft=(cmd:string)=>void run(async api=>{
    const result=await api.execute(cmd,{})
    setMessage(cmd.toUpperCase()+': '+(typeof result?.on==='boolean'?(result.on?'ativo':'inativo'):(result?.message||'executado')))
  })
  const applyDraft=()=>void run(async api=>{
    const distance=value(step,'Passo'),ang=value(polarAngle,'Ângulo')
    if(distance<=0||ang<=0||ang>180)throw new Error('Passo positivo e ângulo entre 0 e 180 graus.')
    await api.execute('dsettings',{snapunit:[distance,distance],gridunit:[distance,distance],polarang:ang})
    await api.execute('snap',{on:true})
    await api.execute('polar',{on:true})
    setMessage('Precisão aplicada: '+distance+' unidades / '+ang+'°.')
  })
  const interactive=(cmd:string)=>void run(async api=>{
    await api.request('ui.menu.invoke',{command:cmd})
    frame.current?.contentWindow?.focus()
    setMessage(cmd.toUpperCase()+' · siga os pedidos na linha de comandos CAD.')
  })
  const copy=()=>void run(async api=>{
    setCopiedDefinition(null)
    const result=await api.execute('copybase',{base:[value(baseX,'Base X'),value(baseY,'Base Y')]})
    if(!(Number(result?.copied)>0))throw new Error('Selecione objetos no desenho de origem antes de copiar.')
    setMessage(result.copied+' objeto(s) copiado(s). Mude para o desenho de destino e cole como bloco.')
  })
  const paste=()=>void run(async api=>{
    const result=await api.execute('pasteblock',{at:[value(atX,'X'),value(atY,'Y')]})
    if(!result?.handle||!result?.block)throw new Error('A inserção não foi confirmada pelo motor.')
    setBlockName(String(result.block));setMessage('Bloco inserido: '+result.block+' · entidade '+result.handle)
  })
  const insert=()=>void run(async api=>{
    const name=blockName.trim(),factor=value(scale,'Escala')
    if(!name||factor<=0)throw new Error('Indique um nome de bloco e uma escala positiva.')
    const result=await api.execute('insert',{name,at:[value(atX,'X'),value(atY,'Y')],scale:factor,rotation:value(angle,'Rotação')})
    if(!result?.handle)throw new Error('A inserção não foi confirmada pelo motor.')
    setMessage('INSERT concluído: '+name+' · entidade '+result.handle)
  })
  const refreshBlocks=async(api:CadAPI)=>{
    const result=await api.execute('blockspalette',{references:true})
    if(!Array.isArray(result?.blocks))throw new Error('Lista de blocos não confirmada.')
    setNamedBlocks(result.blocks.filter((b:any)=>typeof b?.name==='string'))
    return result
  }
  const createBlock=()=>void run(async api=>{
    const name=blockName.trim()
    if(!name||name.startsWith('*'))throw new Error('Indique um nome válido para o bloco.')
    const list=await refreshBlocks(api)
    if(list.blocks.some((b:any)=>String(b.name).toLowerCase()===name.toLowerCase()))throw new Error('Já existe um bloco com esse nome. Escolha outro.')
    const result=await api.execute('block',{name,base:[value(baseX,'Base X'),value(baseY,'Base Y')],keep:'convert'})
    if(!result?.block||!result?.insert)throw new Error('Selecione objetos válidos para criar o bloco.')
    await refreshBlocks(api)
    setMessage('BLOCK criado: '+name)
  })
  // Export one named definition from a temporary copy, never from the user's live source.
  const copyNamedDefinition=()=>void run(async api=>{
    setCopiedDefinition(null)
    const name=blockName.trim()
    if(!name||name.startsWith('*'))throw new Error('Escolha uma definição de bloco existente.')
    const list=await refreshBlocks(api)
    if(!list.blocks.some((b:any)=>String(b.name)===name))throw new Error('O bloco não existe no desenho atual.')
    const units=await api.execute('getvar',{name:'INSUNITS'})
    if(!Number.isInteger(units.value))throw new Error('Unidades do desenho não confirmadas.')
    const original=await api.execute('document.bytes',{format:'dxf',binary:false,version:2018})
    if(typeof original?.data!=='string'||!original.data)throw new Error('Não foi possível criar a cópia de trabalho.')
    const temp=await api.execute('open',{name:'RJP-extracao-bloco.dxf',data:original.data})
    if(!Number.isInteger(temp?.index))throw new Error('Cópia de trabalho não confirmada.')
    await api.execute('layout.set',{name:'Model'})
    const ref=await api.execute('insert',{name,at:[0,0],scale:1,rotation:0})
    if(!ref?.handle)throw new Error('Não foi possível materializar a definição.')
    const copied=await api.execute('copybase',{handles:[ref.handle],base:[0,0]})
    if(copied?.copied!==1)throw new Error('A cópia do bloco não foi confirmada.')
    setCopiedDefinition({name,units:units.value})
    // Keep the temporary drawing open for inspection, preserving all other open tabs.
    setMessage('Definição copiada: '+name+'. Selecione o desenho de destino e utilize Colar bloco individual. A origem não foi alterada.')
  })
  const pasteNamedDefinition=()=>void run(async api=>{
    if(!copiedDefinition)throw new Error('Copie primeiro uma definição individual.')
    const units=await api.execute('getvar',{name:'INSUNITS'})
    if(units.value!==copiedDefinition.units)throw new Error('As unidades de origem e destino são diferentes. Não foi feita qualquer inserção.')
    const list=await refreshBlocks(api)
    if(list.blocks.some((b:any)=>String(b.name).toLowerCase()===copiedDefinition.name.toLowerCase()))throw new Error('Já existe um bloco com esse nome no destino. Verifique a definição e utilize INSERT, ou escolha outro desenho.')
    const result=await api.execute('pasteclip',{at:[value(atX,'X'),value(atY,'Y')]})
    if(!Array.isArray(result?.handles)||result.handles.length!==1)throw new Error('Esperava uma única referência. Verifique a seleção e o resultado.')
    await refreshBlocks(api)
    setMessage('Bloco individual colado · entidade '+result.handles[0]+'. Reveja o nome e as unidades no desenho de destino.')
  })
  const arrayInsert=()=>void run(async api=>{
    const name=blockName.trim(),factor=value(scale,'Escala'),r=value(rows,'Linhas'),c=value(cols,'Colunas'),dy=value(rowGap,'Passo Y'),dx=value(colGap,'Passo X')
    if(!name||factor<=0||!Number.isInteger(r)||!Number.isInteger(c)||r<1||c<1||r*c>1000||(r>1&&dy===0)||(c>1&&dx===0))throw new Error('Escala positiva, passos não nulos e 1 a 1000 posições inteiras.')
    const result=await api.execute('minsert',{name,at:[value(atX,'X'),value(atY,'Y')],scale:factor,rotation:value(angle,'Rotação'),rows:r,columns:c,rowSpacing:dy,columnSpacing:dx})
    if(!result?.handle)throw new Error('MINSERT não confirmado.')
    await refreshBlocks(api)
    setMessage('MINSERT concluído: '+r+' × '+c+' posições.')
  })
  const exportBlock=()=>void run(async api=>{
    setCopiedDefinition(null)
    const name=exportName.trim().replace(/\.dxf$/i,'').replace(/[^a-zA-Z0-9_ -]/g,'_')
    if(!name)throw new Error('Indique um nome para o DXF.')
    const base=[value(baseX,'Base X'),value(baseY,'Base Y')]
    const tile=await api.execute('getvar',{name:'TILEMODE'})
    if(tile.value!==1)throw new Error('Selecione objetos no separador Model.')
    const units=await api.execute('getvar',{name:'INSUNITS'})
    const measurement=await api.execute('getvar',{name:'MEASUREMENT'})
    const copied=await api.execute('copybase',{base})
    if(!(Number(copied?.copied)>0))throw new Error('Selecione os objetos a exportar.')
    const created=await api.execute('new',{metric:measurement.value===1,template:'.'})
    if(!Number.isInteger(created?.index))throw new Error('Não foi possível criar o desenho de exportação.')
    await api.execute('setvar',{name:'INSUNITS',value:units.value})
    const pasted=await api.execute('pasteclip',{at:[0,0]})
    if(!Array.isArray(pasted?.handles)||pasted.handles.length!==copied.copied)throw new Error('A seleção não foi integralmente copiada. Reveja o novo desenho.')
    const result=await api.execute('document.bytes',{format:'dxf',binary:false,version:2018})
    if(typeof result?.data!=='string'||!result.data)throw new Error('O motor não devolveu o DXF.')
    const bytes=Uint8Array.from(atob(result.data),c=>c.charCodeAt(0))
    const saved=await saveCadLibraryFile(new File([bytes],name+'.dxf',{type:'application/dxf'}))
    const warnings=Array.isArray(result.warnings)&&result.warnings.length?' Avisos: '+result.warnings.join('; '):''
    setMessage((saved?'WBLOCK: guardado na biblioteca: ':'WBLOCK: ficheiro já existente na biblioteca: ')+name+'.dxf. O original foi mantido; o novo separador fica aberto para revisão.'+warnings)
  })
  const loadRoutine=()=>void run(async api=>{
    if(!routine)throw new Error('Escolha uma rotina primeiro.')
    if(!window.confirm('Executar o conteúdo de '+routine.name+' no desenho atual? Use apenas código de confiança e uma cópia do desenho.'))return
    const result=await api.execute('appload',{name:routine.name,text:routine.text})
    setRoutineOutput(JSON.stringify(result,null,2))
    if(result?.error)throw new Error(String(result.error))
    setMessage('APPLOAD concluído. Comandos novos: '+(Array.isArray(result?.commands)?result.commands.join(', '):'consulte a saída'))
  })
  return <div data-testid="cadcraft-lab" style={{position:'fixed',inset:0,zIndex:10000,display:open?'flex':'none',flexDirection:'column',background:'#151b23',color:'#f1f5f9',paddingTop:'env(safe-area-inset-top)',paddingBottom:'env(safe-area-inset-bottom)'}}>
    <div className={standalone?"cad-editor-toolbar":undefined} style={{display:'flex',gap:6,alignItems:'center',padding:8,flexWrap:'wrap',background:'#202a36'}}>
      <button onClick={onClose} disabled={busy}>{standalone?'Biblioteca CAD':'Voltar ao Studio 3D'}</button>
      <strong style={{display:"inline-flex",alignItems:"center",gap:8}}>{standalone&&<img src={cadSymbol} alt="Símbolo RJP CAD" width={36} height={36} style={{borderRadius:6}}/>}{standalone?'RJP CAD Studio':'CAD 2D · Experimental'}</strong>
      <button disabled={!ready||busy} onClick={()=>action('new',{metric:true,template:'.'})}>Novo DXF</button>
      <button disabled={!ready||busy} onClick={()=>fileInput.current?.click()}>Abrir DXF</button>
      <input ref={fileInput} hidden type="file" accept=".dxf" onChange={e=>{const f=e.target.files?.[0];e.currentTarget.value='';if(f)void run(api=>openDrawing(api,f))}}/>
      <button disabled={!ready||busy} onClick={()=>void run(async api=>{await api.request('ui.menu.invoke',{command:'pan'});setMessage('PAN ativado. Arraste na área de desenho; Esc para terminar.')})}>PAN</button>
      {([['pan.left','←'],['pan.right','→'],['pan.up','↑'],['pan.down','↓'],['zoom.in','+'],['zoom.out','−'],['zoom.extents','Enquadrar']] as const).map(([cmd,label])=><button key={cmd} title={cmd} aria-label={cmd} disabled={!ready||busy} onClick={()=>action(cmd)}>{label}</button>)}
      {standalone&&<button onClick={()=>{setFilesOpen(v=>!v);setTools(false);setPrecision(false);setEditing(false);setLispOpen(false);setHelp(false)}} aria-expanded={filesOpen}>Ficheiro</button>}
      <button onClick={()=>{setTools(v=>!v);if(standalone){setFilesOpen(false);setPrecision(false);setEditing(false);setLispOpen(false);setHelp(false)}}} aria-expanded={tools}>Blocos</button>
      <button onClick={()=>{setLispOpen(v=>!v);if(standalone){setFilesOpen(false);setTools(false);setPrecision(false);setEditing(false);setHelp(false)}}} aria-expanded={lispOpen}>LISP</button>
      <button onClick={()=>{setPrecision(v=>!v);setEditing(false);if(standalone){setFilesOpen(false);setTools(false);setLispOpen(false);setHelp(false)}}} aria-expanded={precision}>Precisão</button>
      <button onClick={()=>{setEditing(v=>!v);setPrecision(false);if(standalone){setFilesOpen(false);setTools(false);setLispOpen(false);setHelp(false)}}} aria-expanded={editing}>Desenho / Edição</button>
      <button onClick={()=>{setHelp(v=>!v);if(standalone){setFilesOpen(false);setTools(false);setPrecision(false);setEditing(false);setLispOpen(false)}}} aria-expanded={help}>PAN / Comandos</button>
    </div>
    <div role="status" style={{padding:'3px 8px',fontSize:12}}>{busy?'A executar comando…':message||(!ready?'A iniciar motor CAD…':'Motor CAD pronto')}</div>
    {standalone&&filesOpen&&<div style={{padding:8,maxHeight:'32vh',overflow:'auto'}}>
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        <label>Nome do desenho <input aria-label="Nome do desenho" value={saveName} onChange={e=>setSaveName(e.target.value)}/></label>
        <button disabled={!ready||busy} onClick={saveDrawing}>Guardar desenho DXF</button>
        <button disabled={!ready||busy} onClick={()=>void run(async api=>{const r=await api.execute('getvar',{name:'INSUNITS'});setDrawingUnits(String(r.value));setMessage('INSUNITS: '+r.value)})}>Consultar unidades</button>
        <label>Unidade <select aria-label="Unidade do desenho" value={drawingUnits} onChange={e=>setDrawingUnits(e.target.value)}><option value="4">Milímetros</option><option value="5">Centímetros</option><option value="6">Metros</option>{!['4','5','6'].includes(drawingUnits)&&<option value={drawingUnits} disabled>Outra / não definida ({drawingUnits})</option>}</select></label>
        <button disabled={!ready||busy||!['4','5','6'].includes(drawingUnits)} onClick={applyUnits}>Definir unidades</button>
      </div>
      <small>As cópias DXF ficam na biblioteca local, categoria Desenhos. Descarregue o ficheiro original na biblioteca para guardar uma cópia externa. Não existe gravação automática.</small>
    </div>}
    {precision&&<div style={{padding:8,maxHeight:'30vh',overflow:'auto'}}>
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        {['osnap','ortho','grid','snap','polar','otrack','dynmode'].map(cmd=><button key={cmd} disabled={!ready||busy} onClick={()=>toggleDraft(cmd)}>{cmd.toUpperCase()}</button>)}
        <button disabled={!ready||busy} onClick={()=>void run(async api=>{await api.execute('osnap',{modes:['end','mid','cen','int','per']});setMessage('OSNAP: extremo, ponto médio, centro, interseção e perpendicular.')})}>OSNAP técnico</button>
      </div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
        <label>Passo (unid. desenho) <input aria-label="Passo de precisão" style={{width:85}} value={step} onChange={e=>setStep(e.target.value)}/></label>
        <label>Ângulo ° <input aria-label="Ângulo polar" style={{width:65}} value={polarAngle} onChange={e=>setPolarAngle(e.target.value)}/></label>
        <button disabled={!ready||busy} onClick={()=>{setStep('0.05');setPolarAngle('5')}}>5 cm / 5° (metros)</button>
        <button disabled={!ready||busy} onClick={()=>{setStep('50');setPolarAngle('5')}}>5 cm / 5° (mm)</button>
        <button disabled={!ready||busy} onClick={applyDraft}>Aplicar precisão</button>
      </div>
      <small>Confirme a unidade real do desenho. O passo é expresso em unidades do modelo, não em unidades do papel.</small>
    </div>}
    {editing&&<div style={{padding:8,maxHeight:'24vh',overflow:'auto'}}>
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{['line','pline','rectang','circle','arc','move','copy','rotate','scale','mirror','offset','trim','extend','erase','fillet','chamfer'].map(cmd=><button key={cmd} disabled={!ready||busy} onClick={()=>interactive(cmd)}>{cmd.toUpperCase()}</button>)}
      <button disabled={!ready||busy} onClick={()=>action('undo')}>UNDO</button><button disabled={!ready||busy} onClick={()=>action('redo')}>REDO</button>
      <button disabled={!ready||busy} onClick={()=>void run(async api=>{await api.request('cmdline.key',{key:'escape'});setMessage('ESC enviado ao CAD.')})}>ESC</button></div>
      <small>Os comandos são interativos: selecione objetos e introduza pontos ou distâncias no motor CAD.</small>
    </div>}
    {tools&&<div style={{padding:8,maxHeight:'38vh',overflow:'auto',fontSize:13}}>
      <p>Origem: abra um DXF, selecione os objetos e copie com um ponto base. Depois escolha o separador do desenho de destino e cole como bloco.</p>
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        <button disabled={!ready||busy} onClick={()=>void run(async api=>{const r=await refreshBlocks(api);setMessage(r.blocks.length+' definições de bloco no desenho atual.')})}>Atualizar blocos do desenho</button>
        <select aria-label="Blocos do desenho" value={namedBlocks.some(b=>b.name===blockName)?blockName:''} onChange={e=>setBlockName(e.target.value)}><option value="">Escolher bloco existente</option>{namedBlocks.map(b=><option key={b.name} value={b.name}>{b.name}{b.references===undefined?'':' ('+b.references+' ref.)'}</option>)}</select>
        <button disabled={!ready||busy||!blockName.trim()} onClick={createBlock}>BLOCK · Criar da seleção</button>
        <button disabled={!ready||busy||!namedBlocks.some(b=>b.name===blockName)} onClick={copyNamedDefinition}>Copiar definição individual</button>
        <button disabled={!ready||busy||!copiedDefinition} onClick={pasteNamedDefinition}>Colar bloco individual</button>
        <button disabled={!ready||busy} onClick={()=>interactive('explode')}>EXPLODE</button>
      </div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        <label>Base X <input aria-label="Base X" style={{width:75}} value={baseX} onChange={e=>setBaseX(e.target.value)}/></label>
        <label>Base Y <input aria-label="Base Y" style={{width:75}} value={baseY} onChange={e=>setBaseY(e.target.value)}/></label>
        <button disabled={!ready||busy} onClick={()=>action('selectall')}>Selecionar tudo</button>
        <button disabled={!ready||busy} onClick={copy}>Copiar seleção</button>
      </div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
        <label>X <input aria-label="Inserção X" style={{width:75}} value={atX} onChange={e=>setAtX(e.target.value)}/></label>
        <label>Y <input aria-label="Inserção Y" style={{width:75}} value={atY} onChange={e=>setAtY(e.target.value)}/></label>
        <button disabled={!ready||busy} onClick={paste}>Colar como bloco</button>
        <label>Nome <input aria-label="Nome do bloco" style={{width:130}} value={blockName} onChange={e=>setBlockName(e.target.value)}/></label>
        <label>Escala <input aria-label="Escala do bloco" style={{width:75}} value={scale} onChange={e=>setScale(e.target.value)}/></label>
        <label>Ângulo ° <input aria-label="Rotação do bloco" style={{width:75}} value={angle} onChange={e=>setAngle(e.target.value)}/></label>
        <button disabled={!ready||busy||!blockName.trim()} onClick={insert}>INSERT</button>
      </div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
        <label>Nome do DXF <input aria-label="Nome do DXF" value={exportName} onChange={e=>setExportName(e.target.value)}/></label>
        <button disabled={!ready||busy} onClick={exportBlock}>WBLOCK · Guardar na biblioteca</button>
      </div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:8}}>
        <label>Linhas <input aria-label="Linhas MINSERT" style={{width:60}} value={rows} onChange={e=>setRows(e.target.value)}/></label>
        <label>Colunas <input aria-label="Colunas MINSERT" style={{width:60}} value={cols} onChange={e=>setCols(e.target.value)}/></label>
        <label>Passo X <input aria-label="Passo X MINSERT" style={{width:65}} value={colGap} onChange={e=>setColGap(e.target.value)}/></label>
        <label>Passo Y <input aria-label="Passo Y MINSERT" style={{width:65}} value={rowGap} onChange={e=>setRowGap(e.target.value)}/></label>
        <button disabled={!ready||busy||!blockName.trim()} onClick={arrayInsert}>MINSERT · Repetir</button>
      </div>
      <small>Atualize a lista após mudar de desenho. Para importar uma definição de uma biblioteca DXF, abra o ficheiro, escolha o bloco, copie a definição e mude para o destino. A extração cria uma cópia temporária. Confirme as unidades e possíveis conflitos de nomes. MINSERT usa os eixos locais do bloco rodado.</small>
      <small>WBLOCK Web: exporta a seleção através de um novo desenho; não apaga os objetos originais. O novo separador permanece aberto.</small>
      <small>Coordenadas e ponto base nas unidades do desenho. Confirme a compatibilidade das unidades entre origem e destino. Os objetos selecionados tornam-se um bloco editável; a fidelidade de blocos dinâmicos e atributos requer validação.</small>
    </div>}
    {lispOpen&&<div style={{padding:8,maxHeight:'32vh',overflow:'auto'}}>
      <b>Rotinas AutoLISP · experimental</b>
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        <button onClick={()=>lispInput.current?.click()} disabled={busy}>Escolher LSP</button>
        <input hidden ref={lispInput} type="file" accept=".lsp" onChange={async e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(!f)return;try{if(!/\.lsp$/i.test(f.name)||f.size>256*1024)throw new Error('Use um LSP até 256 KB.');setRoutine({name:f.name,text:await f.text()});setRoutineOutput('')}catch(err){setMessage(String(err))}}}/>
        <button onClick={()=>{setRoutine({name:'RJP_TESTE.lsp',text:'(defun c:RJPTESTE () (princ (+ 2 3)) (princ))'});setRoutineOutput('')}}>Rotina de teste RJP</button>
        <button disabled={!ready||busy||!routine} onClick={loadRoutine}>APPLOAD</button>
        <button disabled={busy||!routine} onClick={()=>{if(!routine)return;const found=savedRoutines.find(r=>r.name===routine.name);if(found&&!confirm('Substituir a rotina guardada?'))return;storeRoutines([...savedRoutines.filter(r=>r.name!==routine.name),routine])}}>Guardar LSP</button>
        <select aria-label="Rotinas guardadas" value={savedRoutines.some(r=>r.name===routine?.name)?routine?.name:''} onChange={e=>{const r=savedRoutines.find(x=>x.name===e.target.value);if(r){setRoutine(r);setRoutineOutput('')}}}><option value="">Rotinas guardadas</option>{savedRoutines.map(r=><option key={r.name} value={r.name}>{r.name}</option>)}</select>
        <button disabled={busy||!routine||!savedRoutines.some(r=>r.name===routine.name)} onClick={()=>{if(routine&&confirm('Remover rotina da biblioteca?'))storeRoutines(savedRoutines.filter(r=>r.name!==routine.name))}}>Remover LSP</button>
      </div>
      {routine&&<><b>{routine.name}</b><pre style={{whiteSpace:'pre-wrap',maxHeight:100,overflow:'auto'}}>{routine.text}</pre></>}
      {routineOutput&&<pre style={{whiteSpace:'pre-wrap'}}>{routineOutput}</pre>}
      <small>Execute os comandos carregados na linha de comandos CAD. A compatibilidade AutoLISP é parcial; rotinas ActiveX/VLA de AutoCAD Windows não são consideradas compatíveis com o browser.</small>
    </div>}
    {help&&<div style={{padding:12,maxHeight:'40vh',overflow:'auto',fontSize:14}}>
      <strong>PAN e zoom</strong>
      <p>Use PAN ou as setas de deslocação, +/− e Enquadrar. Na área CAD, use o botão central e a roda do rato. Os gestos táteis ainda necessitam de validação em Android.</p>
      {groups.map(([group,commands])=><p key={group}><b>{group}:</b> {commands}</p>)}
      <p>Guarde os desenhos CAD antes de atualizar. A transferência automática para BIM/3D ainda não está implementada; utilize DXF como formato de intercâmbio. Trabalhe sobre cópias.</p>
    </div>}
    <iframe ref={frame} title="CADCraft 2D" src={src} referrerPolicy="no-referrer" style={{border:0,width:'100%',flex:'1 1 0',minHeight:0,background:'#151b23'}}/>
  </div>
}
