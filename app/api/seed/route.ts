import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import bcrypt from 'bcryptjs';
import {
  User,
  Restaurant,
  MenuItem,
  Table,
  Order,
  Bill,
  Expense,
  ForecastItem,
  Booking,
  Review,
  Story,
  Post,
  Message,
  Counter,
  Visit,
  Notification,
  KitchenTicket,
  TableCall,
  InventoryPartner,
  InventoryItem
} from '@/lib/db/models';
import {
  usersData,
  restaurantsData,
  menuItemsData,
  tablesData,
  ordersData,
  billsData,
  expensesData,
  forecastData,
  bookingsData,
  reviewsData,
  storiesData,
  postsData,
  messagesData,
  countersData,
  visitsData,
  notificationsData,
  kitchenTicketsData,
  tableCallsData,
  inventoryPartnersData,
  inventoryItemsData
} from '@/scripts/seedFixtures';

import { getAuthSession } from '@/lib/auth/serverAuth';

export async function POST(req: Request) {
  try {
    // 1. Production lock
    if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_PROD_SEED) {
      return NextResponse.json({ error: 'Database reset and seeding is disabled in production.' }, { status: 403 });
    }

    // 2. Authorization guard: require superadmin session OR admin seed token
    const adminToken = req.headers.get('x-admin-seed-token');
    const expectedToken = process.env.ADMIN_SEED_TOKEN;
    const sessionUser = await getAuthSession();

    const isTokenAuthorized = expectedToken && adminToken === expectedToken;
    const isSuperadmin = sessionUser?.role === 'superadmin';

    // Allow in development without token, but in production strictly require superadmin or token
    if (process.env.NODE_ENV === 'production' && !isSuperadmin && !isTokenAuthorized) {
      return NextResponse.json({ error: 'Unauthorized: Superadmin session or valid seed token required.' }, { status: 401 });
    }

    await dbConnect();

    const defaultPasswordHash = await bcrypt.hash(process.env.DEFAULT_PASSWORD || 'Kuldeep@123', 10);
    const defaultChefPinHash = await bcrypt.hash('1234', 10);

    const rawUsers = usersData.map((u: Record<string, unknown>) => ({
      ...u,
      passwordHash: defaultPasswordHash,
      pinHash: u.pinCode ? defaultChefPinHash : undefined,
    }));
    await User.deleteMany({});
    await User.insertMany(rawUsers);

    await Restaurant.deleteMany({});
    await Restaurant.insertMany(restaurantsData);

    await MenuItem.deleteMany({});
    await MenuItem.insertMany(menuItemsData);

    await Table.deleteMany({});
    await Table.insertMany(tablesData);

    await Order.deleteMany({});
    await Order.insertMany(ordersData);

    await Bill.deleteMany({});
    await Bill.insertMany(billsData);

    await Expense.deleteMany({});
    await Expense.insertMany(expensesData);

    await ForecastItem.deleteMany({});
    await ForecastItem.insertMany(forecastData);

    await Booking.deleteMany({});
    await Booking.insertMany(bookingsData);

    await Review.deleteMany({});
    await Review.insertMany(reviewsData);

    await Story.deleteMany({});
    await Story.insertMany(storiesData);

    await Post.deleteMany({});
    await Post.insertMany(postsData);

    await Message.deleteMany({});
    await Message.insertMany(messagesData);

    await Counter.deleteMany({});
    await Counter.insertMany(countersData);

    await Visit.deleteMany({});
    await Visit.insertMany(visitsData);

    await Notification.deleteMany({});
    await Notification.insertMany(notificationsData);

    await KitchenTicket.deleteMany({});
    await KitchenTicket.insertMany(kitchenTicketsData);

    await TableCall.deleteMany({});
    await TableCall.insertMany(tableCallsData);

    await InventoryPartner.deleteMany({});
    await InventoryPartner.insertMany(inventoryPartnersData);

    await InventoryItem.deleteMany({});
    await InventoryItem.insertMany(inventoryItemsData);

    return NextResponse.json({ success: true, message: 'All 20 collections reset and re-seeded successfully' });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
