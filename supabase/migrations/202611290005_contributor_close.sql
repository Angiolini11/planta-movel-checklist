-- PLANTA MOVEL V5.7 — encerramento por qualquer operador que REGISTROU
-- alguma informacao no proprio turno, desde que ele continue aberto e vigente.
-- Execute APOS a V5.6. Nao apaga cadastros, turnos nem registros.
-- Nao cria historico de versoes; armazena somente o indicador de participacao.
BEGIN;

ALTER TABLE public.shift_participants
  ADD COLUMN IF NOT EXISTS has_activity boolean NOT NULL DEFAULT false;

-- Tenta reconhecer participantes com registros ainda presentes antes desta migracao.
-- Edicoes antigas sem autor gravado e registros excluidos nao podem ser recuperados.
UPDATE public.shift_participants AS p
SET has_activity=true
WHERE NOT p.has_activity AND EXISTS (
  SELECT 1 FROM (
    SELECT shift_id, updated_by AS actor FROM public.module_states
    UNION ALL SELECT shift_id, updated_by FROM public.checklist_responses
    UNION ALL SELECT shift_id, created_by FROM public.module_notes
    UNION ALL SELECT shift_id, created_by FROM public.hourmeter_readings
    UNION ALL SELECT shift_id, created_by FROM public.production_records
    UNION ALL SELECT shift_id, created_by FROM public.downtime_records
    UNION ALL SELECT shift_id, updated_by FROM public.downtime_records
    UNION ALL SELECT shift_id, created_by FROM public.occurrences
    UNION ALL SELECT shift_id, created_by FROM public.handover_notes
    UNION ALL SELECT shift_id, created_by FROM public.issues
    UNION ALL SELECT shift_id, resolved_by FROM public.issues
  ) AS existing_activity
  WHERE existing_activity.shift_id=p.shift_id AND existing_activity.actor=p.operator_id
);

-- Marca apenas a participacao, inclusive se o registro for posteriormente anulado.
-- Nao conta o mero login/ingresso no turno como preenchimento.
CREATE OR REPLACE FUNCTION public.mark_shift_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_shift uuid;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  v_shift:=NEW.shift_id;

  -- O acompanhamento de uma pendencia herdada de outro turno conta como
  -- atividade do turno ATUAL, sem alterar o turno de origem da pendencia.
  IF TG_TABLE_NAME='issues' AND NOT public.is_current_shift(v_shift) THEN
    SELECT s.id INTO v_shift
    FROM public.shifts s
    JOIN public.shift_participants p ON p.shift_id=s.id
    WHERE p.operator_id=auth.uid() AND s.status='aberto'
      AND public.is_current_shift(s.id)
    LIMIT 1;
  END IF;

  IF v_shift IS NOT NULL AND public.can_edit_shift(v_shift) THEN
    UPDATE public.shift_participants
    SET has_activity=true
    WHERE shift_id=v_shift AND operator_id=auth.uid() AND NOT has_activity;
  END IF;
  RETURN NEW;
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
    EXECUTE format('DROP TRIGGER IF EXISTS mark_activity_on_write ON public.%I',v_table);
    EXECUTE format(
      'CREATE TRIGGER mark_activity_on_write AFTER INSERT OR UPDATE ON public.%I '
      'FOR EACH ROW EXECUTE FUNCTION public.mark_shift_activity()',v_table);
  END LOOP;
END $$;

-- Mesmo que a interface seja manipulada, o servidor exige atividade do autor.
CREATE OR REPLACE FUNCTION public.can_close_shift(p_id uuid)
RETURNS boolean LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=public AS $$
  SELECT public.can_edit_shift(p_id)
    AND EXISTS (SELECT 1 FROM public.shift_participants p
       WHERE p.shift_id=p_id AND p.operator_id=auth.uid() AND p.has_activity);
$$;
REVOKE ALL ON FUNCTION public.can_close_shift(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_close_shift(uuid) TO authenticated;

-- Não permitir que um operador altere a marca por uma chamada direta à API.
REVOKE UPDATE ON TABLE public.shift_participants FROM authenticated, anon;

-- Mesma assinatura ja utilizada pelo site; apenas ajusta quem pode encerrar.
CREATE OR REPLACE FUNCTION public.close_shift(
  p_shift_id uuid, p_final_condition text, p_notes text,
  p_changes_confirmed boolean DEFAULT false, p_late_reason text DEFAULT null
)
RETURNS public.shifts LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_shift public.shifts; v_name text;
BEGIN
  IF NOT public.can_close_shift(p_shift_id) THEN
    RAISE EXCEPTION 'Para encerrar, salve ao menos uma informacao neste turno. O turno deve estar aberto e dentro do horario.'
      USING ERRCODE='42501';
  END IF;
  IF p_final_condition NOT IN ('mantidas','alteradas') THEN
    RAISE EXCEPTION 'Selecione as condicoes finais';
  END IF;
  IF p_final_condition='alteradas' AND NOT COALESCE(p_changes_confirmed,false) THEN
    RAISE EXCEPTION 'Atualize e confirme os itens alterados';
  END IF;
  IF p_final_condition='alteradas' AND NOT EXISTS (
    SELECT 1 FROM public.checklist_responses
      WHERE shift_id=p_shift_id AND revision>1
  ) THEN
    RAISE EXCEPTION 'Atualize os itens alterados antes de finalizar';
  END IF;

  SELECT * INTO v_shift FROM public.shifts WHERE id=p_shift_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Turno inexistente'; END IF;
  IF NOT public.can_close_shift(p_shift_id) THEN
    RAISE EXCEPTION 'Este turno foi encerrado ou seu horario terminou. Encerramento nao permitido.'
      USING ERRCODE='42501';
  END IF;
  SELECT full_name INTO v_name FROM public.profiles WHERE id=auth.uid();
  UPDATE public.shifts SET status='encerrado',closed_by=auth.uid(),closed_by_name=v_name,
    closed_at=clock_timestamp(), final_condition=p_final_condition,
    close_notes=NULLIF(TRIM(p_notes),''),late_reason=NULL
  WHERE id=p_shift_id RETURNING * INTO v_shift;
  RETURN v_shift;
END;
$$;
REVOKE ALL ON FUNCTION public.close_shift(uuid,text,text,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.close_shift(uuid,text,text,boolean,text) TO authenticated;

COMMIT;

-- Conferencia nao destrutiva: devem ser 9 triggers e 2 funcoes.
SELECT COUNT(*) AS gatilhos_de_participacao
FROM pg_trigger WHERE tgname='mark_activity_on_write' AND NOT tgisinternal;
SELECT proname FROM pg_proc WHERE pronamespace='public'::regnamespace
  AND proname IN ('mark_shift_activity','can_close_shift') ORDER BY proname;
