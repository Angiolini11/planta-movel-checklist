# Planta Móvel — atualização V5.6: registro somente durante o turno

## Regra operacional
- Turno diurno: **07:00:00 até 18:59:59** (horário de São Paulo).
- Turno noturno: **19:00:00 até 06:59:59**, com a data de referência do início.
- A partir de **19:00 / 07:00**, o turno anterior é automaticamente **somente consulta**, mesmo que não tenha sido finalizado.
- Durante o turno aberto, operadores participantes podem criar, editar ou anular registros e finalizar a passagem.
- **Não há encerramento tardio**. Se a passagem não for finalizada a tempo, o turno fica aberto no banco, mas bloqueado para lançamentos e encerramento.
- O histórico continua visível. Os registros de pendências herdadas podem ter o **acompanhamento** atualizado durante o turno atual, sem alterar as respostas originais do turno anterior.
- Imagens administrativas dos três equipamentos (Configurador) não são registros do turno e continuam configuráveis.

## Ordem para instalar (ambas as etapas são necessárias)

1. No **Supabase → SQL Editor → New query**, cole todo o conteúdo de `supabase/migrations/202611290004_shift_window_lock.sql` e execute **Run**. Esse SQL preserva as informações atuais. Na consulta final, verifique **9 triggers**.
2. No GitHub, atualize os arquivos da pasta `src` do ZIP, preservando os caminhos e substituindo os existentes, e clique em **Commit changes**.
3. Confira **Actions → Build / Deploy** (ambos verdes) e atualize o site com `Ctrl + F5`.

O SQL protege o backend, mesmo que o usuário tenha deixado a página aberta na mudança de turno. A interface também esconde os controles após o horário. O relógio considerado é o do **Supabase**, não o do celular.

## Teste de aceitação
- Dentro do turno vigente e aberto, responda um item do checklist com dados fictícios e confirme que foi salvo.
- Selecione um turno anterior: os registros aparecem, mas os formulários de inclusão e os controles de editar/anular não aparecem.
- No histórico, exporte o PDF de um turno anterior (continua disponível).
- Verifique a passagem: após o horário de término não existe possibilidade de finalizar tardiamente.
- Confirme que, mesmo em outra aba do navegador, **não é possível editar registros de turno anterior**.

## Notas de validação
40 testes automatizados locais passaram e sintaxe TypeScript/TSX dos arquivos alterados foi verificada. **Não foi possível executar um teste real no seu Supabase nem uma compilação completa com dependências neste ambiente.** O Build/Deploy do GitHub e o teste de gravação online ainda precisam ser conferidos.

A alteração introduz comportamento diferente do fluxo antigo de encerramento tardio; essa escolha segue o requisito de bloquear **qualquer lançamento após o horário do turno**.
