import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('src/App.tsx');
const ops=read('src/screens/Operations.tsx');
const occ=ops.slice(ops.indexOf('export function OccurrencesScreen'));
const catalog=read('src/lib/catalog.ts');

test('as tres abas Produção, Paradas e Ocorrências permanecem visiveis',()=>{
 for(const tab of ["['production','Produção'", "['stops','Paradas'", "['occurrences','Ocorrências'"]) assert.ok(app.includes(tab));
});
test('somente categoria Regulagem é oferecida para novas ocorrências',()=>{
 assert.match(catalog,/OCCURRENCE_CATEGORIES=\['Regulagem'\]/);
 assert.match(occ,/edit\?\.category\?\?OCCURRENCE_CATEGORIES\[0\]/);
 assert.match(occ,/readOnly/);
});
test('a caixa gerar pendência some, sem cancelar pendencias antigas ao editar',()=>{
 assert.doesNotMatch(occ,/Gerar pendência para o próximo turno|setPending\(/);
 assert.doesNotMatch(occ,/generate_pending\s*:/);
 assert.match(occ,/supabase\.from\('occurrences'\)\.update\(values\)/);
 assert.match(occ,/supabase\.from\('occurrences'\)\.insert\(/);
});
test('fotografia e compressão opcional continuam nas ocorrências',()=>{
 assert.match(occ,/uploadPhoto\(photo,'occurrences',\{compress:compressPhoto\}\)/);
 assert.match(occ,/Comprimir foto para economizar espaço/);
});
