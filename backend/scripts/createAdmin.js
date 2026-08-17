// One-off script to provision the first admin account.
// Usage: node scripts/createAdmin.js <phone> <password> [name]
require('dotenv').config();
const bcrypt = require('bcryptjs');
const sequelize = require('../src/config/database');
const User = require('../src/models/User');

async function main() {
  const [phone, password, name] = process.argv.slice(2);
  if (!phone || !password) {
    console.error('Usage: node scripts/createAdmin.js <phone> <password> [name]');
    process.exit(1);
  }
  await sequelize.authenticate();
  const [user, created] = await User.findOrCreate({
    where: { phone },
    defaults: { name: name || 'Admin', phone, password_hash: password, role: 'admin', is_active: true, is_verified: true },
  });
  if (!created) {
    // beforeCreate hashes on insert only — hash manually for the update path
    await user.update({ role: 'admin', password_hash: await bcrypt.hash(password, 12), is_active: true });
  }
  console.log(`Admin ready: id=${user.id} phone=${user.phone} ${created ? '(created)' : '(updated existing)'}`);
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });
