import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IEmployee extends Document {
  name: string;
  employeeCode: string;
  role: 'Warehouse Manager' | 'Forklift Operator' | 'Inventory Supervisor' | 'Loading Staff' | 'Quality Inspector' | 'Security';
  phone: string;
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
  shift: 'Morning (8AM - 4PM)' | 'Evening (2PM - 10PM)' | 'Night (10PM - 6AM)';
  joiningDate: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const EmployeeSchema: Schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    employeeCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    role: { 
      type: String, 
      required: true,
      enum: ['Warehouse Manager', 'Forklift Operator', 'Inventory Supervisor', 'Loading Staff', 'Quality Inspector', 'Security']
    },
    phone: { type: String, default: '+91 98000 00000', trim: true },
    branch: { 
      type: String, 
      default: 'Ranchi',
      enum: ['Ranchi', 'Delhi', 'Mumbai', 'Bangalore']
    },
    shift: { 
      type: String, 
      default: 'Morning (8AM - 4PM)',
      enum: ['Morning (8AM - 4PM)', 'Evening (2PM - 10PM)', 'Night (10PM - 6AM)']
    },
    joiningDate: { type: String, required: true }
  },
  {
    timestamps: true
  }
);

export const EmployeeModel: Model<IEmployee> = 
  mongoose.models.Employee || mongoose.model<IEmployee>('Employee', EmployeeSchema);

