import mongoose, { Schema, Document } from 'mongoose';

export interface IKitchenTicketItem {
  name: string;
  quantity: number;
  notes?: string;
  isAddOn?: boolean;
  prepared?: boolean;
}

export interface IKitchenTicketDocument extends Document {
  id: string;
  serialNumber: number;
  restaurantId: string;
  orderId?: string;
  source: 'dine_in' | 'parcel' | 'online' | 'preorder';
  tableNumber?: number;
  customerName?: string;
  items: IKitchenTicketItem[];
  preparationNote?: string;
  isUrgentPreorder?: boolean;
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'recalled';
  createdAt: Date;
  readyAt?: Date;
  completedAt?: Date;
  recalledAt?: Date;
  updatedAt: Date;
}

const KitchenTicketSchema = new Schema<IKitchenTicketDocument>(
  {
    id: { type: String, required: true, unique: true },
    serialNumber: { type: Number, required: true },
    restaurantId: { type: String, required: true, index: true },
    orderId: { type: String, index: true },
    source: {
      type: String,
      enum: ['dine_in', 'parcel', 'online', 'preorder'],
      default: 'dine_in',
    },
    tableNumber: { type: Number },
    customerName: { type: String },
    items: [
      {
        name: { type: String, required: true },
        quantity: { type: Number, required: true },
        notes: { type: String },
        isAddOn: { type: Boolean, default: false },
        prepared: { type: Boolean, default: false },
      },
    ],
    preparationNote: { type: String },
    isUrgentPreorder: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['pending', 'preparing', 'ready', 'completed', 'recalled'],
      default: 'pending',
      index: true,
    },
    readyAt: { type: Date },
    completedAt: { type: Date },
    recalledAt: { type: Date },
  },
  { timestamps: true }
);

KitchenTicketSchema.index({ restaurantId: 1, status: 1, createdAt: -1 });

export const KitchenTicket =
  mongoose.models.KitchenTicket ||
  mongoose.model<IKitchenTicketDocument>('KitchenTicket', KitchenTicketSchema);
export default KitchenTicket;
