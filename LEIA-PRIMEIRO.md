# Atualização V5.2 — Fotografias padronizadas

Esta atualização modifica somente a apresentação das fotografias dos três módulos no painel. Não altera os dados, o checklist, a autenticação nem as configurações do Supabase.

## O que foi corrigido

- Os três cartões usam área de fotografia na mesma proporção **16:9**, em computadores e celulares.
- As fotografias do pacote foram ajustadas para **1200 × 675 px**, sem esticar nem cortar o equipamento, com bordas discretas preenchidas pelo fundo desfocado.
- Fotografias substituídas posteriormente pelo Configurador também são mostradas em um quadro 16:9, com ajuste centralizado (`object-fit: cover`). Imagens muito largas ou altas podem sofrer pequenos cortes nas bordas; para preservar tudo, envie preferencialmente fotos já em 16:9.
- O texto e os botões dos cartões permanecem como estavam.

## Instalar no GitHub

1. Extraia o arquivo ZIP.
2. No repositório `Angiolini11/planta-movel-checklist`, envie os arquivos mantendo exatamente os caminhos abaixo, substituindo os existentes:
   - `src/style.css`
   - `public/equipment/qj341.jpg`
   - `public/equipment/qh441.jpg`
   - `public/equipment/qa452.jpg`
3. Faça **Commit changes** e confira se os passos **build** e **deploy** ficam verdes na aba **Actions**.
4. Abra `https://angiolini11.github.io/planta-movel-checklist/` e pressione `Ctrl + F5` (ou atualize no celular).

**Importante:** se você já substituiu as imagens pela área de Configurações, essas imagens armazenadas no Supabase têm prioridade sobre as imagens locais do pacote. O CSS padroniza o quadro mesmo assim, mas não modifica as fotos que estão armazenadas no Supabase. Não precisa executar SQL.
