import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const r=(name)=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const component=r('src/components/QuickStopPending.tsx');
const operations=r('src/screens/Operations.tsx');
const migration=r('supabase/migrations/202611290008_quick_stop_pending.sql');
test('botão de pendência aparece no próprio registro, sem abrir edição',()=>{
 assert.match(operations,/QuickStopPending stop=\{s\}/);
 assert.match(component,/Deixar pendente/);
 assert.match(component,/Salvar pendência/);
 assert.match(component,/O que ficou para o próximo turno/);
});
test('salvamento e cancelamento preservam observação original da parada',()=>{
 assert.match(component,/generate_pending:true,pending_details:detailTrimmed/);
 assert.match(component,/generate_pending:false,pending_details:null/);
 assert.doesNotMatch(component,/\.update\(\{[^}]*notes:/s);
 assert.match(component,/\.eq\('revision',stop.revision\)/);
});
test('pendência resolvida não permite cancelamento rápido',()=>{
 assert.match(component,/resolved=issue\?\.status==='resolvida'/);
 assert.match(component,/canEdit&&!resolved/);
});
test('migração reaproveita origin_id e previne anotação vazia',()=>{
 assert.match(migration,/ADD COLUMN IF NOT EXISTS pending_details/);
 assert.match(migration,/origin_id=v_source_id/);
 assert.match(migration,/NOT generate_pending/);
 assert.match(migration,/NEW\.pending_details/);
 assert.match(migration,/status='resolvida'/);
});
