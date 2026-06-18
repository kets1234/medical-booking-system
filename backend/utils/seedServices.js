const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Service = require('../models/Service');

dotenv.config();

const services = [
  {
    name: 'General Consultation',
    description: 'Routine medical consultation and primary care assessment.',
    durationMinutes: 30,
    price: 500,
  },
  {
    name: 'Follow-up Checkup',
    description: 'Follow-up appointment for existing care plans.',
    durationMinutes: 20,
    price: 350,
  },
  {
    name: 'Specialist Consultation',
    description: 'Consultation with a specialist doctor.',
    durationMinutes: 45,
    price: 900,
  },
];

const seedServices = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not defined in .env');
  }

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  for (const service of services) {
    await Service.findOneAndUpdate({ name: service.name }, service, {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
    });
  }

  console.log(`Seeded ${services.length} services`);
  await mongoose.disconnect();
};

seedServices().catch(async (error) => {
  console.error(`Failed to seed services: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
