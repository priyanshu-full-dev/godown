import mongoose, { Schema, Document, Model } from 'mongoose';

export type AuditActionType = 
  | 'category_create' 
  | 'category_delete' 
  | 'product_create' 
  | 'product_update' 
  | 'product_delete' 
  | 'challan_create' 
  | 'challan_delete';

export interface IAuditNotification extends Document {
  title: string;
  description: string;
  type: AuditActionType;
  actor: {
    id?: string;
    name: string;
    phone?: string;
    role: string;
  };
  payload: Record<string, unknown>;
  isUndone: boolean;
  undoneAt?: Date;
  undoneBy?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AuditNotificationSchema: Schema = new Schema(
  {
    title: { 
      type: String, 
      required: true 
    },
    description: { 
      type: String, 
      required: true 
    },
    type: { 
      type: String, 
      required: true, 
      enum: [
        'category_create', 
        'category_delete', 
        'product_create', 
        'product_update', 
        'product_delete', 
        'challan_create', 
        'challan_delete'
      ] 
    },
    actor: {
      id: { type: String },
      name: { type: String, required: true },
      phone: { type: String },
      role: { type: String, default: 'staff' }
    },
    payload: { 
      type: Schema.Types.Mixed, 
      required: true 
    },
    isUndone: { 
      type: Boolean, 
      default: false 
    },
    undoneAt: { 
      type: Date 
    },
    undoneBy: { 
      type: String 
    },
    isRead: { 
      type: Boolean, 
      default: false 
    }
  },
  { timestamps: true }
);

AuditNotificationSchema.index({ createdAt: -1 });
AuditNotificationSchema.index({ isRead: 1 });

export const AuditNotificationModel: Model<IAuditNotification> =
  mongoose.models.AuditNotification || mongoose.model<IAuditNotification>('AuditNotification', AuditNotificationSchema);

