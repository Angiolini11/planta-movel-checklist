-- V5.8: Letra da turma A/B/C/D para cada turno.
-- Execute APOS as migrações V5.6 e V5.7, no SQL Editor do Supabase.
-- Não exclui registros e não muda a data nem o horário do turno.
BEGIN;

ALTER TABLE public.shifts ADD COLUMN IF NOT EXISTS crew_letter text;

-- Idempotente; preserva registros antigos sem letra (NULL).
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conname='shifts_crew_letter_check' AND conrelid='public.shifts'::regclass)
  THEN
    ALTER TABLE public.shifts ADD CONSTRAINT shifts_crew_letter_check
      CHECK (crew_letter IN ('A','B','C','D'));
  END IF;
END $$;

-- A letra é um atributo do turno compartilhado, NÃO do perfil do operador.
-- A escrita passa pela função, que exige participação, turno atual e aberto.
-- Para não sobrescrever silenciosamente a escolha de outro operador,
-- a interface informa a letra que conhecia antes da edição.
CREATE OR REPLACE FUNCTION public.set_shift_crew_letter(
  p_shift_id uuid, p_letter text, p_expected_letter text DEFAULT NULL
)
RETURNS public.shifts LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=public AS $$
DECLARE v_shift public.shifts;
BEGIN
  IF p_letter IS NULL OR p_letter NOT IN ('A','B','C','D') THEN
    RAISE EXCEPTION 'Selecione a turma A, B, C ou D' USING ERRCODE='22023';
  END IF;
  IF NOT public.can_edit_shift(p_shift_id) THEN
    RAISE EXCEPTION 'A turma só pode ser definida pelos participantes durante o turno atual aberto'
      USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_shift FROM public.shifts WHERE id=p_shift_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Turno inexistente' USING ERRCODE='P0002'; END IF;
  IF NOT public.can_edit_shift(p_shift_id) THEN
    RAISE EXCEPTION 'O turno terminou ou foi encerrado' USING ERRCODE='42501';
  END IF;
  IF v_shift.crew_letter IS DISTINCT FROM p_expected_letter THEN
    RAISE EXCEPTION 'Outro operador alterou a turma. Atualize a página para conferir.'
      USING ERRCODE='40001';
  END IF;
  UPDATE public.shifts SET crew_letter=p_letter WHERE id=p_shift_id
  RETURNING * INTO v_shift;
  RETURN v_shift;
END;
$$;

REVOKE ALL ON FUNCTION public.set_shift_crew_letter(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_shift_crew_letter(uuid,text,text) TO authenticated;

COMMIT;

-- Conferência não destrutiva: coluna e função devem aparecer.
SELECT column_name,data_type
FROM information_schema.columns WHERE table_schema='public'
 AND table_name='shifts' AND column_name='crew_letter';
SELECT proname FROM pg_proc WHERE pronamespace='public'::regnamespace
 AND proname='set_shift_crew_letter';
