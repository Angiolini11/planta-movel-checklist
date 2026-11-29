import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productionShiftBounds} from '../src/lib/time.ts';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const handover=read('src/screens/Handover.tsx');
const db=read('src/lib/data.ts');
const history=read('src/screens/History.tsx');
const migration=read('supabase/migrations/202611030002_pilot_edits.sql');

test('pendencias sao registradas na origem sem formulario duplicado na passagem',()=>{
 const ops=read('src/screens/Operations.tsx');
 const migration=read('supabase/migrations/202611290007_pending_stops.sql');
 const stops=ops.slice(ops.indexOf('export function StopsScreen'),ops.indexOf('export function OccurrencesScreen'));
 const occurrences=ops.slice(ops.indexOf('export function OccurrencesScreen'));
 assert.doesNotMatch(stops,/Gerar pendência para o próximo turno/);
 assert.match(stops,/QuickStopPending stop=\{s\}/);
 assert.doesNotMatch(occurrences,/Gerar pendência para o próximo turno/);
 assert.doesNotMatch(occurrences,/generate_pending:pending/);
 assert.match(migration,/CREATE TRIGGER pilot_downtime_issue/);
 assert.match(migration,/origin = 'parada'/);
 assert.doesNotMatch(handover,/Atividade pendente para o próximo turno/);
 assert.doesNotMatch(handover,/async function savePending/);
 assert.match(handover,/Pendências abertas/);
});
test('pendencia de parada exige observacao explicando continuacao',()=>{
 const quick=read('src/components/QuickStopPending.tsx');
 assert.match(quick,/detailTrimmed\.length<3/);
 assert.match(quick,/generate_pending:true,pending_details:detailTrimmed/);
 const migration=read('supabase/migrations/202611290008_quick_stop_pending.sql');
 assert.match(migration,/downtime_pending_details/);
 assert.match(migration,/length\(btrim\(coalesce\(pending_details,''\)\)\) >= 3/);
});
test('conclusoes herdadas aparecem no historico do turno de conclusao',()=>{
 assert.match(db,/resolved_at/);
 assert.match(db,/issuesResolvedHere/);
 assert.match(history,/inheritedResolvedHere/);
 assert.match(history,/Pendências de outros turnos concluídas nesta Letra/);
});
test('periodos de conclusao preservam meia-noite para turno noturno',()=>{
 const shift={shift_date:'2026-11-28',kind:'noturno' as const};
 const {start,end}=productionShiftBounds(shift);
 assert.equal(start,'2026-11-28T22:00:00.000Z');
 assert.equal(end,'2026-11-29T10:00:00.000Z');
 const helper=read('src/lib/continuity.ts');
 assert.match(helper,/resolved>=Date\.parse\(start\)/);
 assert.match(helper,/resolved<Date\.parse\(end\)/);
 assert.match(helper,/issue\.status!=='resolvida'/);
});
