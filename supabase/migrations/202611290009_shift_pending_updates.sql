-- PLANTA MÓVEL V6.9 — horários das paradas e atualização de pendências herdadas.
-- Aplicar depois da 202611290008_quick_stop_pending.sql e das correções complementares.
-- Não apaga dados anteriores. Execute primeiro em homologação; NÃO execute sobre um banco desconhecido.
BEGIN;

-- Somente registros com data/hora DENTRO da janela do turno selecionado.
-- A permissão de gravar (turno corrente, aberto e participante) continua
-- sendo controlada por RLS e pelo trigger enforce_shift_window (V5.6).
CREATE OR REPLACE FUNCTION public.check_downtime_shift_period()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE
  v_day date;
  v_kind text;
  v_start timestamptz;
  v_end timestamptz;
BEGIN
  SELECT s.shift_date,s.kind INTO v_day,v_kind
  FROM public.shifts AS s WHERE s.id=NEW.shift_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Turno da parada não encontrado' USING ERRCODE='22023'; END IF;

  v_start := (v_day::timestamp + CASE WHEN v_kind='diurno' THEN INTERVAL '7 hours' ELSE INTERVAL '19 hours' END)
       AT TIME ZONE 'America/Sao_Paulo';
  v_end := (v_day::timestamp + CASE WHEN v_kind='diurno' THEN INTERVAL '19 hours' ELSE INTERVAL '31 hours' END)
       AT TIME ZONE 'America/Sao_Paulo';

  IF (NEW.starts_at IS NOT NULL AND (NEW.starts_at<v_start OR NEW.starts_at>v_end))
    OR (NEW.ends_at IS NOT NULL AND (NEW.ends_at<v_start OR NEW.ends_at>v_end)) THEN
    RAISE EXCEPTION 'A parada deve ter início e término dentro do turno ao qual pertence'
      USING ERRCODE='22023';
  END IF;
  IF NEW.starts_at IS NOT NULL AND NEW.ends_at IS NOT NULL AND NEW.ends_at<NEW.starts_at THEN
    RAISE EXCEPTION 'O fim da parada não pode ser anterior ao início' USING ERRCODE='22023';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS downtime_shift_period_validate ON public.downtime_records;
CREATE TRIGGER downtime_shift_period_validate
  BEFORE INSERT OR UPDATE ON public.downtime_records
  FOR EACH ROW EXECUTE FUNCTION public.check_downtime_shift_period();

-- Uma pendência vinda de OUTRO turno só pode ter a situação e uma
-- informação opcional atualizadas pela equipe do turno vigente.
-- Não é permitido reescrever serviço, horário, descrição ou origem.
CREATE OR REPLACE FUNCTION public.guard_inherited_issue_change()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF NOT public.is_current_shift(OLD.shift_id) THEN
    IF NOT public.is_on_active_shift() THEN
      RAISE EXCEPTION 'Atualização de pendência somente no turno atual e aberto' USING ERRCODE='42501';
    END IF;
    IF (to_jsonb(NEW)-'status'-'solution') IS DISTINCT FROM
       (to_jsonb(OLD)-'status'-'solution') THEN
      RAISE EXCEPTION 'Em outro turno, apenas a situação e a informação adicional podem mudar'
        USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_inherited_issue_change ON public.issues;
CREATE TRIGGER guard_inherited_issue_change
  BEFORE UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.guard_inherited_issue_change();

-- Reutiliza a coluna 'solution' como última informação complementar,
-- inclusive quando a pendência ainda está em acompanhamento.
-- Esta informação é OPCIONAL; a descrição original continua intacta.
CREATE OR REPLACE FUNCTION public.stamp_issue_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  NEW.id:=OLD.id; NEW.shift_id:=OLD.shift_id; NEW.origin:=OLD.origin;
  NEW.origin_id:=OLD.origin_id; NEW.created_at:=OLD.created_at;
  NEW.created_by:=OLD.created_by; NEW.operator_name:=OLD.operator_name;
  NEW.module_code:=OLD.module_code; NEW.item_index:=OLD.item_index;
  IF pg_trigger_depth() <= 1 THEN
    NEW.description:=OLD.description; NEW.photo_path:=OLD.photo_path;
  END IF;
  IF OLD.status='resolvida' THEN
    RAISE EXCEPTION 'Pendência resolvida não pode ser alterada' USING ERRCODE='42501';
  END IF;
  IF NEW.solution IS NOT NULL AND char_length(NEW.solution)>2000 THEN
    RAISE EXCEPTION 'Informação adicional deve ter até 2000 caracteres' USING ERRCODE='22023';
  END IF;
  NEW.solution:=NULLIF(btrim(NEW.solution),'');
  IF NEW.status='resolvida' THEN
    NEW.resolved_at:=clock_timestamp(); NEW.resolved_by:=auth.uid();
    SELECT full_name INTO NEW.resolved_by_name FROM public.profiles WHERE id=auth.uid();
  ELSE
    NEW.resolved_at:=null; NEW.resolved_by:=null; NEW.resolved_by_name:=null;
  END IF;
  NEW.revision:=OLD.revision+1;
  NEW.updated_at:=clock_timestamp();
  RETURN NEW;
END;
$$;

COMMIT;

-- Conferência sem alterações nos registros:
SELECT tgname, tgrelid::regclass AS tabela
FROM pg_trigger
WHERE tgname IN ('downtime_shift_period_validate','guard_inherited_issue_change','issue_stamp','enforce_shift_window')
  AND NOT tgisinternal
ORDER BY tgrelid::regclass::text, tgname;
