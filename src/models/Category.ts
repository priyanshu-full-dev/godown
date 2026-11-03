import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICategory extends Document {
  name: string;
  defaultUnit?: string;
  description?: string;
  color?: string;
  hasColors?: boolean;
  hasSizes?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    defaultUnit: { type: String, default: 'Sheets', trim: true },
    description: { type: String, default: '', trim: true },
    color: { type: String, default: 'blue', trim: true },
    hasColors: { type: Boolean, default: true },
    hasSizes: { type: Boolean, default: true }
  },
  { 
    timestamps: true 
  }
);

if (mongoose.models && mongoose.models.Category) {
  delete (mongoose.models as Record<string, unknown>).Category;
}

export const CategoryModel: Model<ICategory> = 
  mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema);
