# Planta Móvel V6.3 — Pendência apenas no registro da parada

## O que mudou
- Removido o checkbox **Gerar pendência para o próximo turno** do formulário **Registrar parada / Complementar parada**.
- Mantido o botão **Deixar pendente** diretamente em **Paradas registradas**, com campo próprio para informar o que ficou para o próximo turno.
- Ao editar uma parada, a aplicação não sobrescreve nem cancela acidentalmente a pendência associada.
- Mantida a opção **Gerar pendência para o próximo turno** em **Ocorrências**.
- Mantidos o histórico, checklists, horários, fotos, leitura de turnos e PDFs.

## Como atualizar o GitHub
1. Abra o repositório `Angiolini11/planta-movel-checklist`.
2. Substitua apenas `src/screens/Operations.tsx` pelo arquivo de mesma localização da atualização.
3. Opcional: adicione `tests/pending-stop-form-v63.test.mjs`.
4. Clique em **Commit changes**, confira o resultado de **Build** e **Deploy** em **Actions** e atualize o site com `Ctrl+F5`.

**Não é necessário executar SQL.** Essa atualização parte da V6.2, incluindo a migração `202611290008_quick_stop_pending.sql` já aplicada. Se não foi aplicada, instale primeiro a V6.2.

## Comportamento esperado
- Ao cadastrar uma nova parada, não existe checkbox de pendência; você registra a parada normalmente.
- No card da parada registrada, selecione **Deixar pendente**, descreva o trabalho restante e salve.
- Uma pendência existente permanece vinculada à parada mesmo que o operador altere os horários ou observações.
