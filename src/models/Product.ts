import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  code: string;
  category: 'Boards' | 'Laminates' | 'Hardware' | 'Adhesives';
  thickness?: string;
  size?: string;
  stock: number;
  minStock: number;
  unitPrice: number;
  description?: string;
  branch?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    category: { 
      type: String, 
      required: true, 
      enum: ['Boards', 'Laminates', 'Hardware', 'Adhesives'],
      default: 'Boards'
    },
    thickness: { type: String, default: '' },
    size: { type: String, default: '' },
    stock: { type: Number, required: true, default: 0 },
    minStock: { type: Number, default: 10 },
    unitPrice: { type: Number, required: true, default: 0 },
    description: { type: String, default: '' },
    branch: { type: String, default: 'Delhi' }
  },
  { 
    timestamps: true 
  }
);

export const ProductModel: Model<IProduct> = 
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
