import mongoose, { Schema, Document } from 'mongoose';

export interface ITableCallDocument extends Document {
  id: string;
  restaurantId: string;
  tableId: string;
  tableNumber: number;
  reason: 'call_captain' | 'water' | 'clean_table' | 'bill' | 'other';
  customNote?: string;
  status: 'new' | 'on_my_way' | 'done';
  calledAt: Date;
  respondedBy?: string;
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TableCallSchema = new Schema<ITableCallDocument>(
  {
    id: { type: String, required: true, unique: true },
    restaurantId: { type: String, required: true, index: true },
    tableId: { type: String, required: true, index: true },
    tableNumber: { type: Number, required: true },
    reason: {
      type: String,
      enum: ['call_captain', 'water', 'clean_table', 'bill', 'other'],
      default: 'call_captain',
    },
    customNote: { type: String },
    status: {
      type: String,
      enum: ['new', 'on_my_way', 'done'],
      default: 'new',
      index: true,
    },
    calledAt: { type: Date, default: Date.now },
    respondedBy: { type: String },
    respondedAt: { type: Date },
  },
  { timestamps: true }
);

TableCallSchema.index({ restaurantId: 1, status: 1, createdAt: -1 });

export const TableCall = mongoose.models.TableCall || mongoose.model<ITableCallDocument>('TableCall', TableCallSchema);
export default TableCall;
