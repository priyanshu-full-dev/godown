import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IParty extends Document {
  partyName: string;
  mobileNo?: string;
  dispatchPerson?: string; // D.P. (e.g. Shruti Chakraborty)
  salesPerson?: string; // S.P. (e.g. Tehseen Sir / Pushpranjan Sir)
  vehicleNo?: string; // e.g. JH01FR0211
  freight?: string; // e.g. "Paid by Party" / "Paid by depo 420"
  delivery?: string; // Destination/Town, e.g. "Hazaribagh", "RNC", "Vikash Chowk"
  address?: string;
  notes?: string;
  branch: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const PartySchema: Schema = new Schema(
  {
    partyName: { type: String, required: true, trim: true, index: true },
    mobileNo: { type: String, default: '', trim: true },
    dispatchPerson: { type: String, default: '', trim: true },
    salesPerson: { type: String, default: '', trim: true },
    vehicleNo: { type: String, default: '', trim: true },
    freight: { type: String, default: '', trim: true },
    delivery: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    branch: { type: String, default: 'Ranchi' }
  },
  {
    timestamps: true
  }
);

export const PartyModel: Model<IParty> =
  mongoose.models.Party || mongoose.model<IParty>('Party', PartySchema);

