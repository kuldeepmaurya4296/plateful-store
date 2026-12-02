import mongoose, { Schema, Document } from 'mongoose';
import { OrderItem } from '@/lib/types';

export interface IBillDocument extends Document {
  id: string;
  invoiceNumber?: string;
  billingType: 'normal' | 'urgent' | 'dine_in' | 'parcel' | 'event';
  tableNumber?: number;
  restaurantId: string;
  customerName: string;
  customerPhone: string;
  paymentMode: string;
  total: number;
  subtotal?: number;
  tax: number;
  cgst?: number;
  sgst?: number;
  serviceCharge?: number;
  advanceDeducted?: number;
  roundOff?: number;
  discount: number;
  grandTotal: number;
  startedBy: string;
  settledBy: string;
  items: OrderItem[];
  slipPhoto?: string;
  refundStatus?: 'none' | 'requested' | 'refunded' | 'None' | 'Requested' | 'Refunded';
  refundReason?: string;
  refundAmount?: number;
  reprintCount?: number;
  lastReprintedAt?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BillSchema = new Schema<IBillDocument>(
  {
    id: { type: String, required: true, unique: true },
    invoiceNumber: { type: String, sparse: true, index: true },
    billingType: { 
      type: String, 
      enum: ['normal', 'urgent', 'dine_in', 'parcel', 'event'], 
      default: 'dine_in' 
    },
    tableNumber: { type: Number },
    restaurantId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, default: '' },
    paymentMode: { type: String, required: true },
    total: { type: Number, required: true },
    subtotal: { type: Number },
    tax: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    serviceCharge: { type: Number, default: 0 },
    advanceDeducted: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    startedBy: { type: String, required: true },
    settledBy: { type: String, required: true },
    items: [{
      name: String,
      quantity: Number,
      price: Number
    }],
    slipPhoto: { type: String },
    refundStatus: { 
      type: String, 
      enum: ['none', 'requested', 'refunded', 'None', 'Requested', 'Refunded'], 
      default: 'none' 
    },
    refundReason: { type: String },
    refundAmount: { type: Number },
    reprintCount: { type: Number, default: 0 },
    lastReprintedAt: { type: String }
  },
  { timestamps: true }
);

BillSchema.index({ restaurantId: 1, createdAt: -1 });

export const Bill = mongoose.models.Bill || mongoose.model<IBillDocument>('Bill', BillSchema);
export default Bill;
