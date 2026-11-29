import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productionPeriodError,spInputToISO} from '../src/lib/time.ts';

const root=new URL('../',import.meta.url);
const sql=readFileSync(new URL('supabase/migrations/202611290009_shift_pending_updates.sql',root),'utf8');
const stops=readFileSync(new URL('src/screens/Operations.tsx',root),'utf8');
const handover=readFileSync(new URL('src/screens/Handover.tsx',root),'utf8');

test('turno diurno não admite parada com início anterior às 07h ou fim após 19h',()=>{
 const shift={shift_date:'2026-11-28',kind:'diurno'};
 assert.match(productionPeriodError(spInputToISO('2026-11-28T06:59'),null,shift)??'',/dentro do turno/);
 assert.equal(productionPeriodError(spInputToISO('2026-11-28T07:00'),spInputToISO('2026-11-28T19:00'),shift),null);
 assert.match(productionPeriodError(null,spInputToISO('2026-11-28T19:01'),shift)??'',/dentro do turno/);
});
test('turno noturno admite virada da meia-noite e rejeita a tarde do mesmo dia',()=>{
 const shift={shift_date:'2026-11-28',kind:'noturno'};
 assert.equal(productionPeriodError(spInputToISO('2026-11-28T19:05'),spInputToISO('2026-11-29T06:55'),shift),null);
 assert.match(productionPeriodError(spInputToISO('2026-11-28T14:00'),null,shift)??'',/dentro do turno/);
 assert.match(productionPeriodError(null,spInputToISO('2026-11-29T07:01'),shift)??'',/dentro do turno/);
});
test('validação de horários de parada existe no cliente e no banco',()=>{
 assert.match(stops,/const stopPeriodError=/);
 assert.match(stops,/disabled=\{busy\|\|!!stopPeriodError\|\|!reason\.trim\(\)\}/);
 assert.match(sql,/CREATE TRIGGER downtime_shift_period_validate/);
 assert.match(sql,/NEW\.starts_at<v_start OR NEW\.starts_at>v_end/);
 assert.match(sql,/NEW\.ends_at<v_start OR NEW\.ends_at>v_end/);
});
test('o turno seguinte pode atualizar situação e nota opcional, não a origem',()=>{
 assert.match(handover,/Informação adicional \(opcional\)/);
 assert.match(handover,/solution:updateNote\.trim\(\)\|\|null/);
 assert.doesNotMatch(handover,/solution:nextStatus==='resolvida'\?/);
 assert.match(sql,/to_jsonb\(NEW\)-'status'-'solution'/);
 assert.match(sql,/public\.is_on_active_shift\(\)/);
 assert.match(sql,/NEW\.solution:=NULLIF\(btrim\(NEW\.solution\),''\)/);
});
test('sem exclusão de dados e sem alterar a origem da pendência',()=>{
 assert.doesNotMatch(sql,/\bTRUNCATE\b|\bDROP TABLE\b|\bDELETE FROM\b/);
 assert.match(sql,/NEW\.description:=OLD\.description/);
 assert.match(handover,/Em outro turno, atualize somente a situação/);
});
