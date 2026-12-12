-- Loaded only by verify-existing-data.ts into a new loopback database at migration 0031.
BEGIN;
INSERT INTO users (email) VALUES ('recovery@example.invalid');

WITH originals AS (
  SELECT DISTINCT ON (category) id, category, default_config
  FROM templates WHERE category IN ('wedding', 'holiday-gathering', 'aqiqah-khitanan', 'tahlilan', 'syukuran')
  ORDER BY category, id
), periods AS (
  SELECT 'active' AS state, now() + interval '1 day' AS expires
  UNION ALL SELECT 'expired', now() - interval '1 day'
)
INSERT INTO invitations (user_id, template_id, slug, event_type, status, config, published_at, expires_at)
SELECT users.id, originals.id, 'restore-' || category || '-' || state,
  CASE category WHEN 'wedding' THEN 'wedding' WHEN 'aqiqah-khitanan' THEN 'aqiqah' ELSE 'tasyakuran' END,
  'PUBLISHED', default_config || '{
    "events":[{"title":"Recovery reception","startAt":"2035-05-20T12:00:00+07:00","venueName":"Example Hall"}],
    "gift":{"enabled":true,"accounts":[{"kind":"bank","label":"Example","holder":"Fixture","number":"0000000000"}]}
  }'::jsonb,
  expires - interval '12 months', expires
FROM users CROSS JOIN originals CROSS JOIN periods WHERE users.email = 'recovery@example.invalid';

INSERT INTO guests (invitation_id, name, slug, link_token)
SELECT id, 'Sample Guest', 'legacy', NULL FROM invitations
UNION ALL SELECT id, 'Second Guest', 'second', left(md5(slug), 22) FROM invitations;

INSERT INTO guest_messages (invitation_id, name, message)
SELECT id, 'Sample Guest', 'Recovery fixture message' FROM invitations;

INSERT INTO invitation_versions (invitation_id, version_no, config, created_by, is_live)
SELECT id, 1, config - 'theme', 'customer', false FROM invitations
UNION ALL SELECT id, 2, config, 'customer', true FROM invitations;

INSERT INTO media_assets (invitation_id, type, url)
SELECT id, 'photo', '/media/' || id || '/' || left(md5(slug), 24) || '.png' FROM invitations;

INSERT INTO orders (user_id, invitation_id, template_id, amount, rail, reference, status, paid_at)
SELECT user_id, id, template_id, 10000, 'qris', 'fixture-' || id,
  CASE WHEN id % 2 = 0 THEN 'PAID' ELSE 'PENDING' END,
  CASE WHEN id % 2 = 0 THEN published_at END
FROM invitations;
COMMIT;
