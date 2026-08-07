ALTER TABLE public.meeting_minutes ADD COLUMN IF NOT EXISTS mission text;

ALTER TABLE public.platform_config ADD COLUMN IF NOT EXISTS checklist_template_enabled boolean NOT NULL DEFAULT false;