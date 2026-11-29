import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/screens/Operations.tsx',import.meta.url),'utf8');
const stop=src.slice(src.indexOf('export function StopsScreen'),src.indexOf('export function OccurrencesScreen'));
const occurrence=src.slice(src.indexOf('export function OccurrencesScreen'));
test('formulário de parada não possui checkbox redundante de pendência',()=>{
  assert.doesNotMatch(stop,/Gerar pendência para o próximo turno/);
  assert.doesNotMatch(stop,/setPending\(/);
  assert.match(stop,/Observações \(opcionais\)/);
  assert.match(stop,/QuickStopPending stop=\{s\}/);
});
test('editar parada preserva estado e descrição de pendência',()=>{
  const save=stop.slice(stop.indexOf('async function save()'),stop.indexOf('function editRecord'));
  assert.doesNotMatch(save,/generate_pending\s*:/);
  assert.doesNotMatch(save,/pending_details\s*:/);
  assert.match(save,/supabase\.from\('downtime_records'\)\.update\(values\)/);
});
test('opção de gerar pendência continua no formulário de ocorrências',()=>{
  assert.match(occurrence,/Gerar pendência para o próximo turno/);
  assert.match(occurrence,/generate_pending:pending/);
});
