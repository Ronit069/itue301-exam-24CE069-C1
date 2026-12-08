const path = require('path');
const dotenv = require('dotenv');

dotenv.config();
if (!process.env.MONGO_URI) {
  dotenv.config({ path: path.resolve(__dirname, '../.env') });
}

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Patel',
    specialization: 'Orthopedics',
    consultationFee: 650,
    isAvailable: true,
  },
  {
    name: 'Dr. Neha Verma',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: false,
  },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  for (const docData of SEED_DOCTORS) {
    await Doctor.findOneAndUpdate(
      { name: docData.name },
      { $setOnInsert: docData },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${SEED_DOCTORS.length} doctors (including unavailable Dr. Neha Verma)`);

  const doctorEmail = 'doctor@medislot.com';
  const existingDoctorUser = await User.findOne({ email: doctorEmail });
  if (!existingDoctorUser) {
    const hashedPassword = await bcrypt.hash('doctor123', 10);
    await User.create({
      name: 'Dr. Aarav Mehta',
      email: doctorEmail,
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor',
    });
    console.log('Created doctor user: doctor@medislot.com (role: doctor)');
  } else {
    console.log('Doctor user already exists: doctor@medislot.com');
  }

  const patientEmail = 'patient@medislot.com';
  const existingPatientUser = await User.findOne({ email: patientEmail });
  if (!existingPatientUser) {
    const hashedPassword = await bcrypt.hash('patient123', 10);
    await User.create({
      name: 'Riya Desai',
      email: patientEmail,
      password: hashedPassword,
      phone: '9123456789',
      role: 'patient',
    });
    console.log('Created sample patient user: patient@medislot.com (role: patient)');
  } else {
    console.log('Sample patient user already exists: patient@medislot.com');
  }

  await mongoose.disconnect();
  console.log('Seeding completed');
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
