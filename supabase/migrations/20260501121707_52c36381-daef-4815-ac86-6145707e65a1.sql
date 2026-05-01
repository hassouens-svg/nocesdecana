
ALTER TABLE public.gift_items ADD COLUMN IF NOT EXISTS reservation_note text;

ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS photo_shape text NOT NULL DEFAULT 'square';
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS program_style text NOT NULL DEFAULT 'timeline';
ALTER TABLE public.weddings ADD COLUMN IF NOT EXISTS room_canvas jsonb NOT NULL DEFAULT '{"shapes":[],"annotations":[]}'::jsonb;

ALTER TABLE public.plan_tables ADD COLUMN IF NOT EXISTS rotation integer NOT NULL DEFAULT 0;
