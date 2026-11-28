import {createClient} from '@supabase/supabase-js';
import {preparePhotoForUpload} from './photoCompression';
export const URL=import.meta.env.VITE_SUPABASE_URL?.trim()||'';
export const KEY=import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()||'';
export const CONFIGURED=Boolean(URL.startsWith('https://')&&KEY&& !URL.includes('SEU-PROJETO')&&!KEY.includes('COLE_A_'));
export const supabase=createClient(URL||'https://placeholder.supabase.co',KEY||'placeholder',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
export async function authAction(payload:Record<string,unknown>,accessToken?:string){
  const response=await fetch(`${URL}/functions/v1/operator-auth`,{
   method:'POST',headers:{'Content-Type':'application/json','apikey':KEY,...(accessToken?{'Authorization':`Bearer ${accessToken}`}:{})},body:JSON.stringify(payload)
  });
  const data=await response.json().catch(()=>({error:'Falha de comunicação'}));
  if(!response.ok)throw new Error(data.error||'Não foi possível concluir a operação.');
  return data;
}
export async function uploadPhoto(file:File, folder:'anomalies'|'occurrences'|'equipment', options:{compress?:boolean}={}){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use JPEG, PNG ou WebP.');
  // Por padrão, as fotos operacionais são comprimidas. O operador pode optar pelo original.
  // Fotografias oficiais dos equipamentos nunca são comprimidas.
  const uploadFile=await preparePhotoForUpload(file,folder,options.compress!==false);
  if(uploadFile.size>10*1024*1024) throw new Error('A imagem enviada deve ter no máximo 10 MB. Ative a compressão ou selecione uma foto menor.');
  const ext=uploadFile.type==='image/png'?'png':uploadFile.type==='image/webp'?'webp':'jpg';
  const path=`${folder}/${crypto.randomUUID()}.${ext}`;
  const {error}=await supabase.storage.from('plant-photos').upload(path,uploadFile,{contentType:uploadFile.type,upsert:false});
  if(error)throw error;
  return path;
}
export async function getPhotoUrl(path:string){
  const {data,error}=await supabase.storage.from('plant-photos').createSignedUrl(path,3600);
  if(error)throw error;
  return data.signedUrl;
}
export {niceError} from './errorMessages';
