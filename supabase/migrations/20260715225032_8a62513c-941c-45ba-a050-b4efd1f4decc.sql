ALTER TABLE public.menus DROP CONSTRAINT IF EXISTS menus_moment_check;
ALTER TABLE public.menus ADD CONSTRAINT menus_moment_check CHECK (moment IN ('Déjeuner','Cocktail','Dîner','Brunch lendemain','dejeuner','cocktail','diner','brunch'));
ALTER TABLE public.menus ADD COLUMN IF NOT EXISTS show_on_public boolean NOT NULL DEFAULT true;