# Planta Móvel — Atualização V6.5: PDF com todas as pendências

Esta atualização foi feita sobre o gerador de PDF da V6.4.

## O que mudou

- A seção **Pendências em aberto** exibe **todas** as pendências abertas/em acompanhamento (sem limitar a sete).
- A descrição aparece **integralmente**, sem corte de caracteres.
- O texto longo faz quebra de linha, e tabelas extensas continuam nas páginas seguintes com cabeçalhos repetidos.
- Pendências resolvidas continuam fora da seção **Pendências em aberto**.
- As demais seções do PDF permanecem inalteradas.

## Como atualizar seu GitHub

1. Extraia este ZIP.
2. Abra no GitHub a pasta `src/lib` do repositório `planta-movel-checklist`.
3. Substitua **somente** `src/lib/pdf.ts` pelo arquivo deste ZIP.
4. Opcional: adicione `tests/pdf-pending-full-v65.test.mjs`.
5. Clique em **Commit changes**, acompanhe Build e Deploy em Actions e atualize o site.
6. Gere **um novo PDF** para ver as alterações.

**Supabase:** não execute SQL; a alteração é apenas no gerador do PDF.
**Observação:** o arquivo antigo do PDF não se atualiza sozinho; gere outro relatório depois da publicação.

## Verificação

- 4 testes específicos desta alteração: aprovados.
- 63 testes existentes da base V6.3: aprovados.
- Verificação de sintaxe TypeScript: sem erros.
- Compilação completa com as dependências e geração real de PDF no GitHub: **ainda não verificadas** neste ambiente; confira o workflow após publicar.
