/**
 * Demonstration data for local development only.
 * Every account below is clearly a sample and must never be used in production.
 * Run with: npm run seed
 */
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
(await import('dotenv')).config({ path: path.resolve(__dirname, '../.env') });

const { connectDB, disconnectDB } = await import('../config/db.js');
const { User } = await import('../models/User.js');
const { Donor } = await import('../models/Donor.js');
const { BloodRequest } = await import('../models/BloodRequest.js');
const { Notification } = await import('../models/Notification.js');

const DEMO_DONOR_PASSWORD = 'Donor@123';
const DEMO_REQUESTER_PASSWORD = 'Requester@123';

const donors = [
  ['Aarav Sharma', 'aarav.sharma@example.in', '9876543210', 'O+', 'New Delhi', 'Delhi', '110001', true, 'verified', 4],
  ['Priya Nair', 'priya.nair@example.in', '9876543211', 'A+', 'Mumbai', 'Maharashtra', '400001', true, 'verified', 2],
  ['Rohan Verma', 'rohan.verma@example.in', '9876543212', 'B+', 'Bengaluru', 'Karnataka', '560001', true, 'verified', 6],
  ['Sneha Iyer', 'sneha.iyer@example.in', '9876543213', 'AB+', 'Chennai', 'Tamil Nadu', '600001', true, 'verified', 1],
  ['Imran Khan', 'imran.khan@example.in', '9876543214', 'O-', 'Hyderabad', 'Telangana', '500001', true, 'verified', 3],
  ['Kavya Reddy', 'kavya.reddy@example.in', '9876543215', 'A-', 'Pune', 'Maharashtra', '411001', true, 'verified', 0],
  ['Arjun Mehta', 'arjun.mehta@example.in', '9876543216', 'B-', 'Jaipur', 'Rajasthan', '302001', false, 'verified', 5],
  ['Meera Joshi', 'meera.joshi@example.in', '9876543217', 'AB-', 'Ahmedabad', 'Gujarat', '380001', true, 'pending', 0],
  ['Vikram Singh', 'vikram.singh@example.in', '9876543218', 'O+', 'Lucknow', 'Uttar Pradesh', '226001', true, 'verified', 2],
  ['Ananya Das', 'ananya.das@example.in', '9876543219', 'B+', 'Kolkata', 'West Bengal', '700001', true, 'verified', 1],
  ['Dev Patel', 'dev.patel@example.in', '9876543220', 'A+', 'Surat', 'Gujarat', '395001', false, 'pending', 0],
  ['Riya Kapoor', 'riya.kapoor@example.in', '9876543221', 'AB+', 'Chandigarh', 'Punjab', '160001', true, 'verified', 3],
];

const requesters = [
  ['Rahul Bhatt', 'rahul.bhatt@example.in', '9876543230', 'New Delhi', 'Delhi', '110016'],
  ['Fatima Sheikh', 'fatima.sheikh@example.in', '9876543231', 'Mumbai', 'Maharashtra', '400050'],
  ['Nikhil Rao', 'nikhil.rao@example.in', '9876543232', 'Bengaluru', 'Karnataka', '560034'],
];

async function run() {
  await connectDB();
  console.info('[seed] Clearing existing demonstration data...');
  await Promise.all([
    User.deleteMany({}),
    Donor.deleteMany({}),
    BloodRequest.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@bloodbridge.dev';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const admin = await User.create({
    name: process.env.ADMIN_NAME || 'BloodBridge Administrator',
    email: adminEmail,
    phone: '9999999999',
    password: adminPassword,
    role: 'admin',
  });
  console.info(`[seed] Admin: ${adminEmail} / ${adminPassword}`);

  const createdDonors = [];
  for (const [name, email, phone, group, city, state, pin, available, verification, donations] of donors) {
    const user = await User.create({ name, email, phone, password: DEMO_DONOR_PASSWORD, role: 'donor' });
    const donor = await Donor.create({
      userId: user._id,
      bloodGroup: group,
      dateOfBirth: new Date('1995-06-15'),
      gender: 'prefer-not-to-say',
      city: city.toLowerCase(),
      state: state.toLowerCase(),
      pincode: pin,
      address: 'Demonstration address — not a real location',
      isAvailable: available,
      verificationStatus: verification,
      verifiedAt: verification === 'verified' ? new Date() : undefined,
      contactConsent: false,
      consent: true,
      totalDonations: donations,
      lastDonationDate: donations ? new Date('2025-11-10') : undefined,
    });
    createdDonors.push(donor);
  }

  const createdRequesters = [];
  for (const [name, email, phone, city, state, pin] of requesters) {
    const user = await User.create({
      name,
      email,
      phone,
      password: DEMO_REQUESTER_PASSWORD,
      role: 'requester',
    });
    createdRequesters.push({ user, city, state, pin });
  }

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const requestData = [
    ['Aditi Sharma', 'O+', 2, 'Fortis Hospital', 'New Delhi', 'Delhi', '110016', 'critical', 'pending', 1, 'Thalassemia patient, needs units urgently.'],
    ['Ravi Kumar', 'B+', 1, 'Apollo Hospital', 'Bengaluru', 'Karnataka', '560034', 'urgent', 'pending', 1, 'Post-surgery requirement.'],
    ['Salma Begum', 'A-', 3, 'Lilavati Hospital', 'Mumbai', 'Maharashtra', '400050', 'critical', 'contacted', 2, 'Demonstration record.'],
    ['Arnav Gupta', 'AB+', 1, 'Max Hospital', 'New Delhi', 'Delhi', '110001', 'routine', 'fulfilled', 5, 'Demonstration record.'],
    ['Neha Patil', 'O-', 2, 'Ruby Hall Clinic', 'Pune', 'Maharashtra', '411001', 'urgent', 'pending', 0, 'Demonstration record.'],
    ['Sanjay Verma', 'B-', 1, 'AIIMS', 'New Delhi', 'Delhi', '110029', 'urgent', 'pending', 3, 'Demonstration record.'],
    ['Tara Bose', 'A+', 4, 'AMRI Hospital', 'Kolkata', 'West Bengal', '700001', 'critical', 'flagged', 7, 'Marked as a sample fraudulent report for admin testing.'],
  ];

  const createdRequests = [];
  for (const [patient, group, units, hospital, city, state, pin, emergency, status, daysAgo, info] of requestData) {
    const owner = createdRequesters[createdRequests.length % createdRequesters.length].user;
    const request = await BloodRequest.create({
      requestId: undefined, // let the schema's default generator create it
      requesterId: owner._id,
      patientName: patient,
      bloodGroup: group,
      unitsRequired: units,
      hospitalName: hospital,
      city: city.toLowerCase(),
      state: state.toLowerCase(),
      pincode: pin,
      requiredDate: new Date(now - daysAgo * day + 2 * day),
      contactPerson: owner.name,
      contactNumber: owner.phone,
      emergencyLevel: emergency,
      additionalInformation: info,
      status,
      createdAt: new Date(now - daysAgo * day),
      updatedAt: new Date(now - daysAgo * day),
      statusHistory: [{ status, note: 'Seeded demonstration record', at: new Date(now - daysAgo * day) }],
    });
    createdRequests.push(request);
  }

  // A handful of realistic notifications for the demo accounts.
  await Notification.create([
    {
      userId: createdDonors[0].userId,
      title: 'Your profile was verified',
      message: 'Your demonstration donor profile is now verified.',
      type: 'success',
    },
    {
      userId: createdRequesters[0].user._id,
      title: 'New matching donor',
      message: 'An O+ donor in New Delhi is now available.',
      type: 'request',
    },
    {
      userId: createdRequesters[0].user._id,
      title: 'Request BB-DEMO-0001 updated',
      message: 'Your request is being reviewed.',
      type: 'info',
      isRead: true,
    },
  ]);

  console.info(`[seed] Created ${createdDonors.length} donors, ${createdRequesters.length} requesters, ${createdRequests.length} requests.`);
  console.info(`[seed] Demo donor login: ${donors[0][1]} / ${DEMO_DONOR_PASSWORD}`);
  console.info(`[seed] Demo requester login: ${requesters[0][1]} / ${DEMO_REQUESTER_PASSWORD}`);
  await disconnectDB();
}

run().catch(async (error) => {
  console.error('[seed] Failed:', error);
  await disconnectDB();
  process.exit(1);
});
