import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';

const here=dirname(fileURLToPath(import.meta.url));
const pdf=readFileSync(resolve(here,'../src/lib/pdf.ts'),'utf8');
const section=pdf.slice(pdf.indexOf("section('Pendências em aberto');"),pdf.indexOf("section('Passagem e encerramento');"));

test('inclui todas as pendências em aberto sem limite de sete',()=>{
  assert.match(section,/data\.issues\.filter\(i=>i\.status!=='resolvida'\)/);
  assert.match(section,/pending\.map\(/);
  assert.doesNotMatch(section,/pending\.slice\(/);
  assert.doesNotMatch(section,/pendências?\(s\) adicional/);
});

test('mostra a descrição integral sem truncar caracteres',()=>{
  assert.match(section,/i\.description\?\.trim\(\)/);
  assert.doesNotMatch(section,/cut\(/);
  assert.match(section,/\['Origem','Situação','Descrição completa'\]/);
});

test('seções usam tabela com quebra de linha e quebra de página',()=>{
  assert.match(pdf,/overflow:'linebreak'/);
  assert.match(pdf,/pageBreak:'auto',rowPageBreak:'auto'/);
  assert.match(pdf,/showHead:'everyPage'/);
});

test('outras seções detalhadas seguem disponíveis',()=>{
  assert.match(pdf,/section\('Paradas e manutenções'\)/);
  assert.match(pdf,/section\('Ocorrências'\)/);
  assert.match(pdf,/section\('Passagem e encerramento'\)/);
});
