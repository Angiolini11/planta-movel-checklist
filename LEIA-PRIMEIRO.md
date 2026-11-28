# Planta Móvel — atualização V5.4: escolher comprimir a foto

Esta atualização acrescenta uma escolha **por fotografia** ao cadastrar anomalias no checklist e ocorrências gerais.

- **Marcada (padrão):** `Comprimir foto para economizar espaço (recomendado)`. O navegador tenta converter a imagem para WebP (qualidade 82%, lado maior de até 1600 pixels), usando o original se não houver economia de espaço ou se a conversão falhar.
- **Desmarcada:** a fotografia é enviada sem compressão, no tamanho e formato originais, até o limite de 10 MB por arquivo.
- As fotos oficiais QJ341, QH441 e QA452 **não são comprimidas**.
- O PDF resumido continua **sem fotografias**.
- A opção aparece apenas quando uma nova fotografia é escolhida; ao criar outra ocorrência ela volta a ser marcada.

## Instalação no GitHub

No repositório `planta-movel-checklist`, substitua/adicione estes arquivos nos mesmos caminhos:

- `src/lib/supabase.ts`
- `src/lib/photoCompression.ts`
- `src/lib/errorMessages.ts` (incluso para evitar erro de compilação se ainda faltar)
- `src/screens/Modules.tsx`
- `src/screens/Operations.tsx`

`tests/photoUploadChoice.test.ts` é opcional para execução dos testes. Envie todos os arquivos via **Add file → Upload files**, mantendo a estrutura de pastas, e clique em **Commit changes**. Verifique na aba **Actions** se Build e Deploy ficam verdes, depois atualize o site com Ctrl+F5.

Não é necessário rodar SQL nem modificar variáveis do Supabase. Os registros e as fotos existentes não são alterados.

## Testes

Foram executados 6 testes relacionados à compressão e escolha, todos aprovados, e os arquivos TypeScript/TSX alterados passaram pela verificação de sintaxe. Ainda não foi possível confirmar a compilação completa e o upload real no Supabase neste ambiente; confirme no GitHub após o commit.
