ALTER TABLE public.team_poles ADD COLUMN IF NOT EXISTS mission text, ADD COLUMN IF NOT EXISTS description text, ADD COLUMN IF NOT EXISTS responsible_member_id uuid REFERENCES public.team_members(id) ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS comment text;
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_status_check;
ALTER TABLE public.tasks ADD CONSTRAINT tasks_status_check CHECK (status = ANY (ARRAY['todo'::text,'in_progress'::text,'waiting'::text,'done'::text,'late'::text]));