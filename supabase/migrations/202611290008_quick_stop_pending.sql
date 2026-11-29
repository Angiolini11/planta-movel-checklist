-- V6.2: pendência rápida diretamente na parada, sem editar observações.
-- PRÉ-REQUISITO: migração V6.1 202611290007_pending_stops.sql aplicada.
-- Não apaga dados nem altera registros existentes. Executar uma vez no SQL Editor.
BEGIN;
ALTER TABLE public.downtime_records
 ADD COLUMN IF NOT EXISTS pending_details text;

ALTER TABLE public.downtime_records DROP CONSTRAINT IF EXISTS downtime_pending_details;
ALTER TABLE public.downtime_records ADD CONSTRAINT downtime_pending_details
 CHECK (NOT generate_pending OR
  length(btrim(coalesce(notes,''))) >= 3 OR
  length(btrim(coalesce(pending_details,''))) >= 3);

ALTER TABLE public.downtime_records DROP CONSTRAINT IF EXISTS downtime_pending_details_maxlength;
ALTER TABLE public.downtime_records ADD CONSTRAINT downtime_pending_details_maxlength
 CHECK (pending_details IS NULL OR length(pending_details)<=2000);

-- Continuação das regras existentes: pendência de parada é vinculada pelo origin_id.
CREATE OR REPLACE FUNCTION public.sync_downtime_issue()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $function$
DECLARE
 v_source_id uuid;
 v_existing public.issues%ROWTYPE;
 v_description text;
BEGIN
 v_source_id := CASE WHEN TG_OP='DELETE' THEN OLD.id ELSE NEW.id END;
 SELECT * INTO v_existing FROM public.issues
   WHERE origin='parada' AND origin_id=v_source_id
   ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
 IF TG_OP='DELETE' THEN
   IF v_existing.id IS NOT NULL AND v_existing.status='resolvida' THEN
      RAISE EXCEPTION 'Pendência concluída: não é possível anular a parada original';
   END IF;
   DELETE FROM public.issues WHERE origin='parada' AND origin_id=v_source_id;
   RETURN OLD;
 END IF;

 v_description := 'Parada · ' || NEW.affected || ' · ' || NEW.reason ||
    CASE WHEN coalesce(btrim(NEW.notes),'')<>'' THEN ' — '||btrim(NEW.notes) ELSE '' END ||
    CASE WHEN coalesce(btrim(NEW.pending_details),'')<>'' THEN
       ' | Pendente para o próximo turno: '||btrim(NEW.pending_details) ELSE '' END;

 IF v_existing.id IS NOT NULL AND v_existing.status='resolvida' THEN
    IF NOT NEW.generate_pending OR v_existing.description IS DISTINCT FROM v_description THEN
       RAISE EXCEPTION 'Pendência concluída: a parada original não pode ser descaracterizada';
    END IF;
    RETURN NEW;
 END IF;
 IF NOT NEW.generate_pending THEN
    DELETE FROM public.issues WHERE origin='parada' AND origin_id=NEW.id;
 ELSIF v_existing.id IS NULL THEN
    INSERT INTO public.issues(shift_id,origin,origin_id,description,created_by,operator_name)
      VALUES (NEW.shift_id,'parada',NEW.id,v_description,NEW.created_by,NEW.operator_name);
 ELSIF v_existing.description IS DISTINCT FROM v_description THEN
    UPDATE public.issues SET description=v_description WHERE id=v_existing.id;
 END IF;
 RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.sync_downtime_issue() FROM PUBLIC,anon;
-- O trigger pilot_downtime_issue já criado na V6.1 usa essa função atualizada.
COMMIT;
SELECT column_name FROM information_schema.columns WHERE table_schema='public'
 AND table_name='downtime_records' AND column_name='pending_details';
