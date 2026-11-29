# Atualização V6.8 — Categorias em Ocorrências

A aba **Ocorrências** agora permite selecionar **Regulagem** ou **Outros**.

- As três abas Produção, Paradas e Ocorrências continuam como antes.
- A opção **Gerar pendência para o próximo turno** permanece ausente em Ocorrências.
- Os registros anteriores continuam; categorias antigas são preservadas na edição, a menos que sejam trocadas.
- Fotos e compressão opcional permanecem.
- O botão **Deixar pendente** em Paradas continua disponível.

## Instalar no GitHub
Substitua, nos mesmos caminhos:
- `src/lib/catalog.ts`
- `src/screens/Operations.tsx`
- `tests/occurrences-regulagem-v67.test.mjs` (apenas testes)

Clique em **Commit changes** e confira a aba **Actions**. Não execute SQL; o banco já permite `Regulagem` e `Outros`.

Teste com registro fictício em cada categoria.
