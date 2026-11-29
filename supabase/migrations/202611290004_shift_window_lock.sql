-- PLANTA MÓVEL — V5.6: gravação e edição SOMENTE durante o próprio turno.
-- Aplicar no projeto existente, APÓS as migrações anteriores.
-- NÃO apaga tabelas, usuários, fotos nem registros. Reversão requer nova migração.
-- Turnos diurnos 07:00–19:00; noturnos 19:00–07:00 (São Paulo).
-- Às 19:00 ou 07:00 em ponto o turno anterior já está BLOQUEADO.

BEGIN;

-- Usa hora real do banco, não horário do dispositivo nem o início da transação.
CREATE OR REPLACE FUNCTION public.is_current_shift(p_id uuid)
RETURNS boolean LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=public AS $$
  WITH local_clock AS (
    SELECT clock_timestamp() AT TIME ZONE 'America/Sao_Paulo' AS t
  ), ck AS (
    SELECT CASE WHEN t::time < TIME '07:00' THEN t::date - 1 ELSE t::date END AS d,
           CASE WHEN t::time >= TIME '07:00' AND t::time < TIME '19:00'
             THEN 'diurno' ELSE 'noturno' END AS k
    FROM local_clock
  )
  SELECT EXISTS(SELECT 1 FROM public.shifts s CROSS JOIN ck
    WHERE s.id=p_id AND s.shift_date=ck.d AND s.kind=ck.k);
$$;

CREATE OR REPLACE FUNCTION public.can_edit_shift(p_id uuid)
RETURNS boolean LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=public AS $$
  SELECT public.is_operator()
     AND public.is_current_shift(p_id)
     AND EXISTS (SELECT 1 FROM public.shift_participants p
       JOIN public.shifts s ON s.id=p.shift_id
       WHERE p.shift_id=p_id AND p.operator_id=auth.uid() AND s.status='aberto');
$$;

-- Pendências de turnos anteriores continuam acompanháveis DURANTE o turno atual,
-- sem modificar sua descrição de origem; esta função não permite ação fora de turno.
CREATE OR REPLACE FUNCTION public.is_on_active_shift()
RETURNS boolean LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM public.shift_participants p
    JOIN public.shifts s ON s.id=p.shift_id
    WHERE p.operator_id=auth.uid() AND s.status='aberto'
      AND public.is_current_shift(s.id));
$$;

-- Defesa adicional além das políticas RLS. Isso cobre inserts, updates e deletes
-- mesmo se uma nova política for criada de forma permissiva no futuro.
CREATE OR REPLACE FUNCTION public.guard_shift_write()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v_shift uuid;
BEGIN
  v_shift:=CASE WHEN TG_OP='DELETE' THEN OLD.shift_id ELSE NEW.shift_id END;
  IF TG_OP='UPDATE' THEN
    IF NEW.shift_id IS DISTINCT FROM OLD.shift_id THEN
      RAISE EXCEPTION 'Não é permitido transferir registros entre turnos'
        USING ERRCODE='42501';
    END IF;
  END IF;

  -- Uma pendência herdada pode ter o acompanhamento atualizado pela equipe
  -- do turno ATUAL; o registro original do turno anterior não é reaberto.
  IF TG_TABLE_NAME='issues' AND TG_OP='UPDATE' THEN
    IF NOT public.is_on_active_shift() THEN
      RAISE EXCEPTION 'O acompanhamento de pendências só pode ser atualizado durante o turno atual'
        USING ERRCODE='42501';
    END IF;
  ELSIF NOT public.can_edit_shift(v_shift) THEN
    RAISE EXCEPTION 'Turno fora do horário ou encerrado. Registros disponíveis somente para consulta.'
      USING ERRCODE='42501';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;

DO $$
DECLARE v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'module_states','checklist_responses','module_notes',
    'hourmeter_readings','production_records','downtime_records',
    'occurrences','issues','handover_notes'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS enforce_shift_window ON public.%I',v_table);
    EXECUTE format(
      'CREATE TRIGGER enforce_shift_window BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.guard_shift_write()',
      v_table);
  END LOOP;
END $$;

-- Fechamento apenas durante o próprio turno, nunca após o limite de horário.
-- Mantém assinatura compatível com o frontend; p_late_reason não é utilizado.
CREATE OR REPLACE FUNCTION public.close_shift(
  p_shift_id uuid, p_final_condition text, p_notes text,
  p_changes_confirmed boolean DEFAULT false, p_late_reason text DEFAULT null
)
RETURNS public.shifts LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_shift public.shifts; v_name text;
BEGIN
  IF NOT public.can_edit_shift(p_shift_id) THEN
    RAISE EXCEPTION 'O encerramento só pode ser realizado durante o horário do turno atual por um participante'
      USING ERRCODE='42501';
  END IF;
  IF p_final_condition NOT IN ('mantidas','alteradas') THEN
    RAISE EXCEPTION 'Selecione as condições finais';
  END IF;
  IF p_final_condition='alteradas' AND NOT COALESCE(p_changes_confirmed,false) THEN
    RAISE EXCEPTION 'Atualize e confirme os itens alterados';
  END IF;
  IF p_final_condition='alteradas' AND NOT EXISTS (
    SELECT 1 FROM public.checklist_responses
      WHERE shift_id=p_shift_id AND revision>1
  ) THEN RAISE EXCEPTION 'Atualize os itens alterados antes de finalizar'; END IF;

  SELECT * INTO v_shift FROM public.shifts WHERE id=p_shift_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Turno inexistente'; END IF;
  IF NOT public.can_edit_shift(p_shift_id) THEN
    RAISE EXCEPTION 'O prazo deste turno terminou; encerramento tardio não é permitido'
      USING ERRCODE='42501';
  END IF;
  SELECT full_name INTO v_name FROM public.profiles WHERE id=auth.uid();
  UPDATE public.shifts SET status='encerrado',closed_by=auth.uid(),closed_by_name=v_name,
    closed_at=clock_timestamp(), final_condition=p_final_condition,
    close_notes=NULLIF(TRIM(p_notes),''), late_reason=NULL
  WHERE id=p_shift_id RETURNING * INTO v_shift;
  RETURN v_shift;
END;
$$;

COMMIT;

-- Checagem não destrutiva: devem retornar 9 triggers e 3 funções atualizadas.
SELECT COUNT(*) AS triggers_protecao_ativos
  FROM pg_trigger WHERE tgname='enforce_shift_window' AND NOT tgisinternal;
SELECT proname, provolatile FROM pg_proc
  WHERE pronamespace='public'::regnamespace
    AND proname IN ('is_current_shift','can_edit_shift','is_on_active_shift')
  ORDER BY proname;
