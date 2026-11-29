import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getCurrentShiftKey} from '../src/lib/time.ts';

const sql=readFileSync(new URL('../supabase/migrations/202611290004_shift_window_lock.sql',import.meta.url),'utf8');
const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
const handover=readFileSync(new URL('../src/screens/Handover.tsx',import.meta.url),'utf8');

test('às 19:00 pontualmente o turno diurno já terminou (São Paulo)',()=>{
 assert.deepEqual(getCurrentShiftKey(new Date('2026-11-28T21:59:59Z')),{date:'2026-11-28',kind:'diurno'});
 assert.deepEqual(getCurrentShiftKey(new Date('2026-11-28T22:00:00Z')),{date:'2026-11-28',kind:'noturno'});
});
test('às 07:00 pontualmente o noturno anterior fica somente leitura',()=>{
 assert.deepEqual(getCurrentShiftKey(new Date('2026-11-29T09:59:59Z')),{date:'2026-11-28',kind:'noturno'});
 assert.deepEqual(getCurrentShiftKey(new Date('2026-11-29T10:00:00Z')),{date:'2026-11-29',kind:'diurno'});
});
test('o SQL protege nove tabelas nas três operações sem apagar dados',()=>{
 const tables=['module_states','checklist_responses','module_notes','hourmeter_readings','production_records','downtime_records','occurrences','issues','handover_notes'];
 for(const table of tables)assert.ok(sql.includes(`'${table}'`),table);
 assert.match(sql,/BEFORE INSERT OR UPDATE OR DELETE/);
 assert.match(sql,/public\.can_edit_shift\(v_shift\)/);
 assert.doesNotMatch(sql,/\bTRUNCATE\b/);
});
test('consulta de histórico permanece e janela de gravação usa hora do banco',()=>{
 assert.match(sql,/clock_timestamp\(\) AT TIME ZONE 'America\/Sao_Paulo'/);
 assert.match(sql,/public\.is_current_shift\(p_id\)/);
 assert.match(sql,/public\.can_edit_shift\(p_shift_id\)/);
 assert.match(app,/const canClose=canEdit&&hasContributed/);
 assert.match(app,/readonly-shift-banner/);
 assert.match(app,/setInterval\(\(\)=>setClockNow\(new Date\(\)\),5000\)/);
 assert.doesNotMatch(handover,/Justificativa do encerramento tardio/);
});
