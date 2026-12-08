import type { FontPairing, SectionOrderOption } from '@/lib/invitation/family-manifest';
import type { ArtRole, OwnerReviewStatus } from '@/lib/invitation/catalog-admin-view';
import type { TemplateTier } from '@/lib/invitation/templates';

type Copy = {
  kicker: string;
  title: string;
  lead: string;
  /** Text around the gate's command, which the page sets in `<code>`. */
  gate: { before: string; after: string };
  readOnly: string;
  summary: {
    label: string;
    entries: string;
    valid: string;
    invalid: string;
    artFiles: string;
    ownerPending: (pending: number, files: number) => string;
    agentReviewed: (reviewed: number, files: number) => string;
    seeded: (seeded: number, total: number) => string;
    notSeeded: (count: number) => string;
    premiumMismatch: (count: number) => string;
  };
  invalidHeading: string;
  identityHeading: string;
  tableCaption: string;
  filter: {
    label: string;
    all: string;
    search: string;
    placeholder: string;
    submit: string;
    reset: string;
    empty: string;
    showing: (shown: number, total: number) => string;
  };
  columns: { theme: string; category: string; tier: string; palette: string; art: string; review: string; database: string; status: string };
  status: { valid: string; invalid: (problems: number) => string };
  review: Record<OwnerReviewStatus, string>;
  database: { row: (id: number) => string; notSeeded: string; premiumDiffers: string };
  files: (count: number) => string;
  /** ADR-O22: the mark on a template of an excluded category. */
  excluded: string;
  tiers: Record<TemplateTier, string>;
  entitlement: Record<'standard' | 'premium', string>;
  paletteTier: Record<'standard' | 'premium', string>;
  orphanHeading: string;
  orphanLead: string;
  orphanRow: (id: number, name: string, premium: boolean) => string;
  inspect: (name: string) => string;
  detail: {
    back: string;
    publicPreview: string;
    newTab: string;
    /** Shown in place of the public preview link for a template of an excluded category (B.12). */
    noPublicPage: string;
    problemsHeading: string;
    problemsLead: string;
    candidate: string;
    identity: string;
    fields: {
      templateId: string;
      slug: string;
      category: string;
      styleTags: string;
      motif: string;
      locales: string;
      defaultLocale: string;
      taglineId: string;
      taglineEn: string;
      schemaVersion: string;
    };
    tierHeading: string;
    tier: string;
    entitlement: string;
    entitlementNote: string;
    database: string;
    databaseAgrees: string;
    paletteHeading: string;
    paletteId: string;
    tokens: string;
    cardPalette: string;
    cardAccentNote: string;
    sectionsHeading: string;
    choicesHeading: string;
    choicesLead: string;
    families: string;
    legacyDefault: string;
    legacyDefaultValue: string;
    sectionOrders: string;
    defaultMarker: string;
    fontPairings: string;
    palettes: (count: number) => string;
    ownPalette: string;
    artHeading: string;
    artPool: string;
    selfHosted: string;
    selfHostedValue: string;
    roles: Record<ArtRole, string>;
    altFor: (roles: string, name: string) => string;
    size: (width: number, height: number, bytes: number) => string;
    sha256: string;
    sourceId: string;
    prompt: string;
    originalSha256: string;
    crop: string;
    notRegistered: string;
    provenanceHeading: string;
    provenance: {
      license: string;
      provenance: string;
      author: string;
      attribution: string;
      generator: string;
      created: string;
      derivation: string;
      review: string;
    };
    reviewHeading: string;
    reviewAgent: (reviewed: number, files: number) => string;
    reviewOwner: (status: OwnerReviewStatus, pending: number, files: number) => string;
    reviewPublishing: string;
    manifestHeading: string;
    manifestToggle: string;
  };
  orders: Record<SectionOrderOption, string>;
  pairings: Record<FontPairing, string>;
};

export const CATALOG_ADMIN_COPY: Copy = {
  kicker: 'Catalog',
  title: 'Themes',
  lead: 'Each catalog theme’s manifest, derived from the theme registry, the palette tokens and the art register.',
  gate: { before: 'The release gate ', after: ' checks the same manifests and every art file byte for byte.' },
  readOnly: 'Read-only. This console changes no theme, preset or invitation. Publishing themes from the console is not available yet: it needs a recorded owner review.',
  summary: {
    label: 'Catalog summary',
    entries: 'Entries',
    valid: 'Valid',
    invalid: 'Invalid',
    artFiles: 'Art files',
    ownerPending: (pending, files) => `Owner review pending for ${pending} of ${files} files`,
    agentReviewed: (reviewed, files) => `Agent self-review recorded for ${reviewed} of ${files} files (ADR-O09)`,
    seeded: (seeded, total) => `${seeded} of ${total} themes have a row in the templates table`,
    notSeeded: (count) => `${count} themes not synced to the database`,
    premiumMismatch: (count) => `${count} rows whose premium flag differs from the tier`,
  },
  invalidHeading: 'Refused manifests',
  identityHeading: 'Catalog identity problems',
  tableCaption: 'Every catalog theme with its manifest status',
  filter: {
    label: 'Filter templates by category',
    all: 'All',
    search: 'Search templates',
    placeholder: 'Name or slug…',
    submit: 'Search',
    reset: 'Reset filters',
    empty: 'No templates match these filters.',
    showing: (shown, total) => `Showing ${shown} of ${total} templates.`,
  },
  columns: { theme: 'Theme', category: 'Category', tier: 'Tier → entitlement', palette: 'Palette', art: 'Art', review: 'Review', database: 'Database', status: 'Status' },
  status: { valid: 'Valid', invalid: (problems) => `Invalid (${problems} ${problems === 1 ? 'problem' : 'problems'})` },
  review: { pending: 'Owner: pending', approved: 'Owner: approved', unrecorded: 'No review record', 'no-files': 'No files' },
  database: { row: (id) => `Row #${id}`, notSeeded: 'Not synced', premiumDiffers: 'Premium flag differs' },
  files: (count) => `${count} ${count === 1 ? 'file' : 'files'}`,
  excluded: 'Excluded',
  tiers: { free: 'Free', premium: 'Premium', signature: 'Signature' },
  entitlement: { standard: 'Standard', premium: 'Premium' },
  paletteTier: { standard: 'Standard palette', premium: 'Premium palette' },
  orphanHeading: 'Database rows without a catalog entry',
  orphanLead: 'Invitations that reference these rows keep rendering from their stored configuration.',
  orphanRow: (id, name, premium) => `#${id} ${name} (${premium ? 'premium' : 'free'})`,
  inspect: (name) => `Inspect ${name}`,
  detail: {
    back: 'All themes',
    publicPreview: 'Open the public preview',
    newTab: '(new tab)',
  noPublicPage: 'Excluded category: this theme has no public page and cannot start a new invitation. Invitations already made with it keep working.',
    problemsHeading: 'Validation problems',
    problemsLead: 'This manifest is refused and left out of the catalog manifests. Its derived candidate is shown as is below.',
    candidate: 'Manifest candidate (JSON)',
    identity: 'Identity',
    fields: {
      templateId: 'ID (config.theme.templateId)',
      slug: 'Public slug',
      category: 'Category',
      styleTags: 'Styles',
      motif: 'Motif',
      locales: 'Languages',
      defaultLocale: 'Default language',
      taglineId: 'Tagline (ID)',
      taglineEn: 'Tagline (EN)',
      schemaVersion: 'Schema version',
    },
    tierHeading: 'Tier and entitlement',
    tier: 'Tier',
    entitlement: 'Invitation entitlement',
    entitlementNote: 'The entitlement follows the tier, exactly as checkout prices it.',
    database: 'Database row',
    databaseAgrees: 'premium flag agrees with the tier',
    paletteHeading: 'Palette',
    paletteId: 'Palette',
    tokens: 'Guest-page tokens (palettes.ts)',
    cardPalette: 'Catalog card palette',
    cardAccentNote: 'The card accent draws keylines and ornaments only, never text.',
    sectionsHeading: 'Preset sections',
    choicesHeading: 'Appearance choices (G-041)',
    choicesLead: 'The choices an invitation started from this theme may make; the writers refuse anything else.',
    families: 'Design families',
    legacyDefault: 'Layout without a family',
    legacyDefaultValue: 'Classic (default)',
    sectionOrders: 'Section orders',
    defaultMarker: 'default',
    fontPairings: 'Font pairings',
    palettes: (count) => `Palettes offered (${count})`,
    ownPalette: 'theme palette',
    artHeading: 'Art and provenance (G-016)',
    artPool: 'Art pool',
    selfHosted: 'Serving',
    selfHostedValue: 'Same origin (/theme-art/)',
    roles: { card: 'card', cover: 'cover', gallery: 'gallery' },
    altFor: (roles, name) => `${roles.charAt(0).toUpperCase()}${roles.slice(1)} art for the ${name} theme`,
    size: (width, height, bytes) => `${width} × ${height} px · ${bytes.toLocaleString('en-US')} bytes`,
    sha256: 'File SHA-256',
    sourceId: 'Register entry',
    prompt: 'Generator prompt',
    originalSha256: 'Original SHA-256',
    crop: 'Reviewed crop',
    notRegistered: 'Not recorded in the art register',
    provenanceHeading: 'Provenance',
    provenance: {
      license: 'Licence',
      provenance: 'Provenance',
      author: 'Author',
      attribution: 'Attribution',
      generator: 'Generator',
      created: 'Created',
      derivation: 'Derivation',
      review: 'Review',
    },
    reviewHeading: 'Review status',
    reviewAgent: (reviewed, files) => `Agent self-review recorded for ${reviewed} of ${files} files (ADR-O09).`,
    reviewOwner: (status, pending, files) =>
      status === 'approved'
        ? `Owner approval recorded for ${files} files.`
        : status === 'pending'
          ? `Owner review pending for ${pending} of ${files} files.`
          : 'No owner review is recorded for these files.',
    reviewPublishing: 'Publishing from the console needs a recorded owner review and is not available yet.',
    manifestHeading: 'Manifest',
    manifestToggle: 'Show the manifest (JSON)',
  },
  orders: { standard: 'Default order', 'story-first': 'Story & gallery first', 'photos-last': 'Gallery last' },
  pairings: { 'serif-display': 'Serif headings', sans: 'Sans for all text' },
};
