import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {getPendingIndexes,validateChecklistDraft} from '../src/lib/checklistDraft.ts';

test('Checklist permite salvar respostas conformes sem descrição',()=>{
 assert.equal(validateChecklistDraft('conforme',''),null);
});
test('Checklist exige justificativa para não verificado e não se aplica',()=>{
 assert.match(validateChecklistDraft('nao_verificado','  ')??'',/justificativa/);
 assert.equal(validateChecklistDraft('nao_aplica','Equipamento isolado'),null);
});
test('Checklist exige descrição em anomalias',()=>{
 assert.match(validateChecklistDraft('anomalia','A ')??'',/descrição/);
 assert.equal(validateChecklistDraft('anomalia','Vazamento aparente'),null);
});
test('Somente respostas aplicáveis e selecionadas estão pendentes',()=>{
 assert.deepEqual(getPendingIndexes({1:{status:'conforme'},2:{status:''},3:{status:'anomalia'},8:{status:'nao_aplica'}},[1,2,8]),[1,8]);
});
