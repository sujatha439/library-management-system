const readline = require('readline');
const connectDB = require('../config/db');
const User = require('../models/User');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));

const run = async () => {
  await connectDB();

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    console.log(`An admin account already exists (${existingAdmin.email}).`);
    rl.close();
    process.exit(0);
  }

  const argName = process.argv[2];
  const argEmail = process.argv[3];
  const argPassword = process.argv[4];

  const name = argName || (await ask('Admin Full Name: '));
  const email = argEmail || (await ask('Admin Email: '));
  const password = argPassword || (await ask('Admin Password (min 6 chars): '));

  if (!name || !email || !password || password.length < 6) {
    console.error('Invalid inputs. Name, email, and password (min 6 chars) are required.');
    rl.close();
    process.exit(1);
  }

  const admin = await User.create({
    name,
    email,
    password,
    role: 'admin',
    memberId: 'ADM-001',
    department: 'Library Administration',
  });

  console.log(`Admin account created successfully: ${admin.email} (${admin.memberId})`);
  rl.close();
  process.exit(0);
};

run().catch((err) => {
  console.error('Create admin failed:', err.message);
  rl.close();
  process.exit(1);
});
