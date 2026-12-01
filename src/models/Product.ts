import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  code: string;
  category: string;
  thickness?: string;
  size?: string;
  sizes?: string[];
  sizeStocks?: Record<string, number>;
  colorSizeStocks?: Record<string, Record<string, number>>;
  sizePrices?: Record<string, number>;
  colorSizePrices?: Record<string, Record<string, number>>;
  colors?: string[];
  stock: number;
  unit?: string;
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
      default: 'Boards',
      trim: true
    },
    thickness: { type: String, default: '' },
    size: { type: String, default: '' },
    sizes: { type: [String], default: [] },
    sizeStocks: { type: Schema.Types.Mixed, default: {} },
    colorSizeStocks: { type: Schema.Types.Mixed, default: {} },
    sizePrices: { type: Schema.Types.Mixed, default: {} },
    colorSizePrices: { type: Schema.Types.Mixed, default: {} },
    colors: { type: [String], default: [] },
    stock: { type: Number, required: true, default: 0 },
    unit: { type: String, default: 'Units' },
    minStock: { type: Number, default: 10 },
    unitPrice: { type: Number, required: true, default: 0 },
    description: { type: String, default: '' },
    branch: { type: String, default: 'Ranchi' }
  },
  { 
    timestamps: true 
  }
);

if (mongoose.models && mongoose.models.Product) {
  delete (mongoose.models as Record<string, unknown>).Product;
}

export const ProductModel: Model<IProduct> = 
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
