import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/screens/Operations.tsx',import.meta.url),'utf8');
const stop=src.slice(src.indexOf('export function StopsScreen'),src.indexOf('export function OccurrencesScreen'));
const occurrence=src.slice(src.indexOf('export function OccurrencesScreen'));
test('formulário de parada não possui checkbox redundante de pendência',()=>{
  assert.doesNotMatch(stop,/Gerar pendência para o próximo turno/);
  assert.doesNotMatch(stop,/setPending\(/);
  assert.match(stop,/Serviço realizado \/ observações \(opcional\)/);
  assert.match(stop,/QuickStopPending stop=\{s\}/);
});
test('editar parada preserva estado e descrição de pendência',()=>{
  const save=stop.slice(stop.indexOf('async function save()'),stop.indexOf('function editRecord'));
  assert.doesNotMatch(save,/generate_pending\s*:/);
  assert.doesNotMatch(save,/pending_details\s*:/);
  assert.match(save,/supabase\.from\('downtime_records'\)\.update\(values\)/);
});
test('Ocorrências só registram regulagem, sem gerar novas pendências',()=>{
  assert.doesNotMatch(occurrence,/Gerar pendência para o próximo turno/);
  assert.doesNotMatch(occurrence,/generate_pending:pending/);
  assert.match(occurrence,/edit\?\.category\?\?OCCURRENCE_CATEGORIES\[0\]/);
});
