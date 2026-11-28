# Planta Móvel — Atualização V5.3: compressão de fotos dos registros

Esta atualização só muda o envio de fotografias anexadas a **anomalias do checklist** e **ocorrências gerais**. As fotos oficiais dos equipamentos QJ341, QH441 e QA452 continuam intocadas, sem compressão, redimensionamento ou substituição.

## Como instalar no GitHub

1. Extraia este ZIP.
2. No repositório `planta-movel-checklist` → **Add file → Upload files**, envie **os dois arquivos da pasta `src/lib`**, preservando os caminhos:
   - `src/lib/photoCompression.ts` (arquivo novo)
   - `src/lib/supabase.ts` (substitui o anterior)
3. Recomenda-se enviar também `tests/photoCompression.test.ts` (opcional, apenas para testes).
4. Clique em **Commit changes** e confirme se as etapas **Build** e **Deploy** ficam verdes em **Actions**.
5. Acesse o site atualizado (Ctrl+F5 no computador) e teste com **uma foto fictícia** em uma ocorrência ou anomalia.

**Não execute SQL e não altere o Supabase.** As fotos antigas não serão processadas retroativamente.

## Como funciona

- O navegador reduz a dimensão maior da fotografia a **no máximo 1600 px** e tenta converter para **WebP com qualidade 82%**.
- Mantém a proporção original e não corta as bordas.
- Só envia o arquivo WebP se o resultado tiver **menos bytes** que a foto original.
- Se a conversão falhar ou não for suportada, envia o arquivo original, respeitando o limite existente de **10 MB** e os formatos JPEG/PNG/WebP.
- A economia varia com o conteúdo e o tamanho da imagem. Fotos já pequenas podem não diminuir.
- O relatório **PDF resumido** permanece sem fotos anexadas. Não há mudança na geração de PDF.
- O arquivo original do usuário não é alterado no celular/PC.

## Testes

- Foram aprovados **34 testes automatizados**, incluindo quatro novos testes da otimização.
- A verificação isolada de tipagem do compressor passou.
- A compilação completa do React e o upload no Supabase ainda precisam ser confirmados no GitHub e no navegador.

## Importante

Esta é uma otimização de armazenamento para a **versão piloto**. Para dados reais da operação, é importante validar se a resolução final preserva detalhes relevantes das anomalias e aprovar o procedimento com a empresa.
