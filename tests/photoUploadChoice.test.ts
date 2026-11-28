import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preparePhotoForUpload} from '../src/lib/photoCompression.ts';

test('foto original é preservada quando o operador desmarca compressão', async()=>{
 const file=new File([new Uint8Array(600)],'original.jpg',{type:'image/jpeg'});
 const originalBitmap=globalThis.createImageBitmap;
 let calls=0;
 try{
  globalThis.createImageBitmap=(async()=>{calls++;throw new Error('não deve converter');}) as typeof createImageBitmap;
  assert.equal(await preparePhotoForUpload(file,'anomalies',false),file);
  assert.equal(await preparePhotoForUpload(file,'occurrences',false),file);
  assert.equal(await preparePhotoForUpload(file,'equipment',true),file);
  assert.equal(calls,0);
 }finally{globalThis.createImageBitmap=originalBitmap;}
});

test('compressão é ligada por padrão para fotos operacionais', async()=>{
 const file=new File([new Uint8Array(600)],'foto.jpg',{type:'image/jpeg'});
 const originalBitmap=globalThis.createImageBitmap,originalDocument=globalThis.document;
 let calls=0;
 try{
  globalThis.createImageBitmap=(async()=>{calls++;return {width:4000,height:2000,close(){}};}) as typeof createImageBitmap;
  globalThis.document=({createElement:()=>({width:0,height:0,getContext:()=>({drawImage(){}}),toBlob:(cb:(blob:Blob)=>void)=>cb(new Blob([new Uint8Array(250)],{type:'image/webp'}))})}) as unknown as Document;
  const result=await preparePhotoForUpload(file,'occurrences');
  assert.equal(result.size,250);
  assert.equal(result.type,'image/webp');
  assert.equal(calls,1);
 }finally{globalThis.createImageBitmap=originalBitmap;globalThis.document=originalDocument;}
});
