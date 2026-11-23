import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole = 'super_admin' | 'admin' | 'manager' | 'staff';

export const ALL_MENU_IDS = ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance', 'users'] as const;
export type MenuId = typeof ALL_MENU_IDS[number];

export interface IUser extends Document {
  phone: string;
  name: string;
  password: string;
  role: UserRole;
  branch: string;
  isActive: boolean;
  allowedMenus: string[];
  menuOrder?: string[];
  tokenVersion?: number;
  currentRefreshTokenHash?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const UserSchema: Schema = new Schema(
  {
    phone: { 
      type: String, 
      required: true, 
      unique: true, 
      trim: true,
      index: true 
    },
    name: { 
      type: String, 
      required: true, 
      trim: true 
    },
    password: { 
      type: String, 
      required: true 
    },
    role: { 
      type: String, 
      enum: ['super_admin', 'admin', 'manager', 'staff'], 
      default: 'admin' 
    },
    branch: { 
      type: String, 
      default: 'Ranchi' 
    },
    isActive: { 
      type: Boolean, 
      default: true 
    },
    allowedMenus: {
      type: [String],
      default: ['billing', 'parties', 'products']
    },
    menuOrder: {
      type: [String],
      default: []
    },
    tokenVersion: {
      type: Number,
      default: 0
    },
    currentRefreshTokenHash: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const UserModel: Model<IUser> = 
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
