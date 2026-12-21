import mongoose from 'mongoose';
import { generateRequestId } from '../utils/generateRequestId.js';

const { Schema } = mongoose;

export const REQUEST_STATUSES = ['pending', 'contacted', 'fulfilled', 'cancelled', 'flagged'];
export const EMERGENCY_LEVELS = ['routine', 'urgent', 'critical'];

const statusHistorySchema = new Schema(
  {
    status: { type: String, enum: REQUEST_STATUSES, required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, trim: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const bloodRequestSchema = new Schema(
  {
    requestId: {
      type: String,
      unique: true,
      required: true,
      default: generateRequestId,
      index: true,
      uppercase: true,
    },
    requesterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    patientName: { type: String, required: true, trim: true },
    bloodGroup: { type: String, required: true, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
    unitsRequired: { type: Number, required: true, min: 1, max: 20 },
    hospitalName: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, lowercase: true },
    state: { type: String, required: true, trim: true, lowercase: true },
    pincode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[1-9][0-9]{5}$/, 'PIN code must be 6 digits'],
    },
    requiredDate: { type: Date, required: true },
    contactPerson: { type: String, required: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
    emergencyLevel: {
      type: String,
      enum: EMERGENCY_LEVELS,
      default: 'urgent',
    },
    additionalInformation: {
      type: String,
      trim: true,
      maxlength: [1000, 'Additional information is too long'],
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'pending',
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [{ status: 'pending', note: 'Request submitted' }],
    },
  },
  { timestamps: true },
);

bloodRequestSchema.index({ createdAt: -1 });
bloodRequestSchema.index({ city: 1, bloodGroup: 1, status: 1 });
bloodRequestSchema.index({ status: 1, emergencyLevel: 1 });

bloodRequestSchema.pre('save', async function (next) {
  if (this.isNew && this.status !== 'pending') {
    this.statusHistory = [{ status: this.status, at: new Date() }];
  }
  next();
});

bloodRequestSchema.methods.changeStatus = function (status, changedBy, note) {
  this.status = status;
  this.statusHistory.push({ status, changedBy, note, at: new Date() });
  return this;
};

bloodRequestSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const BloodRequest = mongoose.model('BloodRequest', bloodRequestSchema);
