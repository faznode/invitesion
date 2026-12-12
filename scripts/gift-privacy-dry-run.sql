-- F.2: run on an authorized staging copy as a read-only role. No write mode.
-- A version is not a live invitation; counting it separately flags risk on restore.
WITH sources AS (
  SELECT CASE
    WHEN deleted_at IS NOT NULL THEN 'deleted'
    WHEN status = 'PUBLISHED' THEN 'published'
    WHEN status = 'DRAFT' THEN 'draft'
    WHEN status = 'EXPIRED' THEN 'expired'
    ELSE 'other'
  END AS source, config
  FROM public.invitations
  UNION ALL
  SELECT 'version', config FROM public.invitation_versions
), sections AS (
  SELECT source, config -> 'gift' AS gift,
    config IS NOT NULL AND jsonb_typeof(config) <> 'object' AS bad_root
  FROM sources
), classified AS (
  SELECT source,
    CASE
      WHEN bad_root OR jsonb_typeof(gift) <> 'object'
        OR jsonb_typeof(gift -> 'personalOnly') <> 'boolean'
        OR jsonb_typeof(gift -> 'enabled') <> 'boolean'
        OR jsonb_typeof(gift -> 'accounts') <> 'array'
        OR jsonb_typeof(gift -> 'qrisImageUrl') <> 'string' THEN 'review_shape'
      WHEN NOT (coalesce(gift -> 'accounts', '[]'::jsonb) <> '[]'::jsonb
        OR btrim(coalesce(gift ->> 'qrisImageUrl', '')) <> '') THEN 'no_details'
      WHEN gift -> 'personalOnly' = 'true'::jsonb THEN 'personal_only'
      WHEN gift ? 'personalOnly' THEN 'stored_false'
      ELSE 'unset'
    END AS visibility,
    gift -> 'enabled' = 'true'::jsonb AS enabled
  FROM sections
)
SELECT source, visibility, count(*) AS rows,
  count(*) FILTER (WHERE enabled) AS enabled_rows
FROM classified
GROUP BY source, visibility
ORDER BY source, visibility;
