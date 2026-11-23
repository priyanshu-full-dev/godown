import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISalesPerson extends Document {
  name: string;
  phone?: string;
  branch: string;
  isActive: boolean;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const SalesPersonSchema: Schema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    phone: { type: String, default: '', trim: true },
    branch: { type: String, default: 'Ranchi' },
    isActive: { type: Boolean, default: true },
    notes: { type: String, default: '', trim: true }
  },
  {
    timestamps: true
  }
);

export const SalesPersonModel: Model<ISalesPerson> =
  mongoose.models.SalesPerson || mongoose.model<ISalesPerson>('SalesPerson', SalesPersonSchema);

