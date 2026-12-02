import mongoose, { Schema, Document } from 'mongoose';

export interface IOtpCodeDocument extends Document {
  identifier: string; // email or username (lowercased)
  codeHash: string;
  type: 'password_reset' | 'registration' | 'login';
  expiresAt: Date;
  verified: boolean;
  createdAt: Date;
}

const OtpCodeSchema = new Schema<IOtpCodeDocument>(
  {
    identifier: { type: String, required: true, lowercase: true, trim: true, index: true },
    codeHash: { type: String, required: true },
    type: { type: String, enum: ['password_reset', 'registration', 'login'], required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }, // MongoDB TTL auto-cleanup
    verified: { type: Boolean, default: false }
  },
  { timestamps: true }
);

OtpCodeSchema.index({ identifier: 1, type: 1 });

export const OtpCode = mongoose.models.OtpCode || mongoose.model<IOtpCodeDocument>('OtpCode', OtpCodeSchema);
export default OtpCode;
