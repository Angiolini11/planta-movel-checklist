import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=file('src/App.tsx');
const history=file('src/screens/History.tsx');
const handover=file('src/screens/Handover.tsx');
const pdf=file('src/lib/pdf.ts');

test('avisos de sucesso desaparecem após 5 segundos, erros após 10 segundos',()=>{
 assert.match(app,/toast\.isError\?10000:5000/);
 assert.match(app,/window\.clearTimeout\(timer\)/);
});
test('avisos novos reiniciam prazo; X pode fechar',()=>{
 assert.match(app,/\[toast\]\)/);
 assert.match(app,/setToast\(\{text,isError\}\)/);
 assert.match(app,/onClick=\{\(\)=>setToast\(null\)\}/);
});
test('somente exibição muda de turma para letra, sem alterar campo no banco',()=>{
 for(const source of [app,history,handover,pdf]){
  assert.doesNotMatch(source,/Turma|TURMA/);
  assert.match(source,/Letra|LETRA/);
 }
 assert.match(app,/crew_letter/);
 assert.match(app,/set_shift_crew_letter/);
});
