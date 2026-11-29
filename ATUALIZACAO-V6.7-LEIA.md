# V6.7 — Ocorrências somente Regulagem, sem gerar pendência

## Alterações
- Mantidas as três abas: **Produção, Paradas e Ocorrências**. A retirada proposta na V6.6 foi descartada.
- Para **novas ocorrências**, a categoria é fixa como **Regulagem** (sem menu de outras categorias).
- Retirado o checkbox **Gerar pendência para o próximo turno** de Ocorrências.
- Mantida a opção **Deixar pendente** nas paradas já registradas.
- Mantidas fotos, compressão opcional, PDF V6.5, checklists, turnos e autenticação.
- Registros antigos de Ocorrências não são apagados nem convertidos para Regulagem. Ao editá-los, a categoria e uma eventual pendência já existente são preservadas, evitando exclusões involuntárias.

## Atualização no GitHub
Substitua estes arquivos pelos do ZIP, conservando seus caminhos:
- `src/screens/Operations.tsx`
- `src/lib/catalog.ts`

Se você tiver instalado a V6.6, restaure também `src/App.tsx` e `src/style.css` do ZIP para voltar às três abas. Se não tiver aplicado a V6.6, esses dois arquivos podem ficar como estão. **Não substitua `src/lib/pdf.ts`**, pois a versão V6.5 do PDF já é compatível.

Opcional: atualize os arquivos da pasta `tests`, pois os testes antigos ainda esperavam o checkbox de pendência em Ocorrências.

## Supabase
Sem SQL. A coluna `generate_pending` continua no banco para preservar registros antigos, mas novas ocorrências não geram pendências.

Depois do commit, confira Build e Deploy em GitHub Actions. Faça um teste com uma regulagem fictícia e confira o PDF.
