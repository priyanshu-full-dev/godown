import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole = 'admin' | 'manager' | 'staff';

export const ALL_MENU_IDS = ['billing', 'parties', 'sales-persons', 'products', 'attendance', 'users'] as const;
export type MenuId = typeof ALL_MENU_IDS[number];

export interface IUser extends Document {
  phone: string;
  name: string;
  password: string;
  role: UserRole;
  branch: string;
  isActive: boolean;
  allowedMenus: string[];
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
      enum: ['admin', 'manager', 'staff'], 
      default: 'admin' 
    },
    branch: { 
      type: String, 
      default: 'Delhi' 
    },
    isActive: { 
      type: Boolean, 
      default: true 
    },
    allowedMenus: {
      type: [String],
      default: ['billing', 'parties', 'sales-persons', 'products', 'attendance', 'users']
    }
  },
  {
    timestamps: true
  }
);

export const UserModel: Model<IUser> = 
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
