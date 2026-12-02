import mongoose, { Schema, Document } from 'mongoose';
import { UserRole } from '@/lib/types';

export interface IUserDocument extends Document {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  passwordHash?: string;
  pinHash?: string;
  role: UserRole;
  avatar: string;
  username: string;
  restaurantId?: string;
  counterId?: string;
  assignedTables?: string[];
  preferences?: {
    dietFilter: 'veg' | 'non-veg' | 'both';
    city: string;
  };
  followedRestaurants?: string[];
  wishlist?: string[];
  bio?: string;
  monthlySalary?: number;
  joinedDate?: string;
  lastWorkingDate?: string;
  inventoryPermission?: boolean;
  isActive: boolean;
  isBanned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUserDocument>(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String },
    phone: { type: String },
    passwordHash: { type: String },
    pinHash: { type: String },
    role: { 
      type: String, 
      enum: ['customer', 'owner', 'manager', 'cashier', 'captain', 'head_chef', 'superadmin'], 
      required: true 
    },
    avatar: { type: String, default: 'U' },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    restaurantId: { type: String },
    counterId: { type: String },
    assignedTables: [{ type: String }],
    preferences: {
      dietFilter: { type: String, enum: ['veg', 'non-veg', 'both'], default: 'both' },
      city: { type: String, default: 'Mumbai' }
    },
    followedRestaurants: [{ type: String }],
    wishlist: [{ type: String }],
    bio: { type: String },
    monthlySalary: { type: Number },
    joinedDate: { type: String },
    lastWorkingDate: { type: String },
    inventoryPermission: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isBanned: { type: Boolean, default: false }
  },
  { timestamps: true }
);

UserSchema.index({ email: 1 }, { unique: true, sparse: true });
UserSchema.index({ role: 1 });
UserSchema.index({ restaurantId: 1 });

export const User = mongoose.models.User || mongoose.model<IUserDocument>('User', UserSchema);
export default User;
