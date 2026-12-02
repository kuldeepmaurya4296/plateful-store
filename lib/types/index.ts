export type UserRole = 'customer' | 'owner' | 'manager' | 'cashier' | 'captain' | 'head_chef' | 'superadmin';

export interface UserPreferences {
  dietFilter: 'veg' | 'non-veg' | 'both';
  city: string;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: UserRole;
  avatar: string;
  username: string;
  restaurantId?: string;
  counterId?: string;
  assignedTables?: string[];
  preferences?: UserPreferences;
  followedRestaurants?: string[];
  wishlist?: string[];
  bio?: string;
  isActive?: boolean;
  isBanned?: boolean;
  createdAt?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  address: string;
  cuisine: string;
  rating: number;
  reviewCount: number;
  avatar: string;
  description: string;
  phone: string;
  email: string;
  features: string[];
  coverImage: string;
  upiId?: string;
  merchantName?: string;
  openingTime?: string;
  closingTime?: string;
  weeklyOff?: string;
  subscriptionPlan: 'Basic' | 'Premium' | 'Enterprise';
  subscriptionStatus: 'Active' | 'Suspended';
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  price: number;
  category: string;
  isVeg: boolean;
  isAvailable: boolean;
  description: string;
  presentationNote?: string;
  image?: string;
}

export type TableStatus = 'available' | 'occupied' | 'booked_soon' | 'booked_later' | 'billing' | 'settling';

export interface OrderItem {
  menuItemId?: string;
  name: string;
  quantity: number;
  price: number;
}

export interface ActiveSession {
  customerName: string;
  customerPhone: string;
  startedBy: string;
  startedAt: string;
  items: OrderItem[];
  total: number;
  preparationNote?: string;
}

export interface Table {
  id: string;
  number: number;
  capacity: number;
  status: TableStatus;
  counterId?: string;
  restaurantId: string;
  qrToken: string;
  section?: 'Indoor' | 'Outdoor' | 'VIP' | 'Hall';
  isJoinable?: boolean;
  hasBillBadge?: boolean;
  upcomingBooking?: {
    bookingId: string;
    customerName: string;
    partySize: number;
    timeSlot: string;
    startsInMinutes: number;
    hasPreOrder?: boolean;
  } | null;
  activeSession: ActiveSession | null;
}

export interface Order {
  id: string;
  restaurantId: string;
  type: 'online' | 'dine-in';
  items: OrderItem[];
  total: number;
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'completed' | 'cancelled';
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  tableNumber?: number;
}

export interface Bill {
  id: string;
  invoiceNumber?: string;
  billingType?: 'dine_in' | 'parcel' | 'event';
  tableNumber?: number;
  restaurantId: string;
  customerName: string;
  customerPhone: string;
  paymentMode: string;
  subtotal?: number;
  cgst?: number;
  sgst?: number;
  serviceCharge?: number;
  advanceDeducted?: number;
  roundOff?: number;
  total: number;
  tax: number;
  discount: number;
  grandTotal: number;
  refundStatus?: 'none' | 'requested' | 'refunded' | 'partial' | 'full' | 'None' | 'Requested' | 'Refunded';
  refundReason?: string;
  refundAmount?: number;
  reprintCount?: number;
  lastReprintedAt?: string;
  startedBy: string;
  settledBy: string;
  createdAt: string;
  items: OrderItem[];
  slipPhoto?: string;
}

export interface Expense {
  id: string;
  restaurantId: string;
  itemName: string;
  quantity: string;
  cost: number;
  category: string;
  date: string;
  notes?: string;
}

export interface ForecastItem {
  id: string;
  restaurantId: string;
  itemName: string;
  quantityNeeded: string;
  estimatedCost: number;
  isPurchased: boolean;
}

export interface Booking {
  id: string;
  userId: string;
  userName: string;
  restaurantId: string;
  restaurantName: string;
  date: string;
  timeSlot: string;
  partySize: number;
  specialRequest?: string;
  status: 'pending' | 'confirmed' | 'declined' | 'arrived' | 'completed';
  advancePaid: number;
  tableNumber?: number;
  slotId?: string;
  durationHours?: number;
  preOrderHeld?: boolean;
  addOns?: { name: string; price: number }[];
  preOrderItems?: OrderItem[];
  createdAt: string;
}

export interface Review {
  id: string;
  visitId: string;
  restaurantId: string;
  userId: string;
  userName: string;
  foodRating: number;
  presentationRating: number;
  ambianceRating: number;
  staffRating: number;
  text: string;
  photoUrl?: string;
  createdAt: string;
  ownerResponse?: string;
}

export interface TableCall {
  id: string;
  restaurantId: string;
  tableId: string;
  tableNumber: number;
  reason: 'call_captain' | 'water' | 'clean_table' | 'bill' | 'other';
  customNote?: string;
  status: 'new' | 'on_my_way' | 'done';
  calledAt: string;
  respondedBy?: string;
  respondedAt?: string;
}

export interface KitchenTicketItem {
  name: string;
  quantity: number;
  notes?: string;
  isAddOn?: boolean;
}

export interface KitchenTicket {
  id: string;
  serialNumber: number;
  restaurantId: string;
  orderId?: string;
  source: 'dine_in' | 'parcel' | 'online' | 'preorder';
  tableNumber?: number;
  items: KitchenTicketItem[];
  preparationNote?: string;
  isUrgentPreorder?: boolean;
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'recalled';
  createdAt: string;
  readyAt?: string;
  completedAt?: string;
}

export interface InventoryPartner {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  mobile: string;
  email?: string;
  shopAddress?: string;
  notes?: string;
}

export interface InventoryItem {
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
}

export interface Story {
  id: string;
  restaurantId: string;
  mediaUrl: string;
  caption: string;
  isPermanent: boolean;
  createdAt: string;
  expiresAt: string | null;
  views?: number;
  title?: string;
}

export interface Post {
  id: string;
  authorType: 'restaurant' | 'customer';
  authorId: string;
  authorName: string;
  authorAvatar: string;
  restaurantId?: string;
  restaurantName?: string;
  city: string;
  photoUrl: string;
  caption: string;
  isVeg: boolean;
  rating?: number;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  commentsList?: { id: string; authorName: string; text: string; createdAt: string }[];
  galleryNames?: string[];
  mediaType?: string;
  filterClass?: string;
  isMockGradient?: boolean;
  mockGradientStyle?: string;
  detailedRatings?: { plating: number; taste: number; ambiance: number };
}

export interface Message {
  id: string;
  restaurantId: string;
  userId: string;
  sender: 'customer' | 'restaurant';
  text: string;
  createdAt: string;
}

export interface Counter {
  id: string;
  name: string;
  restaurantId: string;
  tableRange: string;
  captainId: string;
  captainName: string;
}

export interface Visit {
  id: string;
  userId: string;
  restaurantId: string;
  tableId: string;
  paymentConfirmedAt: string;
  reviewWindowOpensAt: string;
  reviewWindowClosesAt: string;
  isReviewed: boolean;
  billId: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
}
