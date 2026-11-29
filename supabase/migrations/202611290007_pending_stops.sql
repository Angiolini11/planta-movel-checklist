-- PLANTA MÓVEL V6.1 — pendências geradas por paradas / manutenção.
-- Executar APÓS as migrações anteriores e após a correção sync_pilot_issue
-- já aplicada ao banco do piloto. Preserva os registros existentes.
BEGIN;

ALTER TABLE public.downtime_records
  ADD COLUMN IF NOT EXISTS generate_pending boolean NOT NULL DEFAULT false;

-- Só se pode transferir uma parada com detalhes suficientes sobre o que falta.
ALTER TABLE public.downtime_records
  DROP CONSTRAINT IF EXISTS downtime_pending_details;
ALTER TABLE public.downtime_records
  ADD CONSTRAINT downtime_pending_details CHECK (
    NOT generate_pending OR length(btrim(coalesce(notes, ''))) >= 3
  );

-- O campo origin já era limitado aos registros de checklist / ocorrência.
ALTER TABLE public.issues DROP CONSTRAINT IF EXISTS issues_origin_check;
ALTER TABLE public.issues ADD CONSTRAINT issues_origin_check
  CHECK (origin IN ('checklist','ocorrencia','parada'));

-- A sincronização fica no servidor: não depende do navegador criar duas linhas.
CREATE OR REPLACE FUNCTION public.sync_downtime_issue()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_source_id uuid;
  v_existing public.issues%ROWTYPE;
  v_description text;
BEGIN
  v_source_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.id ELSE NEW.id END;
  SELECT * INTO v_existing FROM public.issues
    WHERE origin = 'parada' AND origin_id = v_source_id
    ORDER BY created_at DESC LIMIT 1 FOR UPDATE;

  IF TG_OP = 'DELETE' THEN
    IF v_existing.id IS NOT NULL AND v_existing.status = 'resolvida' THEN
      RAISE EXCEPTION 'Pendência concluída: não é possível anular a parada original';
    END IF;
    DELETE FROM public.issues WHERE origin = 'parada' AND origin_id = v_source_id;
    RETURN OLD;
  END IF;

  v_description := 'Parada · ' || NEW.affected || ' · ' || NEW.reason ||
    CASE WHEN coalesce(btrim(NEW.notes), '') <> '' THEN ' — ' || btrim(NEW.notes) ELSE '' END;

  IF v_existing.id IS NOT NULL AND v_existing.status = 'resolvida' THEN
    -- A resolução permanece registrada no turno seguinte; evita descaracterizá-la.
    IF NOT NEW.generate_pending OR v_existing.description IS DISTINCT FROM v_description THEN
      RAISE EXCEPTION 'Pendência concluída: a parada original não pode ser descaracterizada';
    END IF;
    RETURN NEW;
  END IF;

  IF NOT NEW.generate_pending THEN
    DELETE FROM public.issues WHERE origin = 'parada' AND origin_id = NEW.id;
  ELSIF v_existing.id IS NULL THEN
    INSERT INTO public.issues (
      shift_id, origin, origin_id, description, created_by, operator_name
    ) VALUES (
      NEW.shift_id, 'parada', NEW.id, v_description, NEW.created_by, NEW.operator_name
    );
  ELSIF v_existing.description IS DISTINCT FROM v_description THEN
    UPDATE public.issues SET description = v_description WHERE id = v_existing.id;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.sync_downtime_issue() FROM PUBLIC, anon;
DROP TRIGGER IF EXISTS pilot_downtime_issue ON public.downtime_records;
CREATE TRIGGER pilot_downtime_issue
  AFTER INSERT OR UPDATE OR DELETE ON public.downtime_records
  FOR EACH ROW EXECUTE FUNCTION public.sync_downtime_issue();

-- As políticas de acesso existentes continuam em vigor.
COMMIT;

SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'downtime_records'
  AND column_name = 'generate_pending';
