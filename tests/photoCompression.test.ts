import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compressOperationalPhoto,OPERATIONAL_IMAGE_MAX_EDGE,shouldCompressOperationalPhoto} from '../src/lib/photoCompression.ts';

test('somente imagens de checklist e ocorrência devem ser comprimidas', () => {
  assert.equal(shouldCompressOperationalPhoto('anomalies'), true);
  assert.equal(shouldCompressOperationalPhoto('occurrences'), true);
  assert.equal(shouldCompressOperationalPhoto('equipment'), false);
});

test('fotografia operacional vira WebP se o resultado for menor e sem corte', async () => {
  const original = new File([new Uint8Array(3000)], 'anomalia.jpg', {type:'image/jpeg'});
  const prevBitmap = globalThis.createImageBitmap;
  const prevDocument = globalThis.document;
  let drawn: number[] = [];
  let didClose = false;
  try {
    globalThis.createImageBitmap = (async () => ({width:4000,height:2000,close(){didClose=true;}})) as typeof createImageBitmap;
    globalThis.document = ({createElement: () => ({width:0,height:0,getContext:()=>({imageSmoothingEnabled:false,imageSmoothingQuality:'low',drawImage:(_src:unknown,x:number,y:number,w:number,h:number)=>{drawn=[x,y,w,h];}}),toBlob:(cb:(b:Blob)=>void)=>cb(new Blob([new Uint8Array(400)],{type:'image/webp'}))})}) as unknown as Document;
    const result=await compressOperationalPhoto(original);
    assert.equal(result.type, 'image/webp');
    assert.equal(result.name, 'anomalia.webp');
    assert.equal(result.size,400);
    assert.deepEqual(drawn,[0,0,OPERATIONAL_IMAGE_MAX_EDGE,800]);
    assert.equal(didClose,true);
  } finally {
    globalThis.createImageBitmap=prevBitmap;
    globalThis.document=prevDocument;
  }
});

test('mantém arquivo original se a conversão não economizar espaço', async () => {
  const original = new File([new Uint8Array(200)], 'ocorrencia.png', {type:'image/png'});
  const prevBitmap=globalThis.createImageBitmap, prevDocument=globalThis.document;
  try {
    globalThis.createImageBitmap=(async()=>({width:800,height:600,close(){}})) as typeof createImageBitmap;
    globalThis.document=({createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:(cb:(b:Blob)=>void)=>cb(new Blob([new Uint8Array(500)],{type:'image/webp'}))})}) as unknown as Document;
    assert.equal(await compressOperationalPhoto(original), original);
  } finally {globalThis.createImageBitmap=prevBitmap;globalThis.document=prevDocument;}
});

test('mantém original caso WebP não seja suportado', async()=>{
  const original=new File([new Uint8Array(150)],'foto.jpg',{type:'image/jpeg'});
  const prevBitmap=globalThis.createImageBitmap,prevDocument=globalThis.document;
  try {
    globalThis.createImageBitmap=(async()=>({width:500,height:300,close(){}})) as typeof createImageBitmap;
    globalThis.document=({createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:(cb:(b:Blob)=>void)=>cb(new Blob([new Uint8Array(50)],{type:'image/png'}))})}) as unknown as Document;
    assert.equal(await compressOperationalPhoto(original),original);
  } finally {globalThis.createImageBitmap=prevBitmap;globalThis.document=prevDocument;}
});
