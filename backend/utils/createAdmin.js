const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');

dotenv.config();

const createAdmin = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not defined in .env');
  }

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  const email = 'admin@gmail.com';
  const password = 'Bsece123';

  const existingAdmin = await User.findOne({ email }).select('+password');

  if (existingAdmin) {
    existingAdmin.name = 'System Admin';
    existingAdmin.password = password;
    existingAdmin.role = 'admin';
    existingAdmin.isActive = true;
    await existingAdmin.save();
    console.log(`Updated admin account: ${email}`);
  } else {
    await User.create({
      name: 'System Admin',
      email,
      password,
      role: 'admin',
      isActive: true,
    });
    console.log(`Created admin account: ${email}`);
  }

  await mongoose.disconnect();
};

createAdmin().catch(async (error) => {
  console.error(`Failed to create admin account: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

