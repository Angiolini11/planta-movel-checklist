import {useEffect,useState} from 'react';
import {AlertTriangle,ArrowLeft,ArrowRight,CheckCircle2,ClipboardCheck,FileClock,Info,Plus,Save,ShieldAlert,Timer,Upload} from 'lucide-react';
import {ANSWERS,CONDITIONS,MODULES,QUESTIONS,type ModuleCode} from '../lib/catalog';
import {niceError,supabase,uploadPhoto} from '../lib/supabase';
import {Panel,Pill,Photo,Stamp,Empty,Button} from '../components/Shared';
import {formatWhen} from '../lib/time';
import {getPendingIndexes,validateChecklistDraft} from '../lib/checklistDraft';
import type {ScreenProps} from './common';
import type {Hourmeter,ModuleNote} from '../lib/types';
import {annulRecord,RecordControls} from '../components/RecordControls';

export function moduleProgress(code:ModuleCode,data:ScreenProps['data']){
 const state=data.states.find(s=>s.module_code===code);
 const indexes=state&&state.condition!=='em_operacao'?[1,2,8]:[1,2,3,4,5,6,7,8];
 const done=indexes.filter(i=>data.answers.some(a=>a.module_code===code&&a.item_index===i)).length;
 const open=data.issues.filter(i=>i.module_code===code&&i.status!=='resolvida').length;
 return {done,total:indexes.length,open,state};
}
export function ModulesGrid({data,onOpen,images}:{data:ScreenProps['data'];onOpen:(code:ModuleCode)=>void;images:Record<string,string>}){
 return <div className="module-grid">{MODULES.map(m=>{
  const progress=moduleProgress(m.code,data);const pct=Math.round(progress.done/progress.total*100);
  return <button key={m.code} className="module-card" onClick={()=>onOpen(m.code)}>
   <div className="module-photo"><img src={images[m.code]||`${import.meta.env.BASE_URL}${m.image}`} alt={`Imagem do equipamento ${m.code}`}/><span className="code-label">{m.code}</span></div>
   <div className="module-card-body"><div className="module-top"><div><span className="eyebrow">MÓDULO {m.code}</span><h3>{m.title}</h3></div><ArrowRight size={19}/></div>
    <div className="module-card-row"><Pill text={progress.state?CONDITIONS.find(x=>x.value===progress.state?.condition)?.label||'—':'Condição não definida'} kind={progress.state?.condition==='em_operacao'?'good':'neutral'}/>
    {progress.open>0&&<span className="issue-count"><AlertTriangle size={13}/>{progress.open}</span>}</div>
    <div className="progress-label"><span>Checklist</span><strong>{progress.done}/{progress.total}</strong></div><div className="progress-track"><div style={{width:`${pct}%`}}/></div>
    <div className="module-bottom">Abrir checklist <ArrowRight size={15}/></div>
   </div></button>;
 })}</div>;
}

type Draft={status:string;detail:string;photo:File|null;compressPhoto:boolean;baseRevision:number|null};
export function ModuleScreen({code,images,...props}:ScreenProps&{code:ModuleCode;images:Record<string,string>}){
 const {shift,data,canEdit,busy,action,navigate}=props;
 const m=MODULES.find(x=>x.code===code)!;
 const state=data.states.find(x=>x.module_code===code);
 const [condition,setCondition]=useState(state?.condition||'');
 const [conditionReason,setConditionReason]=useState(state?.reason||'');
 const [conditionEdited,setConditionEdited]=useState(false);
 const [conditionBaseRevision,setConditionBaseRevision]=useState<number|null>(null);
 const [drafts,setDrafts]=useState<Record<number,Draft>>({});
 const [saveMessage,setSaveMessage]=useState('');
 const [note,setNote]=useState('');
 const [editNote,setEditNote]=useState<ModuleNote|null>(null);
 const [editMeter,setEditMeter]=useState<Hourmeter|null>(null);
 const [meterType,setMeterType]=useState<'inicial'|'final'>('inicial');
 const [meterValue,setMeterValue]=useState('');
 useEffect(()=>{setCondition(state?.condition||'');setConditionReason(state?.reason||'');setConditionEdited(false);setConditionBaseRevision(null);setDrafts({});setSaveMessage('');setNote('');setEditMeter(null);setEditNote(null);},[code,shift.id]);
 useEffect(()=>{if(!conditionEdited){setCondition(state?.condition||'');setConditionReason(state?.reason||'');}},[state?.revision,state?.id,state?.condition,state?.reason,conditionEdited]);
 function changeConditionDraft(field:'condition'|'reason',value:string){
  if(!conditionEdited){setConditionBaseRevision(state?.revision??null);setConditionEdited(true);}
  if(field==='condition')setCondition(value);else setConditionReason(value);
 }
 const applicable=state&&state.condition!=='em_operacao'?[1,2,8]:[1,2,3,4,5,6,7,8];
 const responses=data.answers.filter(r=>r.module_code===code);
 const answered=applicable.filter(n=>responses.some(r=>r.item_index===n)).length;
 const progress=moduleProgress(code,data);
 const pendingIndexes=getPendingIndexes(drafts,applicable);
 const previewed=applicable.filter(i=>drafts[i]?.status||responses.some(r=>r.item_index===i)).length;
 const invalidDrafts=pendingIndexes.filter(i=>validateChecklistDraft(drafts[i].status,drafts[i].detail));
 const meters=data.meters.filter(r=>r.module_code===code).sort((a,b)=>b.created_at.localeCompare(a.created_at));
 const initial=meters.find(x=>x.reading_type==='inicial');const final=meters.find(x=>x.reading_type==='final');
 const diff=initial&&final?Number(final.value)-Number(initial.value):null;
 function edit(index:number,partial:Partial<Draft>){
  setSaveMessage('');
  const existing=responses.find(r=>r.item_index===index);
  setDrafts(old=>{
   const current:Draft=old[index]??{
    status:existing?.status||'',
    detail:existing?.detail||'',
    photo:null,
    compressPhoto:true,
    baseRevision:existing?.revision??null
   };
   return {...old,[index]:{...current,...partial}};
  });
 }
 async function saveCondition(){
  if(!condition) return;
  if(condition!=='em_operacao'&&conditionReason.trim().length<3)return;
  const okay=await action(async()=>{
    if((state?.revision??null)!==conditionBaseRevision)throw new Error('Outro operador mudou a condição do equipamento. Confira os dados atualizados antes de repetir.');
    const values={condition,reason:condition==='em_operacao'?null:conditionReason.trim()};
    if(state){const {data:updated,error}=await supabase.from('module_states').update(values).eq('id',state.id).eq('revision',state.revision).select('id');if(error)throw error;if(!updated?.length)throw new Error('Outro operador modificou essa condição. Atualize e confira antes de salvar.');}
    else{const {error}=await supabase.from('module_states').insert({...values,shift_id:shift.id,module_code:code});if(error)throw error;}
  },'Condição do equipamento atualizada.');
  if(okay){setConditionEdited(false);setConditionBaseRevision(null);}
 }
 async function saveChecklist(){
  if(!canEdit||!state||busy||!pendingIndexes.length)return;
  const invalidIndex=pendingIndexes.find(i=>validateChecklistDraft(drafts[i].status,drafts[i].detail));
  if(invalidIndex!==undefined){
   setSaveMessage(`Complete a descrição ou justificativa do item ${String(invalidIndex).padStart(2,'0')} antes de salvar.`);
   document.getElementById(`check-item-${code}-${invalidIndex}`)?.scrollIntoView({behavior:'smooth',block:'center'});
   return;
  }
  setSaveMessage('');
  const total=pendingIndexes.length;
  const okay=await action(async()=>{
   // Grava apenas as respostas alteradas. O progresso só aumenta depois da confirmação do banco.
   for(const index of pendingIndexes){
    const draft=drafts[index];
    const old=responses.find(r=>r.item_index===index);
    if((old?.revision??null)!==draft.baseRevision){
     throw new Error(`Item ${index}: outra pessoa alterou esta resposta. Confira os dados atualizados antes de salvar.`);
    }
    try{
     const path=draft.status==='anomalia'
      ? (draft.photo?await uploadPhoto(draft.photo,'anomalies',{compress:draft.compressPhoto}):(old?.status==='anomalia'?old.photo_path:null))
      :null;
     const values={status:draft.status,detail:draft.status==='conforme'?null:draft.detail.trim(),photo_path:path};
     if(old){
      const {data:updated,error}=await supabase.from('checklist_responses').update(values)
       .eq('id',old.id).eq('revision',draft.baseRevision).select('id');
      if(error)throw error;
      if(!updated?.length)throw new Error('a resposta foi alterada por outro operador. Atualize e confira.');
     }else{
      const {error}=await supabase.from('checklist_responses').insert({...values,shift_id:shift.id,module_code:code,item_index:index});
      if(error)throw error;
     }
     // Se outra seleção tiver sido feita durante a operação, não apaga o novo rascunho.
     setDrafts(prev=>{
      if(prev[index]!==draft)return prev;
      const next={...prev};delete next[index];return next;
     });
    }catch(error){
     // PostgrestError pode ser um objeto simples: String(error) mostraria [object Object].
     console.error(`[Checklist ${code}] Falha ao salvar item ${index}`, error);
     throw new Error(`Falha ao salvar o item ${String(index).padStart(2,'0')}: ${niceError(error)}. As respostas gravadas anteriormente foram mantidas.`);
    }
   }
  },`${total} ${total===1?'resposta salva':'respostas salvas'} no Supabase.`);
  if(okay)setSaveMessage('Gravação concluída. Confira o progresso; se não atualizar, use o botão Atualizar no cabeçalho.');
  else setSaveMessage('Não foi possível confirmar todas as respostas. Confira a mensagem de erro e o progresso atualizado; itens já gravados foram preservados.');
 }
 async function saveMeter(){
  const parsed=Number(meterValue.replace(',','.'));
  if(!meterValue.trim()||!Number.isFinite(parsed)||parsed<0)return;
  if(meterType==='final'&&initial&&parsed<Number(initial.value))return;
  if(meterType==='inicial'&&final&&Number(final.value)<parsed)return;
  const ok=await action(async()=>{
   if(editMeter){const {data:updated,error}=await supabase.from('hourmeter_readings').update({value:parsed}).eq('id',editMeter.id).eq('revision',editMeter.revision).select('id');if(error)throw error;if(!updated?.length)throw new Error('Horímetro alterado por outro operador. Atualize antes de editar.');}
   else{const {error}=await supabase.from('hourmeter_readings').insert({shift_id:shift.id,module_code:code,reading_type:meterType,value:parsed});if(error)throw error;}
  },editMeter?'Leitura corrigida.':'Leitura registrada.');
  if(ok){setMeterValue('');setEditMeter(null);}
 }
 async function saveNote(){
  if(note.trim().length<3)return;
  const ok=await action(async()=>{
   if(editNote){const {data:updated,error}=await supabase.from('module_notes').update({body:note.trim()}).eq('id',editNote.id).eq('revision',editNote.revision).select('id');if(error)throw error;if(!updated?.length)throw new Error('Observação alterada por outra pessoa. Atualize antes de editar.');}
   else{const {error}=await supabase.from('module_notes').insert({shift_id:shift.id,module_code:code,body:note.trim()});if(error)throw error;}
  },editNote?'Observação editada.':'Observação adicionada.');
  if(ok){setNote('');setEditNote(null);}
 }
 return <div className="page-stack">
  <button className="back-link" onClick={()=>navigate('modules')}><ArrowLeft size={16}/> Voltar aos módulos</button>
  <div className="module-detail-hero"><img src={images[code]||`${import.meta.env.BASE_URL}${m.image}`} alt={m.title}/><div><span className="eyebrow">CHECKLIST DE EQUIPAMENTO</span><h1>{code}</h1><p>{m.title}</p><div className="detail-hero-pills"><Pill text={`${answered}/${applicable.length} verificados`} kind={answered===applicable.length?'good':'neutral'}/>{progress.open>0&&<Pill text={`${progress.open} pendência(s)`} kind="bad"/>}</div></div></div>
  <Panel title="Condição do módulo" sub="Defina antes de preencher. A situação atual será exibida para a equipe.">
   <div className="form-grid"><label>Condição operacional<select value={condition} disabled={!canEdit||busy} onChange={e=>changeConditionDraft('condition',e.target.value)}><option value="">Selecione a condição</option>{CONDITIONS.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}</select></label>
   {condition&&condition!=='em_operacao'&&<label>Justificativa obrigatória<input value={conditionReason} onChange={e=>changeConditionDraft('reason',e.target.value)} placeholder="Explique a condição do equipamento" disabled={!canEdit}/></label>}</div>
   {canEdit&&<Button onClick={saveCondition} disabled={busy||!conditionEdited||!condition||(condition!=='em_operacao'&&conditionReason.trim().length<3)} variant="secondary"><Save size={16}/> Salvar condição</Button>}
   {state&&<div className="tiny-separator"><Stamp name={state.updated_by_name} date={state.updated_at}/></div>}
   {state&&state.condition!=='em_operacao'&&<p className="info-line"><Info size={16}/> Checklist adaptado. As verificações de segurança aplicáveis continuam visíveis. Caso o módulo volte a operar, registre a mudança e faça as verificações exigidas antes do uso.</p>}
  </Panel>
  <Panel title="Inspeção do módulo" sub="Marque as respostas e clique em Salvar checklist ao final. O progresso mostra somente o que foi gravado no Supabase." aside={<strong className="counter">{answered}/{applicable.length}</strong>}>
   <div className="progress-track large"><div style={{width:`${Math.round(answered/applicable.length*100)}%`}}/></div>
   {!state&&<p className="info-line"><ShieldAlert size={16}/> Registre a condição do equipamento para ajustar as verificações aplicáveis.</p>}
   {!canEdit&&<p className="checklist-save-hint"><ShieldAlert size={16}/> Este checklist está em modo de consulta. Para registrar respostas, abra o turno atual e confirme que ele está aberto e que você participa dele.</p>}
   {canEdit&&<p className="checklist-save-hint"><Info size={16}/> Selecionadas: {previewed}/{applicable.length} · Gravadas: {answered}/{applicable.length}. As escolhas só serão compartilhadas depois de clicar em <strong>Salvar checklist</strong>.</p>}
   <div className="question-list">{QUESTIONS[code].filter((_,i)=>applicable.includes(i+1)).map((q,j)=>{
    const i=QUESTIONS[code].indexOf(q)+1;
    const saved=responses.find(a=>a.item_index===i);
    const d=drafts[i];const val=d?.status??saved?.status??'';const detail=d?.detail??saved?.detail??'';
    return <article id={`check-item-${code}-${i}`} key={i} className={`question-card ${val==='anomalia'?'question-alert':''}`}>
     <div className="question-head"><span className="question-number">{String(i).padStart(2,'0')}</span><div className="question-title"><h3>{q.title}</h3><details className="tip"><summary><Info size={14}/> O que verificar</summary><p>{q.help}</p></details></div>{d?.status?<span className="answer-pending">Não salvo</span>:saved&&<CheckCircle2 className="saved-icon" size={17}/>}</div>
     <div className="answer-grid">{ANSWERS.map(opt=><button key={opt.value} type="button" disabled={!canEdit||busy||!state} className={`answer-btn answer-${opt.value} ${val===opt.value?'selected':''}`} onClick={()=>{
       const base=d?.baseRevision??saved?.revision??null;
       edit(i,{status:opt.value,baseRevision:base});
       // Não salvar automaticamente: respostas serão confirmadas pelo botão final.
     }}>{opt.label}</button>)}</div>
     {val&&val!=='conforme'&&<div className="answer-detail"><label>{val==='anomalia'?'Descrição obrigatória da anomalia':'Justificativa obrigatória'}<textarea rows={2} disabled={!canEdit} placeholder="Descreva de forma objetiva..." value={detail} onChange={e=>edit(i,{detail:e.target.value})}/></label>
      {val==='anomalia'&&<><label className="file-label"><Upload size={15}/> {d?.photo?.name||'Adicionar fotografia (opcional)'}<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={!canEdit} onChange={e=>edit(i,{photo:e.target.files?.[0]||null})}/></label>{d?.photo&&<label className="check-inline"><input type="checkbox" checked={d.compressPhoto} disabled={!canEdit||busy} onChange={e=>edit(i,{compressPhoto:e.target.checked})}/> Comprimir foto para economizar espaço (recomendado)</label>}{saved?.photo_path&&<Photo path={saved.photo_path} small/>}</>}
      {d?.status&&detail.trim().length<3&&<span className="checklist-field-warning">Preencha ao menos 3 caracteres para salvar este item.</span>}</div>}
     {saved&&!d&&<div className="question-foot"><Stamp date={saved.updated_at}/>{saved.revision>1&&<span className="edit-flag">Editado</span>}{canEdit&&<button type="button" className="small-link" onClick={()=>{void annulRecord('checklist_responses',saved.id,saved.revision,action).then(ok=>{if(ok)setDrafts(old=>{const next={...old};delete next[i];return next;});});}}>Anular resposta</button>}</div>}
    </article>;
   })}</div>
   <div className="checklist-save-bar" role="status" aria-live="polite">
    <div className="checklist-save-summary">
     <strong>{pendingIndexes.length>0?`${pendingIndexes.length} ${pendingIndexes.length===1?'resposta aguardando':'respostas aguardando'} salvamento`:answered===applicable.length?'Checklist gravado':'Nenhuma alteração pendente'}</strong>
     <span>{answered}/{applicable.length} respostas confirmadas pelo Supabase{invalidDrafts.length>0?` · ${invalidDrafts.length} justificativa(s) incompleta(s)`:''}</span>
    </div>
    {canEdit&&<Button className="checklist-save-button" onClick={saveChecklist} disabled={busy||!state||pendingIndexes.length===0}>
     <Save size={17}/> {busy?'Salvando...':`Salvar checklist${pendingIndexes.length?` (${pendingIndexes.length})`:''}`}
    </Button>}
   </div>
   {saveMessage&&<p className="checklist-save-message">{saveMessage}</p>}
   <p className="safety-note"><ShieldAlert size={16}/> O checklist registra observações. Não significa liberação operacional nem substitui os procedimentos internos de segurança.</p>
  </Panel>
  <div className="two-col">
   <Panel title="Horímetros" sub="É possível corrigir ou anular leituras do turno ainda aberto.">
    <div className="meter-summary"><div><span>Inicial</span><strong>{initial?Number(initial.value).toLocaleString('pt-BR'):'—'}</strong></div><div><span>Final</span><strong>{final?Number(final.value).toLocaleString('pt-BR'):'—'}</strong></div><div><span>Diferença</span><strong className={diff!==null&&diff<0?'text-danger':''}>{diff===null?'—':diff<0?'Inválida':diff.toLocaleString('pt-BR',{maximumFractionDigits:2})+' h'}</strong></div></div>
    {canEdit&&<div className="meter-form"><label>Leitura<select disabled={!!editMeter} value={meterType} onChange={e=>setMeterType(e.target.value as 'inicial'|'final')}><option value="inicial">Inicial</option><option value="final">Final</option></select></label><label>Valor<input inputMode="decimal" placeholder="Ex.: 4580,5" value={meterValue} onChange={e=>setMeterValue(e.target.value)}/></label>
    <Button disabled={busy||!meterValue||!Number.isFinite(Number(meterValue.replace(',','.')))||Number(meterValue.replace(',','.'))<0} onClick={saveMeter}><Timer size={16}/> {editMeter?"Salvar edição":"Registrar"}</Button>{editMeter&&<Button variant="outline" onClick={()=>{setEditMeter(null);setMeterValue('');}}>Cancelar</Button>}</div>}
    {initial&&final&&diff!==null&&diff<0&&<p className="error-box">Horímetro final menor que o inicial. Confira as leituras.</p>}
    <div className="record-list compact">{meters.map(r=><div className="record" key={r.id}><div><strong>{r.reading_type==='inicial'?'Inicial':'Final'}: {Number(r.value).toLocaleString('pt-BR')}</strong><Stamp name={r.operator_name} date={r.created_at}/></div><RecordControls canEdit={canEdit} busy={busy} edited={r.edited} onEdit={()=>{setEditMeter(r);setMeterType(r.reading_type);setMeterValue(String(r.value));}} onAnnul={()=>{void annulRecord("hourmeter_readings",r.id,r.revision,action).then(ok=>{if(ok&&editMeter?.id===r.id){setEditMeter(null);setMeterValue('');}});}}/></div>)}</div>
   </Panel>
   <Panel title="Observações gerais" sub="Cada observação é independente e não substitui as anteriores.">
    {canEdit&&<div className="form-stack"><textarea rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="Observação opcional sobre este módulo..."/><Button disabled={busy||note.trim().length<3} onClick={saveNote}><Plus size={15}/> {editNote?"Salvar edição":"Adicionar observação"}</Button>{editNote&&<Button variant="outline" onClick={()=>{setEditNote(null);setNote('');}}>Cancelar</Button>}</div>}
    <div className="record-list">{data.moduleNotes.filter(n=>n.module_code===code).length?data.moduleNotes.filter(n=>n.module_code===code).map(n=><div className="record" key={n.id}><p>{n.body}</p><Stamp name={n.operator_name} date={n.created_at}/><RecordControls canEdit={canEdit} busy={busy} edited={n.edited} onEdit={()=>{setEditNote(n);setNote(n.body);}} onAnnul={()=>{void annulRecord("module_notes",n.id,n.revision,action).then(ok=>{if(ok&&editNote?.id===n.id){setEditNote(null);setNote('');}});}}/></div>):<Empty text="Nenhuma observação neste módulo."/>}</div>
   </Panel>
  </div>
  <Panel title="Pendências deste módulo" sub="Resolução exige descrição e permanece no histórico.">
   {data.issues.filter(i=>i.module_code===code).length?data.issues.filter(i=>i.module_code===code).map(i=><div className="record" key={i.id}><div className="record-top"><strong>Item {i.item_index} · {i.status==='resolvida'?'Resolvida':i.status==='aberta'?'Aberta':'Em acompanhamento'}</strong><Pill text={i.status.replaceAll('_',' ')} kind={i.status==='resolvida'?'good':'bad'}/></div><p>{i.description}</p><Stamp name={i.operator_name} date={i.created_at}/>{i.solution&&<p className="solution">Solução: {i.solution}</p>}</div>):<Empty text="Nenhuma anomalia registrada para este módulo."/>}
  </Panel>
  <div className="action-row"><Button variant="outline" onClick={()=>navigate('modules')}><ArrowLeft size={15}/> Voltar</Button><Button variant="secondary" onClick={()=>navigate('handover')}><FileClock size={16}/> Passagem de turno <ArrowRight size={15}/></Button></div>
 </div>;
}
