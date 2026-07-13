
CREATE TABLE public.savings_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name text NOT NULL,
  participants text[] NOT NULL DEFAULT '{}',
  monthly_amount numeric NOT NULL DEFAULT 0,
  duration_months integer NOT NULL DEFAULT 12,
  start_date date NOT NULL,
  end_date date NOT NULL,
  target_amount numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_plans TO authenticated;
GRANT ALL ON public.savings_plans TO service_role;

ALTER TABLE public.savings_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their savings plans"
ON public.savings_plans FOR ALL
USING (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = savings_plans.wedding_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.weddings w WHERE w.id = savings_plans.wedding_id AND w.user_id = auth.uid()));

CREATE TRIGGER trg_savings_plans_updated_at
BEFORE UPDATE ON public.savings_plans
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.savings_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.savings_plans(id) ON DELETE CASCADE,
  participant text,
  period_month date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  paid boolean NOT NULL DEFAULT false,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, participant, period_month)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_contributions TO authenticated;
GRANT ALL ON public.savings_contributions TO service_role;

ALTER TABLE public.savings_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their savings contributions"
ON public.savings_contributions FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.savings_plans sp
  JOIN public.weddings w ON w.id = sp.wedding_id
  WHERE sp.id = savings_contributions.plan_id AND w.user_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.savings_plans sp
  JOIN public.weddings w ON w.id = sp.wedding_id
  WHERE sp.id = savings_contributions.plan_id AND w.user_id = auth.uid()
));

CREATE TRIGGER trg_savings_contributions_updated_at
BEFORE UPDATE ON public.savings_contributions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_savings_plans_wedding ON public.savings_plans(wedding_id);
CREATE INDEX idx_savings_contributions_plan ON public.savings_contributions(plan_id);
