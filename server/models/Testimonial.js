import mongoose from 'mongoose';

const { Schema } = mongoose;

export const TESTIMONIAL_STATUSES = ['pending', 'approved', 'rejected'];

const testimonialSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Snapshots taken from the author at submit time so public stories stay
    // stable even if the account is later renamed or deactivated.
    name: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, required: true, trim: true, maxlength: 40 },
    quote: {
      type: String,
      required: true,
      trim: true,
      minlength: [10, 'Story must be at least 10 characters'],
      maxlength: [500, 'Story must be at most 500 characters'],
    },
    status: {
      type: String,
      enum: TESTIMONIAL_STATUSES,
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true },
);

testimonialSchema.index({ status: 1, createdAt: -1 });
testimonialSchema.index({ userId: 1, createdAt: -1 });

testimonialSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Testimonial = mongoose.model('Testimonial', testimonialSchema);
