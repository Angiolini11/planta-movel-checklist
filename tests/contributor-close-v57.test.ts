import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const sql=readFileSync(new URL('../supabase/migrations/202611290005_contributor_close.sql',import.meta.url),'utf8');
const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
const handover=readFileSync(new URL('../src/screens/Handover.tsx',import.meta.url),'utf8');
const types=readFileSync(new URL('../src/lib/types.ts',import.meta.url),'utf8');

test('somente quem registrou informacao pode fechar turno: banco e tela',()=>{
  assert.match(sql,/public\.can_edit_shift\(p_id\)/);
  assert.match(sql,/p\.operator_id=auth\.uid\(\) AND p\.has_activity/);
  assert.match(sql,/public\.can_close_shift\(p_shift_id\)/);
  assert.match(app,/p\.operator_id===profile\.id&&p\.has_activity===true/);
  assert.match(app,/const canClose=canEdit&&hasContributed/);
  assert.match(types,/has_activity:boolean/);
});

test('marcacao independe de autoria do registro: insert e update de 9 tabelas',()=>{
  for(const name of ['module_states','checklist_responses','module_notes','hourmeter_readings','production_records','downtime_records','occurrences','issues','handover_notes']){
    assert.ok(sql.includes(`'${name}'`),name);
  }
  assert.match(sql,/AFTER INSERT OR UPDATE ON public\.%I/);
  assert.match(sql,/SET has_activity=true/);
  assert.match(sql,/operator_id=auth\.uid\(\)/);
  assert.doesNotMatch(sql,/AFTER INSERT OR UPDATE OR DELETE/);
});

test('login sozinho nao basta; migracao preserva dados e turno expirado continua bloqueado',()=>{
  assert.match(handover,/Apenas acessar o sistema não habilita o encerramento/);
  assert.match(sql,/public\.can_edit_shift\(v_shift\)/);
  assert.match(sql,/Nao apaga cadastros, turnos nem registros/);
  assert.doesNotMatch(sql,/\bTRUNCATE\b|\bDROP TABLE\b/i);
  assert.match(sql,/REVOKE UPDATE ON TABLE public\.shift_participants/);
});
