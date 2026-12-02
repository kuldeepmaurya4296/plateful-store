import mongoose, { Schema, Document } from 'mongoose';

export interface IInventoryPartnerDocument extends Document {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  mobile: string;
  email?: string;
  shopAddress?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryPartnerSchema = new Schema<IInventoryPartnerDocument>(
  {
    id: { type: String, required: true, unique: true },
    restaurantId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    mobile: { type: String, required: true },
    email: { type: String },
    shopAddress: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

InventoryPartnerSchema.index({ restaurantId: 1, name: 1 });

export const InventoryPartner =
  mongoose.models.InventoryPartner ||
  mongoose.model<IInventoryPartnerDocument>('InventoryPartner', InventoryPartnerSchema);
export default InventoryPartner;
