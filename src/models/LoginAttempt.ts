import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILoginAttempt extends Document {
  key: string;
  attempts: number;
  lockoutUntil: Date | null;
  lastAttemptAt: Date;
  expiresAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const LoginAttemptSchema: Schema = new Schema(
  {
    key: { 
      type: String, 
      required: true, 
      unique: true, 
      index: true 
    },
    attempts: { 
      type: Number, 
      default: 0 
    },
    lockoutUntil: { 
      type: Date, 
      default: null 
    },
    lastAttemptAt: { 
      type: Date, 
      default: Date.now 
    },
    expiresAt: { 
      type: Date, 
      required: true 
    }
  },
  { timestamps: true }
);

// TTL index to automatically purge expired records
LoginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const LoginAttemptModel: Model<ILoginAttempt> =
  mongoose.models.LoginAttempt || mongoose.model<ILoginAttempt>('LoginAttempt', LoginAttemptSchema);

