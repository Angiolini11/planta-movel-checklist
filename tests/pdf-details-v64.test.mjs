import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';

const here=dirname(fileURLToPath(import.meta.url));
const pdf=readFileSync(resolve(here,'../src/lib/pdf.ts'),'utf8');
const ops=readFileSync(resolve(here,'../src/screens/Operations.tsx'),'utf8');

test('PDF apresenta horários de início e término de cada parada',()=>{
 assert.match(pdf,/section\('Paradas e manutenções'\)/);
 assert.match(pdf,/\['Início','Término'/);
 assert.match(pdf,/formatWhen\(s\.starts_at\)/);
 assert.match(pdf,/formatWhen\(s\.ends_at\)/);
});

test('PDF apresenta motivo, duração e observações completas das paradas',()=>{
 assert.match(pdf,/s\.reason/);
 assert.match(pdf,/displayDuration\(durationMins\(s\.starts_at,s\.ends_at\)\)/);
 assert.match(pdf,/s\.notes\?\.trim\(\)/);
 assert.doesNotMatch(pdf,/cut\(s\.notes/);
});

test('PDF mostra todos os registros ativos de paradas, inclusive os com pendência aberta',()=>{
 assert.match(pdf,/const stops=\[\.\.\.data\.stops\]/);
 assert.doesNotMatch(pdf,/stops\.slice\(/);
});

test('PDF apresenta horário, categoria e descrição integral de ocorrências',()=>{
 assert.match(pdf,/section\('Ocorrências'\)/);
 assert.match(pdf,/formatWhen\(o\.happened_at\)/);
 assert.match(pdf,/o\.category,o\.description/);
 assert.doesNotMatch(pdf,/occurrences\.slice\(/);
});

test('formulário de parada esclarece que observações descrevem serviço realizado',()=>{
 assert.match(ops,/Serviço realizado \/ observações \(opcional\)/);
});
