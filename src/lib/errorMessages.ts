/** Produz uma mensagem legível para erros Supabase/PostgREST (que nem sempre são instanceof Error).
 *  Não inclui informações da requisição ou credenciais; mostra apenas mensagem, código e dica do servidor.
 */
export function niceError(err: unknown): string {
  let message = '';
  let details = '';
  let hint = '';
  let code = '';

  if (typeof err === 'string') {
    message = err;
  } else if (err instanceof Error) {
    message = err.message;
  } else if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    if (typeof e.message === 'string') message = e.message;
    else if (typeof e.error_description === 'string') message = e.error_description;
    else if (typeof e.error === 'string') message = e.error;
    if (typeof e.details === 'string') details = e.details;
    if (typeof e.hint === 'string') hint = e.hint;
    if (typeof e.code === 'string') code = e.code;
  }

  message = message.trim();
  details = details.trim();
  hint = hint.trim();
  const technical = [message, details && details !== message ? `Detalhes: ${details}` : '', hint ? `Dica: ${hint}` : '', code ? `Código: ${code}` : '']
    .filter(Boolean).join(' · ').slice(0, 700);

  if (/Failed to fetch|NetworkError|fetch failed/i.test(message))
    return 'Sem conexão com o servidor. Confira a internet e tente novamente.';
  if (/row.level security|permission denied|insufficient privilege|\b42501\b/i.test(technical))
    return `Permissão negada pelo banco. Confira se o turno está aberto e se você participa dele. ${technical}`.trim();
  if (/duplicate key|\b23505\b/i.test(technical))
    return `Já existe um registro para este item. Atualize a página e tente novamente. ${technical}`.trim();
  if (/\b23514\b|check constraint/i.test(technical))
    return `Uma validação do banco impediu o salvamento. ${technical}`.trim();
  return technical || 'O servidor retornou um erro sem descrição. Abra as ferramentas do navegador (F12 → Console) para consultar os detalhes.';
}
