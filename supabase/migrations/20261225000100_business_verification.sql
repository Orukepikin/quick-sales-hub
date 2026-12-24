CREATE TABLE public.business_verifications (
  user_id text PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  cac_object_path text NOT NULL CHECK (length(trim(cac_object_path)) > 0),
  address_object_path text NOT NULL CHECK (length(trim(address_object_path)) > 0),
  status text NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'REVOKED')),
  reviewed_by text REFERENCES public.users(id) ON DELETE RESTRICT,
  reviewed_at timestamptz,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  CHECK (cac_object_path <> address_object_path),
  CHECK (
    (status = 'PENDING' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status <> 'PENDING' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
  )
);

ALTER TABLE public.business_verifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.business_verifications FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_verifications TO service_role;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('business-verification-private', 'business-verification-private', false, 3145728,
        ARRAY['application/pdf', 'image/jpeg', 'image/png']);
