import {useEffect,useState} from 'react';
import {ArrowRightLeft,Check,RotateCcw,X} from 'lucide-react';
import {Button,Pill} from './Shared';
import {supabase} from '../lib/supabase';
import type {Downtime,Issue} from '../lib/types';
import type {ScreenProps} from '../screens/common';

// A pendência é um dado separado da observação da parada.
// O banco cria / cancela a pendência vinculada ao mesmo registro.
export function QuickStopPending({stop,issue,canEdit,busy,action}:{
 stop:Downtime;issue?:Issue;canEdit:boolean;busy:boolean;action:ScreenProps['action'];
}){
 const [expanded,setExpanded]=useState(false);
 const [detail,setDetail]=useState('');
 const resolved=issue?.status==='resolvida';
 useEffect(()=>{setExpanded(false);setDetail('');},[stop.id,stop.generate_pending,stop.pending_details]);

 async function save(){
  const detailTrimmed=detail.trim();
  if(detailTrimmed.length<3||detailTrimmed.length>1000)return;
  const ok=await action(async()=>{
   const {data,error}=await supabase.from('downtime_records')
    .update({generate_pending:true,pending_details:detailTrimmed})
    .eq('id',stop.id).eq('revision',stop.revision).select('id');
   if(error)throw error;
   if(!data?.length)throw new Error('Essa parada foi alterada por outro operador. Atualize a página e confira antes de continuar.');
  },'Pendência registrada para o próximo turno.');
  if(ok){setExpanded(false);setDetail('');}
 }
 async function cancel(){
  if(!window.confirm('Retirar esta pendência? A parada continuará registrada normalmente.'))return;
  await action(async()=>{
   const {data,error}=await supabase.from('downtime_records')
    .update({generate_pending:false,pending_details:null})
    .eq('id',stop.id).eq('revision',stop.revision).select('id');
   if(error)throw error;
   if(!data?.length)throw new Error('Essa parada foi alterada por outro operador. Atualize a página antes de continuar.');
  },'Pendência retirada. A parada foi preservada.');
 }
 return <div className="stop-pending-action">
  {stop.generate_pending&&stop.pending_details&&<p className="stop-pending-description"><strong>Para o próximo turno:</strong> {stop.pending_details}</p>}
  {resolved&&<Pill text="Pendência concluída" kind="good"/>}
  {canEdit&&!resolved&&(
   stop.generate_pending
    ?<Button variant="outline" disabled={busy} onClick={()=>{void cancel();}}><RotateCcw size={15}/> Retirar pendência</Button>
    :expanded
     ?<div className="stop-pending-form">
       <label>O que ficou para o próximo turno?
        <textarea rows={3} maxLength={1000} value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Ex.: terminar a substituição dos grampos do QA452."/>
       </label>
       <div className="action-row">
        <Button disabled={busy||detail.trim().length<3} onClick={()=>{void save();}}><Check size={15}/> Salvar pendência</Button>
        <Button variant="outline" disabled={busy} onClick={()=>{setExpanded(false);setDetail('');}}><X size={15}/> Cancelar</Button>
       </div>
      </div>
     :<Button variant="outline" disabled={busy} onClick={()=>setExpanded(true)}><ArrowRightLeft size={15}/> Deixar pendente</Button>
  )}
 </div>;
}
