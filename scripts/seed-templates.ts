/**
 * Project the mock catalog from lib/invitation/templates.ts into the templates table so invitations and orders can
 * reference it. Repeated runs update the same rows in place. This does not enroll any design in the asset bank.
 *
 * Run: pnpm db:seed:templates
 */
import { client } from '@/lib/db/drizzle';
import { syncTemplateCatalog } from '@/lib/invitation/template-sync';

async function main() {
  const { created, updated, total } = await syncTemplateCatalog();
  console.log(`Theme catalog synced. created=${created} updated=${updated} total=${total}`);
}

main()
  .catch((error) => {
    console.error('Template sync failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
