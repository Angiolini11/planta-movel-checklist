# Atualização V5.5 — Fotos 100% preenchidas nos cards

## O que corrige

A V5.2 colocou faixas desfocadas DENTRO dos JPGs de equipamentos. Mesmo com CSS em 16:9, as faixas continuavam visíveis nos cards. Esta V5.5 corrige as duas causas:

1. `src/style.css`: define uma área 16:9 consistente e `object-fit: cover` para **toda** fotografia, inclusive as substituídas via Configurador.
2. `public/equipment/qj341.jpg`, `qh441.jpg`, `qa452.jpg`: recupera as fotos originais, sem faixas desfocadas embutidas.

**Importante:** para fotos muito altas ou muito largas, o site recorta parte da imagem nas bordas para preencher o card. Não é possível exibir toda a foto sem nenhum corte e ao mesmo tempo preencher completamente uma área de outra proporção. A imagem original armazenada no Supabase não é recortada nem alterada.

Se você já substituiu as fotos pelo Configurador, elas terão prioridade sobre as imagens da pasta `public/equipment`. O CSS ainda preencherá o card; mas, se o arquivo enviado já contiver faixas ou molduras embutidas, selecione uma foto original SEM essas faixas em Configurações.

## Aplicação no GitHub

1. Abra `Angiolini11/planta-movel-checklist` no GitHub.
2. Faça upload **dos quatro arquivos**, mantendo os caminhos:
   - `src/style.css`
   - `public/equipment/qj341.jpg`
   - `public/equipment/qh441.jpg`
   - `public/equipment/qa452.jpg`
3. Se o GitHub não substituir automaticamente arquivos existentes durante o upload, abra cada caminho e use Edit ou Delete + Upload para trocar o conteúdo no mesmo caminho.
4. Clique em Commit changes e verifique que Build e Deploy terminaram verdes.
5. Abra o site e recarregue com Ctrl+F5.

Não é preciso executar SQL, alterar o Supabase ou modificar as fotos de anomalias/ocorrências.

## Checklist rápido de teste

- Cards do QJ341, QH441 e QA452 com mesma altura e sem barras criadas pelo site.
- No celular, as fotos ocupam a largura completa do card.
- Substitua temporariamente uma foto por uma imagem vertical na área Configurações: o card permanece preenchido, com corte central proporcional.
- Checklists e registros permanecem funcionando como antes.
