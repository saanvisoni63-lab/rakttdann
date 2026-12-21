import mongoose from 'mongoose';

const { Schema } = mongoose;

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const donorSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: BLOOD_GROUPS,
      uppercase: true,
      trim: true,
    },
    dateOfBirth: { type: Date, required: [true, 'Date of birth is required'] },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer-not-to-say'],
      default: 'prefer-not-to-say',
    },
    city: { type: String, required: true, trim: true, lowercase: true },
    state: { type: String, required: true, trim: true, lowercase: true },
    pincode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[1-9][0-9]{5}$/, 'PIN code must be 6 digits'],
    },
    address: { type: String, trim: true, select: false, private: true },
    lastDonationDate: { type: Date },
    isAvailable: { type: Boolean, default: true },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    verifiedAt: { type: Date },
    // Explicit, revocable permission to share contact details with other
    // authenticated members. Never inferred from the general consent flag.
    contactConsent: { type: Boolean, default: false },
    consent: { type: Boolean, required: true, default: false },
    totalDonations: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

// Optimised for the donor-search query shape.
donorSchema.index({ bloodGroup: 1, isAvailable: 1, verificationStatus: 1 });
donorSchema.index({ city: 1, state: 1 });
donorSchema.index({ pincode: 1 });
donorSchema.index({ createdAt: -1 });

donorSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

donorSchema.set('toJSON', { virtuals: true });
donorSchema.set('toObject', { virtuals: true });

export const Donor = mongoose.model('Donor', donorSchema);
