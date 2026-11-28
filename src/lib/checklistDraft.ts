/** Validação usada antes de salvar as respostas do checklist. */
export function validateChecklistDraft(status:string,detail:string):string|null{
 if(!status)return 'Selecione uma resposta.';
 if(status==='conforme')return null;
 if(!['anomalia','nao_aplica','nao_verificado'].includes(status))return 'Resposta inválida.';
 return detail.trim().length>=3?null:'Informe descrição ou justificativa com ao menos 3 caracteres.';
}
export function getPendingIndexes<T extends {status:string}>(drafts:Record<number,T>,applicable:number[]):number[]{
 return applicable.filter(index=>Boolean(drafts[index]?.status));
}
