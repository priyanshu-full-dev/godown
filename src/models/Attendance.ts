import mongoose, { Schema, Document, Model } from 'mongoose';

export type AttendanceStatusType = 'Present' | 'Absent' | 'Half Day' | 'On Leave' | 'Unmarked';

export interface IAttendance extends Document {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  role: string;
  branch: string;
  date: string; // YYYY-MM-DD
  checkIn: string;
  checkOut: string;
  status: AttendanceStatusType;
  workHours: number;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const AttendanceSchema: Schema = new Schema(
  {
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, required: true },
    employeeCode: { type: String, required: true },
    role: { type: String, required: true },
    branch: { type: String, default: 'Ranchi' },
    date: { type: String, required: true, index: true }, // Format: YYYY-MM-DD
    checkIn: { type: String, default: '--' },
    checkOut: { type: String, default: '--' },
    status: { 
      type: String, 
      required: true,
      enum: ['Present', 'Absent', 'Half Day', 'On Leave', 'Unmarked']
    },
    workHours: { type: Number, default: 0 },
    notes: { type: String, default: '' }
  },
  {
    timestamps: true
  }
);

// Compound index to guarantee one attendance entry per worker per date
AttendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

export const AttendanceModel: Model<IAttendance> = 
  mongoose.models.Attendance || mongoose.model<IAttendance>('Attendance', AttendanceSchema);

