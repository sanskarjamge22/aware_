import { upsertSeededRoleUser } from '../services/storeService.js';

async function main() {
  const modEmail = process.env.QA_MOD_EMAIL || 'moderator@airaware.test';
  const modPass = process.env.QA_MOD_PASSWORD || 'ModeratorPass123!';
  const adminEmail = process.env.QA_ADMIN_EMAIL || 'admin@airaware.test';
  const adminPass = process.env.QA_ADMIN_PASSWORD || 'AdminPass123!';

  const mod = await upsertSeededRoleUser(modEmail, 'QA Moderator', modPass, 'moderator');
  const admin = await upsertSeededRoleUser(adminEmail, 'QA Administrator', adminPass, 'admin');

  console.log(`Seeded QA roles: moderator=${mod.email} (${mod.role}), admin=${admin.email} (${admin.role})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
