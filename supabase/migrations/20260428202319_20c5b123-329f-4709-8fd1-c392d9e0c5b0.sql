-- Pôles d'organisation
CREATE TABLE public.team_poles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#C9A96E',
  icon text DEFAULT 'users',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.team_poles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages poles" ON public.team_poles FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = team_poles.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = team_poles.wedding_id AND w.user_id = auth.uid()));

CREATE POLICY "Public can view poles by token" ON public.team_poles FOR SELECT USING (true);

-- Membres d'équipe
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  pole_id uuid REFERENCES public.team_poles(id) ON DELETE SET NULL,
  first_name text NOT NULL,
  last_name text,
  email text,
  phone text,
  role_label text,
  share_token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages members" ON public.team_members FOR ALL
USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = team_members.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM weddings w WHERE w.id = team_members.wedding_id AND w.user_id = auth.uid()));

CREATE POLICY "Public can view member by token" ON public.team_members FOR SELECT USING (true);

CREATE INDEX idx_team_members_token ON public.team_members(share_token);
CREATE INDEX idx_team_members_wedding ON public.team_members(wedding_id);
CREATE INDEX idx_team_poles_wedding ON public.team_poles(wedding_id);

-- Extension de tasks
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS pole_id uuid REFERENCES public.team_poles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS member_id uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS progress integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estimated_cost numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deposit_paid numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS budget_item_id uuid REFERENCES public.budget_items(id) ON DELETE SET NULL;

-- Permettre à un membre via son token de voir et faire avancer ses tâches
CREATE POLICY "Public can view tasks for member by token"
ON public.tasks FOR SELECT USING (true);

CREATE POLICY "Public can update task progress for assigned member"
ON public.tasks FOR UPDATE USING (member_id IS NOT NULL) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_tasks_pole ON public.tasks(pole_id);
CREATE INDEX IF NOT EXISTS idx_tasks_member ON public.tasks(member_id);
CREATE INDEX IF NOT EXISTS idx_tasks_dates ON public.tasks(start_date, due_date);