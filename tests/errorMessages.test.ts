import {test} from 'node:test';
import assert from 'node:assert/strict';
import {niceError} from '../src/lib/errorMessages.ts';

test('erro PostgREST aparece com mensagem e código, não [object Object]',()=>{
 const text=niceError({code:'42501',message:'new row violates row-level security policy for table "checklist_responses"',details:null,hint:null});
 assert.match(text,/42501/);
 assert.match(text,/row.level security/);
 assert.doesNotMatch(text,/\[object Object\]/);
});
test('mensagem e detalhes de objeto aparecem quando não há Error',()=>{
 const text=niceError({message:'',details:'constraint xyz failed',code:'23514'});
 assert.match(text,/constraint xyz failed/);
 assert.match(text,/23514/);
});
test('erros comuns e de rede mantêm tratamento',()=>{
 assert.match(niceError(new Error('Falha qualquer')),/Falha qualquer/);
 assert.match(niceError('Failed to fetch'),/Sem conexão/);
});
test('erro sem descrição tem fallback útil',()=>{
 assert.match(niceError({}),/sem descrição/);
});
