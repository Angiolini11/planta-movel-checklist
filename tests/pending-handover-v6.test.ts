import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productionShiftBounds} from '../src/lib/time.ts';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const handover=read('src/screens/Handover.tsx');
const db=read('src/lib/data.ts');
const history=read('src/screens/History.tsx');
const migration=read('supabase/migrations/202611030002_pilot_edits.sql');

test('pendencia simples reutiliza ocorrencias e gatilho existente',()=>{
 assert.match(handover,/Deixar atividade pendente para o próximo turno/);
 assert.match(handover,/category:'Outros'/);
 assert.match(handover,/generate_pending:true/);
 assert.match(handover,/Registrar pendência/);
 assert.match(migration,/CREATE TRIGGER pilot_occurrence_issue/);
});
test('rascunho de pendencia impede encerrar ate registrar ou desmarcar',()=>{
 assert.match(handover,/disabled=\{busy\|\|leavePending\|\|/);
 assert.match(handover,/setLeavePending\(false\)/);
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
