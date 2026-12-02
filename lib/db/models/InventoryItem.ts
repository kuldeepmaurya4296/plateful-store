import mongoose, { Schema, Document } from 'mongoose';

export interface IInventoryItemDocument extends Document {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  currentStock: number;
  unit: string;
  minThreshold: number;
  orderUpToLevel: number;
  lastClosingStock?: number;
  lastUpdatedDate?: string;
  partnerId?: string;
  partnerName?: string;
  costPerUnit?: number;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryItemSchema = new Schema<IInventoryItemDocument>(
  {
    id: { type: String, required: true, unique: true },
    restaurantId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    currentStock: { type: Number, required: true, default: 0 },
    unit: { type: String, required: true, default: 'kg' },
    minThreshold: { type: Number, required: true, default: 10 },
    orderUpToLevel: { type: Number, required: true, default: 50 },
    lastClosingStock: { type: Number },
    lastUpdatedDate: { type: String },
    partnerId: { type: String },
    partnerName: { type: String },
    costPerUnit: { type: Number, default: 0 },
  },
  { timestamps: true }
);

InventoryItemSchema.index({ restaurantId: 1, name: 1 });

export const InventoryItem =
  mongoose.models.InventoryItem ||
  mongoose.model<IInventoryItemDocument>('InventoryItem', InventoryItemSchema);
export default InventoryItem;
