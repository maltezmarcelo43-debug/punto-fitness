ALTER TABLE public.brands ADD COLUMN logo_scale integer NOT NULL DEFAULT 100;
ALTER TABLE public.brands ADD CONSTRAINT brands_logo_scale_range CHECK (logo_scale BETWEEN 80 AND 220);
UPDATE public.brands SET logo_scale = CASE id
  WHEN 'a2daec47-b881-48d7-99ea-d1c85a6a44e6'::uuid THEN 220
  WHEN 'ae87f61c-96a3-4f82-8242-5fecb696b514'::uuid THEN 140
  WHEN 'cf708e69-8f00-4d2c-9eeb-07228ff83b78'::uuid THEN 220
  ELSE 100 END;
COMMENT ON COLUMN public.brands.logo_scale IS 'Band logo size percentage, 80–220; renderer preserves proportions and caps visible artwork to the stage.';