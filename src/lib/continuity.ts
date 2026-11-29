import type {Issue,Shift} from './types';
import {productionShiftBounds} from './time';

/** A pendência conserva seu turno de origem, mas a conclusão pertence ao turno vigente. */
export function resolvedDuringShift(
 issue:Pick<Issue,'status'|'resolved_at'>,
 shift:Pick<Shift,'shift_date'|'kind'>
):boolean {
 if(issue.status!=='resolvida'||!issue.resolved_at)return false;
 const {start,end}=productionShiftBounds(shift);
 const resolved=Date.parse(issue.resolved_at);
 return Number.isFinite(resolved)&&resolved>=Date.parse(start)&&resolved<Date.parse(end);
}
