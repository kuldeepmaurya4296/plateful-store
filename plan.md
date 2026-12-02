# 🍽️ Plateful Ecosystem — Production-Ready Master Architectural Upgrade Plan
**Document Version:** 2.0 (Production-Grade & End-to-End Comprehensive)  
**Status:** Approved for Implementation  
**Target Architecture:** Next.js 16 (App Router), React 19, MongoDB Atlas with Mongoose 9, Redis Pub/Sub, Tailwind CSS 4, NextAuth  
**Reference Specifications:**
- [Plateful — Software Requirements Specification (Revised v1.0)](file:///e:/sparsh/plateful/Plateful%20—%20SRS.pdf) (17 November 2026)
- [Plateful Clickable Prototype](file:///e:/sparsh/plateful/Plateful%20·%20clickable%20prototype.html) (Interactive Prototype Reference)
- [Plateful Security & Application Audit Report](file:///C:/Users/asus/.gemini/antigravity/brain/7bef3927-1cd2-412f-a227-28839d3447b7/plateful_application_audit_report.md)

---

## 1. Executive Summary & Architecture Blueprint

The goal of this upgrade is to transform **Plateful** from a loosely guarded prototype into an **enterprise-grade, production-ready, multi-tenant restaurant operating system and visual social dining platform**. 

The system unifies **four dedicated client applications** on a stateless, secure, multi-tenant API backed by **MongoDB Atlas** for persistence, **Redis Pub/Sub** for low-latency state synchronization, and **Vercel Blob / Cloud Storage** for media:

1. **Restaurant Web POS (Desktop & Landscape Tablet PWA):**
   - For **Owner**, **Manager**, and **Cashier**.
   - Asymmetric $3/4$ floor grid + $1/4$ contextual order & billing sidecar.
   - Interactive 3-hour slot pre-booking calendar with clash detection and tasks checklist (cakes, flowers, decorations).
   - Manage Tables with stepper $(-, +)$ controls, single/bulk QR code PDF generator, and QR token regeneration.
   - 3-view Inventory & Expenses: Available Stock, Nearly Closing Stock with suggested reorder calculation and 15-second pop-up alert, and Expenses ledger.
   - Booking Settings (slot times, flat/per-person charges, 50% party hall split, time bands, hold windows).
   - Invoicing engine with CGST/SGST tax split, voluntary service charge, booking advance adjustment, and sequential numbering (`INV/2026-27/0001`).
   - Cashier shift handover console with bills settled and cash collected summary before log-off.
2. **Customer App & Mobile Web QR (`/customer` & `/menu`):**
   - For **Diners** (mobile viewport).
   - 3-hour movie-style slot reservations with algorithmic table locking:
     $$\text{Party Size } P \le 2 \implies \text{Unlock 2-person and 4-person tables; Lock } \ge 6$$
     $$\text{Party Size } P \in [3,4] \implies \text{Unlock 4-person tables; Lock all others}$$
     $$\text{Party Size } P \ge 5 \implies \text{Unlock 6/8-person tables or Party Hall}$$
   - Booking Add-ons (Cakes with flavor/size, Flowers & Tags, Petal Writing on table, Party Decoration packages).
   - Pre-order welcome drinks & starters (billed at final dining checkout, counts toward minimum).
   - Collaborative QR Co-Ordering: Initial scanner becomes **Session Administrator**; subsequent friends receive a handshake screen while the Admin gets a centered `[ACCEPT] / [DENY]` prompt; live mirrored cart upon acceptance.
   - Call Captain Drawer: 4 standard reasons (*Tidy/clean table, Add seats, Bring bill, Other help*), 60s cooldown, 2-minute auto-escalation.
   - Post-Dining Review: Strict 10-minute server-enforced window, rating 4 separate dimensions (*Food, Presentation, Ambiance, Staff & Service*) with photos.
3. **Captain Mobile App (`/captain`):**
   - For **Waitstaff & Floor Captains** (mobile viewport).
   - Counter-scoped table grid (Counter 1: Tables 1–8; Counter 2: Tables 9–12) with standard color codes (*Green: Available, Red: Occupied, Yellow: Starting soon/Bill requested, Grey: Booked later*).
   - Order taking with dish photos, quantity steppers, prep notes, and KOT dispatch.
   - Bookings & Arrival tab: `Arrived` button starts session and releases pre-order to kitchen as `PRE-ORDER, URGENT`; `Hold Pre-order` option for early friends.
   - Real-time `Calls from Tables` queue: Audio chime, "On my way" $\to$ "Done".
   - Settlement Verification: Cash skips photo; Online requires real camera capture and upload of payment-success slip.
4. **Kitchen Kiosk App (`/kitchen` - Android Tablet Kiosk):**
   - For **Chefs & Kitchen Staff** (10"–12" landscape Android tablet).
   - Pairing code authentication (no personal staff credentials).
   - First-come-first-served KOT ticket matrix with elapsed timers (*turns Amber at 10 min, Red at 20 min*).
   - Urgent pre-order tickets pinned to top with dedicated audio alert.
   - Strike-through item checkboxes and whole ticket `Ready` button (notifies captain and updates online order).
   - 10-minute `Recently Done` recall drawer.
   - Head Chef Inventory Reduction modal: Unlocked via Head Chef PIN and Manager permission to log stock used in cooking or wasted with FIFO batch depletion.

```mermaid
flowchart TD
    subgraph Clients["Client Applications"]
        CUST["1. Customer App / QR Web<br/>(Mobile Viewport)"]
        POS["2. Restaurant Web POS<br/>(Desktop / Landscape Tablet)"]
        CAPT["3. Captain App<br/>(Mobile Tablet / Phone)"]
        KTCH["4. Kitchen App<br/>(Android Kiosk Tablet)"]
    end

    subgraph Security["Edge Security & Auth Gateway"]
        MW["Next.js Middleware<br/>(Route Matching & Token Verify)"]
        TG["requireTenantContext Guard<br/>(Role Permissions + Outlet Boundary)"]
    end

    subgraph Realtime["Distributed State Engine"]
        REDIS["Redis Pub/Sub & Lock Manager<br/>(Table Locks, Live Sessions, Event Channels)"]
        SSE["SSE / WebSocket Router<br/>(/api/realtime/stream)"]
    end

    subgraph Services["Core Backend Services"]
        S_AUTH["Auth, Staff & Shift Service"]
        S_FLOOR["Floor, Tables & Co-Order Sessions"]
        S_BOOK["3h Slot Bookings & Add-ons Engine"]
        S_ORDER["Orders, KOT Router & Kitchen Board"]
        S_BILL["Invoicing, Sequential Numbers & Tax"]
        S_INV["Inventory, Perishable Batches & Expenses"]
        S_CALL["Call Captain Queue & Escalation"]
    end

    subgraph Storage["Persistent Data Tier"]
        DB[("MongoDB Atlas Database<br/>(14 Domain Clusters)")]
        BLOB[("Object Storage & CDN<br/>(Dish Photos, Slips, Documents)")]
    end

    CUST --> MW
    POS --> MW
    CAPT --> MW
    KTCH --> MW

    MW --> TG
    TG --> Services

    Services <--> REDIS
    REDIS --> SSE
    SSE -.-> CUST
    SSE -.-> POS
    SSE -.-> CAPT
    SSE -.-> KTCH

    Services <--> DB
    Services <--> BLOB
```

---

## 2. Security & Zero-Day Vulnerability Remediation (P0)

### 2.1 Backdoor Password Elimination & Credentials Security
- **File:** [app/api/auth/[...nextauth]/route.ts](file:///e:/sparsh/plateful/app/api/auth/[...nextauth]/route.ts#L42-L46)
- **Action:**
  - Delete `const expectedDefaultPass = process.env.DEFAULT_PASSWORD || 'Kuldeep@123'`.
  - Passwords must be verified strictly using `await bcrypt.compare(credentials.password, user.passwordHash)`.
  - Delete fallback secret `'d3c1a967f62d854ea0134bc57b290dfc'` on line 137. Require `process.env.NEXTAUTH_SECRET` to be populated or throw during initialization.
  - Delete `DEFAULT_PASSWORD` from `.env`. Rotate all live credentials (MongoDB Atlas, Gmail SMTP app password, Vercel Blob token, Razorpay secret).

### 2.2 Rebuilding the Password Reset Flow
- **Files:** Replace [app/api/auth/reset-password/route.ts](file:///e:/sparsh/plateful/app/api/auth/reset-password/route.ts) with two distinct endpoints:
  1. `POST /api/auth/reset-password/request`:
     - Accepts `{ emailOrUsername }`.
     - Looks up user. If found, generates a 6-digit numeric OTP with a 10-minute expiration.
     - Saves `{ userId, otpHash, expiresAt }` in `PasswordResetToken` collection.
     - Dispatches email via nodemailer (Gmail SMTP) or logs in development.
     - Implements sliding window rate limiting (max 3 requests per 15 minutes per IP).
  2. `POST /api/auth/reset-password/verify`:
     - Accepts `{ emailOrUsername, otp, newPassword }`.
     - Validates OTP and expiration. Hashes `newPassword` with bcrypt (cost 10) and updates `user.passwordHash`.
     - Invalidates OTP token immediately upon successful reset.

### 2.3 Registration Hardening & Staff Provisioning
- **File:** [app/api/auth/register/route.ts](file:///e:/sparsh/plateful/app/api/auth/register/route.ts)
- **Action:**
  - Strip `role` from the request schema completely.
  - Hardcode `assignedRole = 'customer'`.
  - Case-insensitive uniqueness check for both `email` and `username`.
  - Create `POST /api/staff`: Restricted strictly to authenticated `owner` and `manager` roles to provision staff accounts (`captain`, `cashier`, `head_chef`, `manager`).

### 2.4 Locking the Database Seed Endpoint
- **File:** [app/api/seed/route.ts](file:///e:/sparsh/plateful/app/api/seed/route.ts)
- **Action:**
  - Add production environment lock:
    ```typescript
    if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_PROD_SEED) {
      return NextResponse.json({ error: 'Database seeding is disabled in production.' }, { status: 403 });
    }
    ```
  - Require authorization header `x-admin-seed-token: ${process.env.ADMIN_SEED_SECRET}` or an active `superadmin` session.

### 2.5 Securing Payment Verification
- **File:** [app/api/payments/verify/route.ts](file:///e:/sparsh/plateful/app/api/payments/verify/route.ts)
- **Action:**
  - Delete `if (isMock)` bypass block.
  - Require real HMAC SHA-256 signature verification matching Razorpay specification:
    ```typescript
    const bodyStr = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(bodyStr)
      .digest('hex');
    if (expectedSignature !== razorpaySignature) {
      return NextResponse.json({ error: 'Payment signature verification failed.' }, { status: 400 });
    }
    ```

### 2.6 Universal Tenant Boundary Guard (`requireTenantContext`)
- Create `lib/auth/tenantGuard.ts` used across all API routes:
  ```typescript
  export async function requireTenantContext(
    req: Request, 
    allowedRoles: Array<'superadmin' | 'owner' | 'manager' | 'cashier' | 'captain' | 'customer' | 'head_chef'>
  ) {
    const user = await getAuthSession();
    if (!user) return { error: 'Unauthorized: Authentication required.', status: 401 };
    if (!allowedRoles.includes(user.role as any)) {
      return { error: `Forbidden: Access denied for role '${user.role}'.`, status: 403 };
    }

    const { searchParams } = new URL(req.url);
    const queryRestaurantId = searchParams.get('restaurantId');

    // Superadmin has cross-tenant oversight; other roles are strictly locked to their assigned restaurant
    const effectiveRestaurantId = user.role === 'superadmin' 
      ? (queryRestaurantId || user.restaurantId || 'r1')
      : user.restaurantId;

    if (!effectiveRestaurantId && user.role !== 'customer') {
      return { error: 'Tenant context (restaurantId) is missing.', status: 400 };
    }

    return { user, restaurantId: effectiveRestaurantId };
  }
  ```

---

## 3. Data Models Specification (14 SRS Clusters)

Refactor and expand `lib/db/models` to match the 14 SRS Clusters:

### Cluster 1: Tenancy & Identity (`User`, `Outlet`, `StaffProfile`, `ShiftLog`)
- **`User.ts`:**
  - `id`: String (unique, primary).
  - `username`: String (lowercase, unique, indexed).
  - `email`: String (lowercase, unique, sparse, indexed).
  - `phone`: String (sparse, indexed).
  - `passwordHash`: String.
  - `pinHash`: String (for 4-digit quick shift change / chef actions).
  - `role`: Enum `['customer', 'owner', 'manager', 'cashier', 'captain', 'head_chef', 'superadmin']`.
  - `restaurantId`: String (indexed).
  - `counterId`: String.
  - `assignedTables`: String[] (e.g. `['T1', 'T2', 'T3', 'T4', 'T5']`).
  - `monthlySalary`: Number.
  - `joinedDate`: Date.
  - `lastWorkingDate`: Date (nullable; disables account if past).
  - `inventoryPermission`: Boolean (for Head Chef).
  - `isActive`: Boolean (default true).
- **`ShiftLog.ts`:**
  - `id`: String.
  - `outletId`: String (indexed).
  - `staffId`: String (indexed).
  - `staffName`: String.
  - `role`: String.
  - `shiftStartedAt`: Date.
  - `shiftEndedAt`: Date.
  - `billsSettledCount`: Number.
  - `cashCollected`: Number.
  - `cardCollected`: Number.
  - `upiCollected`: Number.
  - `notes`: String.

### Cluster 3: Catalog & Menu (`MenuSection`, `MenuItem`, `PriceRule`)
- **`MenuItem.ts`:**
  - `id`: String (unique).
  - `restaurantId`: String (indexed).
  - `section`: Enum `['Starters', 'Appetizers', 'Main course', 'South Indian', 'Drinks', 'Desserts']`.
  - `name`: String (required).
  - `price`: Number (required, min 0).
  - `isVeg`: Boolean (required).
  - `description`: String.
  - `image`: String (required per SRS FR-B.10.1).
  - `servingNote`: String (e.g., "Served in a steel katori with green chutney").
  - `presentationNote`: String.
  - `isAvailable`: Boolean (default true).
  - `priceRules`: [{ `name`: String, `discountPrice`: Number, `startTime`: String, `endTime`: String, `isActive`: Boolean }].
  - `isPreorderAllowed`: Boolean (default true).

### Cluster 4: Floor, Sessions & Table Calls (`Table`, `TableSession`, `TableCall`)
- **`Table.ts`:**
  - `id`: String (unique).
  - `restaurantId`: String (indexed).
  - `number`: Number.
  - `capacity`: Number (2, 4, 6, 8, 12, 20).
  - `section`: Enum `['Indoor', 'Outdoor', 'VIP', 'Hall']`.
  - `counterId`: String (indexed).
  - `qrToken`: String (unique, indexed).
  - `qrIssuedAt`: Date.
  - `isJoinable`: Boolean (default false).
  - `isActive`: Boolean (default true).
  - `status`: Enum `['available', 'occupied', 'booked_soon', 'booked_later', 'billing', 'settling']`.
  - `activeSession`: Embedded `TableSession` object.
- **`TableSession` Sub-Schema:**
  - `sessionId`: String.
  - `adminCustomerId`: String.
  - `adminCustomerName`: String.
  - `adminCustomerPhone`: String.
  - `openedVia`: Enum `['qr_scan', 'captain', 'manager']`.
  - `openedByStaffId`: String.
  - `startedAt`: Date.
  - `participants`: [{ `userId`: String, `name`: String, `phone`: String, `joinedAt`: Date }].
  - `items`: [{ `menuItemId`: String, `name`: String, `quantity`: Number, `price`: Number, `addedBy`: String, `note`: String, `status`: String }].
  - `total`: Number.
  - `hasBillBadge`: Boolean.
  - `preparationNote`: String.
- **`TableCall.ts`:**
  - `id`: String (unique).
  - `restaurantId`: String (indexed).
  - `tableId`: String (indexed).
  - `tableNumber`: Number.
  - `counterId`: String.
  - `assignedCaptainId`: String.
  - `reason`: Enum `['Tidy or clean the table', 'Add seats or rearrange', 'Bring the bill', 'Other help']`.
  - `status`: Enum `['new', 'on_my_way', 'done', 'escalated']`.
  - `calledAt`: Date.
  - `respondedAt`: Date.
  - `escalatedTo`: String.

### Cluster 5: Orders & Kitchen Board (`Order`, `KitchenTicket`)
- **`Order.ts`:**
  - `id`: String (e.g. `o1042`).
  - `tokenNumber`: Number (e.g. 42).
  - `restaurantId`: String (indexed).
  - `type`: Enum `['dine-in', 'pickup', 'delivery']`.
  - `tableId`: String.
  - `tableNumber`: Number.
  - `customerName`: String.
  - `customerPhone`: String.
  - `deliveryAddress`: String.
  - `items`: [{ `menuItemId`: String, `name`: String, `quantity`: Number, `price`: Number, `note`: String, `isAddon`: Boolean, `isPrepared`: Boolean }].
  - `total`: Number.
  - `status`: Enum `['pending', 'accepted', 'in_kitchen', 'preparing', 'ready', 'dispatched', 'completed', 'rejected', 'cancelled']`.
  - `autoAcceptAt`: Date (60s countdown).
  - `rejectionReason`: String.
- **`KitchenTicket.ts`:**
  - `id`: String (e.g. `kt_14`).
  - `serialNumber`: Number.
  - `restaurantId`: String (indexed).
  - `orderId`: String (indexed).
  - `source`: Enum `['dine_in', 'parcel', 'online', 'delivery']`.
  - `tableNumber`: Number.
  - `isUrgentPreorder`: Boolean (default false).
  - `items`: [{ `name`: String, `quantity`: Number, `note`: String, `isAddon`: Boolean, `prepared`: Boolean }].
  - `status`: Enum `['new', 'in_progress', 'ready', 'done']`.
  - `createdAt`: Date.
  - `readyAt`: Date.
  - `recalledAt`: Date.

### Cluster 6: Invoicing, Tax & Settlement (`Bill`, `InvoiceSequence`)
- **`Bill.ts`:**
  - `id`: String (e.g. `B-2291`).
  - `invoiceNumber`: String (unique, e.g. `INV/2026-27/0042`).
  - `restaurantId`: String (indexed).
  - `tableNumber`: Number.
  - `customerName`: String.
  - `customerPhone`: String.
  - `startedBy`: String.
  - `settledBy`: String.
  - `items`: [{ `name`: String, `quantity`: Number, `price`: Number }].
  - `subtotal`: Number.
  - `taxableCharges`: Number.
  - `cgst`: Number (e.g. 2.5%).
  - `sgst`: Number (e.g. 2.5%).
  - `taxTotal`: Number.
  - `serviceCharge`: Number (voluntary, default 0).
  - `advanceDeducted`: Number (booking deposit).
  - `roundOff`: Number.
  - `grandTotal`: Number (amount payable).
  - `paymentMode`: Enum `['Cash', 'Online', 'Card', 'UPI']`.
  - `slipPhoto`: String (captured camera proof for online payments).
  - `refundStatus`: Enum `['None', 'Requested', 'Refunded']`.
  - `refundReason`: String.
  - `refundAmount`: Number.
  - `reprintCount`: Number (default 0).
  - `lastReprintedAt`: Date.
  - `createdAt`: Date.
- **`InvoiceSequence.ts`:**
  - `outletId`: String (unique compound with `financialYear`).
  - `financialYear`: String (e.g. `2026-27`).
  - `lastSequence`: Number (incremented atomically).

### Cluster 7: Bookings & 3h Slot Reservations (`Reservation`, `SlotTemplate`, `BookingAddon`)
- **`Reservation.ts`:**
  - `id`: String (e.g. `b101`).
  - `restaurantId`: String (indexed).
  - `userId`: String (indexed).
  - `customerName`: String.
  - `customerPhone`: String.
  - `bookingType`: Enum `['table', 'birthday', 'kitty_party', 'anniversary', 'party_hall']`.
  - `date`: String (YYYY-MM-DD).
  - `slot`: String (e.g. `6:30 PM – 9:30 PM`, 3-hour fixed).
  - `partySize`: Number.
  - `tableId`: String.
  - `tableNumber`: Number.
  - `status`: Enum `['tentative_hold', 'confirmed', 'arrived', 'completed', 'cancelled', 'no_show', 'rescheduled']`.
  - `bookingCharge`: Number.
  - `hallCharge`: Number (50% for party bookings, non-adjustable).
  - `adjustableCredit`: Number (adjusted in final bill).
  - `addonsPaid`: Number.
  - `addons`: [{ `name`: String, `variant`: String, `price`: Number, `typedText`: String, `serveAt`: String, `isFulfilled`: Boolean }].
  - `preorderItems`: [{ `menuItemId`: String, `name`: String, `quantity`: Number, `price`: Number }].
  - `specialRemarks`: String.
  - `isPreorderReleased`: Boolean (default false).
  - `createdAt`: Date.
- **`BookingAddon.ts`:**
  - `id`: String.
  - `restaurantId`: String (indexed).
  - `category`: Enum `['cakes', 'flowers_tags', 'petal_writing', 'decorations']`.
  - `name`: String.
  - `variants`: [{ `flavor`: String, `size`: String, `price`: Number }].
  - `price`: Number.
  - `image`: String.
  - `minNoticeHours`: Number (12 for cakes, 48 for decorations).
  - `isPartyOnly`: Boolean.
  - `status`: Enum `['Available', 'Currently unavailable', 'Out of order']`.

### Cluster 10: Reviews (`Review` with 4 Dimensions)
- **`Review.ts`:**
  - `id`: String (unique).
  - `restaurantId`: String (indexed).
  - `visitId`: String (unique, indexed).
  - `userId`: String.
  - `userName`: String.
  - `foodRating`: Number (1–5).
  - `presentationRating`: Number (1–5).
  - `ambianceRating`: Number (1–5).
  - `staffRating`: Number (1–5).
  - `text`: String.
  - `photoUrl`: String.
  - `ownerResponse`: String.
  - `createdAt`: Date.

### Cluster 11: Inventory, Batches, Movements & Partners (`InventoryItem`, `InventoryBatch`, `InventoryPartner`, `Expense`)
- **`InventoryItem.ts`:**
  - `id`: String (unique).
  - `restaurantId`: String (indexed).
  - `name`: String.
  - `section`: Enum `['Grocery', 'Dairy products', 'Fruits', 'Kitchen essentials', 'Cutlery', 'Vegetables', 'Packed items', 'Raw spices', 'Decoration', 'Wastage', 'Others']`.
  - `currentQuantity`: Number.
  - `unit`: Enum `['kg', 'ltr', 'pcs', 'units']`.
  - `closingStockPoint`: Number.
  - `warningMargin`: Number (default 1.5).
  - `maxOrderQuantity`: Number.
  - `orderUpToLevel`: Number.
  - `preferredPartner`: String.
  - `lastOrderedDate`: String.
  - `batches`: [{ `batchId`: String, `quantity`: Number, `receivedDate`: Date, `expiryDate`: Date }].
- **`InventoryPartner.ts`:**
  - `id`: String.
  - `restaurantId`: String (indexed).
  - `name`: String.
  - `shopAddress`: String.
  - `mobile`: String.
  - `email`: String.
- **`Expense.ts`:**
  - `id`: String.
  - `restaurantId`: String (indexed).
  - `date`: String.
  - `category`: Enum `['Raw Material', 'Utilities', 'Salaries', 'Suppliers', 'Maintenance', 'Other']`.
  - `itemName`: String.
  - `quantity`: String.
  - `unitCost`: Number.
  - `amount`: Number.
  - `receiptPhoto`: String.
  - `notes`: String.

---

## 4. Production-Ready Dummy Data & Fixtures Specification

The database seed fixtures in `scripts/seedFixtures.ts` and `scripts/seed.ts` will be updated to reflect the complete, interconnected state machine of the prototype:

### Primary Restaurant Tenant: `Spice Route, Bandra West, Mumbai` (`r1`)
- **GSTIN:** `27AABCU9603R1ZM` (Verified).
- **FSSAI Licence:** `11521014000452`.
- **Operating Hours:** 12:00 PM to 12:00 AM (Daily).
- **Slot Templates:** 3-hour slots starting at `12:00 PM`, `1:00 PM`, `6:30 PM`, `7:00 PM`, `8:00 PM`.
- **Bill Charges Settings:** GST enabled (CGST 2.5%, SGST 2.5%), Voluntary Service Charge 5% (switched off by default), Packaging charge ₹25.

### Staff Accounts & Shift Hierarchy:
1. **Owner (`u_owner`):** Vikram Mehta (`vikram.owner`), PIN `1111`, Salary ₹1,50,000. Full platform oversight.
2. **Manager (`u_mgr`):** Priya Nair (`priya.manager`), PIN `2222`, Salary ₹55,000. Full floor, booking, inventory, and staff oversight.
3. **Cashier (`u_cashier`):** Karan Malhotra (`karan.cashier`), PIN `3333`, Salary ₹28,000. Billing, quick bills, and shift handover console.
4. **Captain 1 (`u_capt1`):** Aman Joshi (`aman.captain`), PIN `4444`, Salary ₹22,000. Assigned to Counter 1 (Tables T1–T8).
5. **Captain 2 (`u_capt2`):** Rohit Verma (`rohit.captain`), PIN `5555`, Salary ₹22,000. Assigned to Counter 2 (Tables O1–O4, V1–V2, Hall).
6. **Head Chef (`u_chef`):** Suresh Rao (`suresh.chef`), PIN `1234`, Salary ₹45,000. Kitchen tablet inventory reducer permission.
7. **Customer 1 (`u_riya`):** Riya Kapoor (`riya.eats`), verified mobile `+91-9876543210`. Active booking on Table T5.
8. **Customer 2 (`u_rahul`):** Rahul Sharma (`rahul.foodie`), verified mobile `+91-9811122233`. Joined Table T2.

### Table Layout & Real-Time States (Matching Prototype `vTables` & `TS`):
- **Indoor Section (Counter 1):**
  - `T1`: 4 seats, `available` (Green).
  - `T2`: 2 seats, `occupied` (Red) — Customer Rahul Sharma, started by Captain Aman, order: Veg Biryani, Filter Coffee, Indian Taco. Total: ₹450.
  - `T3`: 4 seats, `available` (Green).
  - `T4`: 4 seats, `occupied` (Red with `Bill` Badge) — Customer Aman S., order: Volcano paneer tikka, Galouti dream. Total: ₹770. Bill requested!
  - `T5`: 4 seats, `booked_later` (Grey) — Reserved for Riya Kapoor (7:00 PM–10:00 PM, 2 guests). Pre-order: 2x Masala soda, 1x Hara bhara kebab.
  - `T6`: 4 seats, `available` (Green).
  - `T7`: 4 seats, `occupied` (Red) — Walk-in guest, taken by Captain Aman. Total: ₹180.
  - `T8`: 6 seats, `booked_soon` (Yellow) — Reserved for Priya M. (7:30 PM, starts in 20 min). Capacity 4 guests.
- **Outdoor Section (Counter 2):**
  - `O1`: 2 seats, `available` (Green).
  - `O2`: 2 seats, `available` (Green).
  - `O3`: 4 seats, `occupied` (Red) — Meera D. Total: ₹260.
  - `O4`: 4 seats, `available` (Green).
- **VIP Section & Hall (Counter 2):**
  - `V1`: 6 seats, `available` (Green).
  - `V2`: 8 seats, `booked_later` (Grey) — Anil K., 8:00 PM party of 6 with 6x welcome drinks.
  - `Hall`: 30 seats, `booked_later` (Grey) — Birthday Party (5:00 PM–8:00 PM, 20 guests, Balloon arch package).

### Kitchen KOT Board Fixtures (Matching Prototype `k-board`):
1. **Ticket #1 (`kt_urgent_t5`):** Table T5 (Riya K.), `PRE-ORDER, URGENT` (Pinned to top). Items: 2x Masala soda, 1x Hara bhara kebab. Elapsed: 01:15.
2. **Ticket #2 (`kt_14`):** Table T4, Elapsed: 06:12. Items: Volcano paneer tikka (note: less spicy), Galouti dream, 2x Garlic naan (`ADD-ON`).
3. **Ticket #3 (`kt_15`):** Parcel #15, Elapsed: 12:40 (Amber). Items: 2x Veg biryani (note: extra raita).
4. **Ticket #4 (`kt_16`):** Online #1042, Elapsed: 21:05 (Red). Items: 2x Paneer tikka, 1x Naan.
5. **Recently Done Drawer:** Ticket #13 (Table T2, Ready 7:31), Ticket #12 (Parcel, Ready 7:28) with 10-minute recall button.

### Pre-Booking Calendar Timeline Fixtures (Matching Prototype `CE`):
- `T1`: Tentative Hold (8:00 PM–11:00 PM, expires in 24 hours).
- `T2`: Online Booking (Aman S., 12:00 PM–3:00 PM, 2 guests).
- `T3`: Manager Phone Booking (Priya M., 6:30 PM–9:30 PM, 3 guests).
- `T4`: Blocked Time (12:00 PM–6:00 PM, reason: "Private Corporate Lunch Event").
- `T5`: Online Booking (Riya K., 7:00 PM–10:00 PM, 2 guests, Vanilla Cake 500g serve at 8:30 PM, Petal writing: "Happy Birthday").
- `T6`: Manager Visit Booking (Meera D., 1:00 PM–4:00 PM, 2 guests).
- `Hall`: Online Party Booking (Birthday, 5:00 PM–8:00 PM, 20 guests, Balloon arch).

### Low-Stock Inventory & Expiry Batches (Matching Prototype `IV` & Pop-up):
- **Milk (Dairy products):** Qty: 9 ltr, Closing Point: 7 ltr, Warning Margin: 1.5, Max Order: 25, Order Up To: 30, Expiry: 19 Nov 2026, Partner: Sharma Dairy $\to$ **Running Low!**
- **Paneer (Dairy products):** Qty: 20 kg, Closing Point: 7 kg, Warning Margin: 1.5, Expiry: 24 Nov 2026, Partner: Sharma Dairy.
- **Mango (Fruits):** Qty: 13 kg, Closing Point: 10 kg, Warning Margin: 1.5, Partner: Fresh Mart $\to$ **Running Low!**
- **Maida (Grocery):** Qty: 60 kg, Closing Point: 50 kg, Warning Margin: 1.5, Partner: Annapurna Traders $\to$ **Running Low!**
- **Steel Katori (Cutlery):** Qty: 120 pcs, Closing Point: 40 pcs.

### Active Table Calls Queue (Matching Prototype `vCalls`):
- **Call #1:** Table T5, Reason: `Bring the bill`, Status: `new`, Elapsed: 45s.
- **Call #2:** Table T2, Reason: `Tidy or clean the table`, Status: `on_my_way` (Captain Aman Joshi responding).

---

## 5. Complete Backend API Route Architecture

Every endpoint strictly enforces `requireTenantContext(req, allowedRoles)` and isolates queries to `{ restaurantId }`:

### Authentication & Staff Management
- `POST /api/auth/staff/login`: Staff authentication with outlet code + username + password.
- `POST /api/auth/reset-password/request`: Sends time-limited OTP to user's registered email/phone.
- `POST /api/auth/reset-password/verify`: Verifies OTP and commits new password hash.
- `POST /api/auth/register`: Public customer registration (locked to `role: 'customer'`).
- `GET /api/staff`: Lists outlet staff, status, table assignments, and monthly salary log.
- `POST /api/staff`: Provision new Captain, Cashier, or Manager accounts (Owner/Manager only).
- `PATCH /api/staff/[id]/leave`: Record last working date and terminate staff sessions.
- `POST /api/staff/shift/close`: Cashier shift summary submission (bills settled, cash taken) and log-off.

### Floor, Tables & Co-Ordering Handshake
- `GET /api/tables`: Floor grid tables with section filters (`Indoor`, `Outdoor`, `VIP`, `Hall`).
- `POST /api/tables`: Add new table, generates unique `qrToken` and PDF preview.
- `DELETE /api/tables/[id]`: Safely remove table (blocks deletion if active session or future booking exists).
- `POST /api/tables/[id]/qr/regenerate`: Invalidate old QR code and generate new secure token.
- `GET /api/qr/[token]/resolve`: Resolves table, active session, and restaurant profile for mobile scanner.
- `POST /api/tables/[id]/session/join-request`: Friend scans QR $\to$ broadcasts join request to Session Admin.
- `PATCH /api/tables/[id]/session/join-response`: Session Admin accepts or denies join request.
- `POST /api/tables/[id]/calls`: Customer sends Call Captain request (with reason and 60s throttle).
- `PATCH /api/tables/[id]/calls/[callId]`: Captain updates status (`on_my_way` $\to$ `done`).

### Bookings, 3h Slots & Pre-Orders
- `GET /api/bookings/availability`: Checks 3h movie slots and returns available/locked tables for guest count.
- `POST /api/bookings/holds`: Holds selected table for 5–10 minutes during checkout.
- `POST /api/bookings`: Confirms reservation with advance payment, add-ons (cakes, decorations), and pre-orders.
- `PATCH /api/bookings/[id]/preorder`: Customer edits welcome drinks/starters until 30 minutes before slot.
- `POST /api/bookings/[id]/arrive`: Mark guest arrived, releases pre-order to kitchen as urgent ticket.
- `POST /api/bookings/[id]/hold-preorder`: Captain seats friend while keeping pre-order on hold for booker.
- `POST /api/bookings/[id]/reschedule`: Reschedule booking once within 3 working days.
- `GET /api/bookings/calendar`: 30-minute time-axis timeline data for Manager Pre-Booking calendar.
- `POST /api/bookings/blocks`: Manager adds private event or maintenance block.

### Kitchen Board & KOT Management
- `GET /api/kitchen/tickets`: Live kitchen order tickets for kiosk board.
- `PATCH /api/kitchen/tickets/[id]/items/[index]`: Strike-through item toggle (`prepared: true`).
- `POST /api/kitchen/tickets/[id]/ready`: Mark ticket ready, notifies captain and online order tracker.
- `POST /api/kitchen/tickets/[id]/recall`: Recall ticket back to board within 10-minute grace period.
- `POST /api/kitchen/inventory/use`: Head Chef PIN-authenticated stock deduction (`Used in cooking` / `Wasted`).

### Billing, Taxes & Settlements
- `POST /api/bills/calculate`: Computes bill breakdown using exact SRS formula:
  $$\text{Subtotal} + \text{Charges} + \text{CGST} + \text{SGST} + \text{Voluntary Service Charge} - \text{Advance Credit} = \text{Amount Payable}$$
- `POST /api/bills/settle`: Settles table session, generates sequential invoice number (`INV/2026-27/0042`), records cashier name, stores uploaded slip photo, returns table to Green, and opens 10-minute review window.
- `PATCH /api/bills/[id]/refund`: Issues credit note and refund with Manager PIN verification.
- `POST /api/bills/[id]/reprint`: Logs reprint audit count and dispatches to Print Helper.

### Reviews & Quality Feedback
- `POST /api/reviews`: Validates 10-minute server review window, records 4 ratings (*Food, Presentation, Ambiance, Staff & Service*), uploads photo, and updates outlet score.

---

## 6. Frontend Applications & Screen Blueprint

### Application 1: Restaurant Web App (POS & Operations)
- **Floor & POS View (`/manager/tables`):**
  - Left $3/4$: Section tabs (`All`, `Indoor`, `Outdoor`, `VIP`), table tiles color-coded (*Green, Red, Yellow, Grey*), Bill badge indicators, selected table blue halo.
  - Right $1/4$ Persistent Panel: Context tabs (`Dine In`, `PickUp/Delivery`, `Quick Bill`), sub-tabs (`Order/KOT`, `Billing`), item quantity modifiers, prep notes, "Send KOT", "Print Bill", and "Settle Bill".
  - Footer Action Ribbon: "Manage tables", "Manage pre-booking", "Booking settings", "Refresh".
- **Pre-Booking Calendar (`/manager/calendar`):**
  - Timeline grid with 30-minute columns from 12:00 PM to 11:00 PM.
  - Rows for tables T1–T8, O1–O4, V1–V2, Hall.
  - Interactive event blocks colored by source (*Red: Online, Blue: Manager phone, Grey hatched: Blocked, Dashed: Hold*).
  - Event Inspector: Customer details, advance collected, task checklist (cakes/flowers/decorations), pre-order list.
- **Manage Tables View (`/manager/tables/manage`):**
  - Table counter with stepper buttons (`-` and `+`).
  - Table directory with capacity, area dropdown, download QR PNG, print QR, and "Download All QR Codes (PDF)".
- **Inventory & Expenses Console (`/manager/expenses`):**
  - View switcher: `Currently available inventory`, `Nearly closing stock (4)`, `Expenses`.
  - Section chips (`Grocery`, `Dairy`, `Cutlery`, etc.).
  - Low-stock warning table with suggested reorder calculation and "Send list to partner" modal (WhatsApp/SMS).
  - 15-second pop-up alert when stock breaches closing threshold.
- **Cashier Shift Console (`/manager/account` or `/cashier`):**
  - Shift summary display: Active hours, total bills settled, cash collected, card/UPI totals.
  - "Close Shift & Log Off" button freeing terminal.

### Application 2: Customer App & Mobile Web QR (`/customer` & `/menu`)
- **Visual Home Feed (`/customer`):**
  - City dropdown (default Mumbai), three-way toggle (`Veg`, `Both`, `Non-veg`), QR scanner icon in header.
  - 24-hour Stories tray on top.
  - Instagram-style vertical feed mixing restaurant plating showcases and customer reviews.
- **3-Hour Movie-Style Slot Booking (`/customer/book/[id]`):**
  - Step 1: Dine-in Table vs Party/Event selector, Date picker (up to 30 days), Guest count stepper.
  - Step 2: Movie showtime slot cards (12:00–3:00 PM, 6:30–9:30 PM, etc.). Capacity lock disables oversized or undersized tables.
  - Step 3: Add-ons & Extras (Vanilla cake 500g, Petal writing with 30-character text box, Party decoration).
  - Step 4: Pre-order welcome drinks & starters (billed at dining checkout).
  - Step 5: Advance payment summary (terms agreement, Razorpay integration).
- **Table QR Menu with Co-Ordering (`/menu/[tableToken]`):**
  - Displays restaurant verified plating photos, veg/non-veg dots, and serving notes.
  - Co-ordering Handshake:
    - Host scanner gets "You are Session Admin" banner.
    - Friend scanner gets "Requesting to join Table..." screen.
    - Host receives centered modal: `[ACCEPT] / [DENY]`.
    - Live mirrored cart upon acceptance.
  - "Call Captain" Floating Button:
    - Opens drawer with 4 reasons (*Tidy table, Add seats, Bring bill, Other help*).
    - Status changes to "Captain Aman Joshi is on the way".
- **10-Minute Post-Billing Review (`/customer/review/[visitId]`):**
  - Countdown timer: `09:42 left to review`.
  - 4 Star Sliders: Food Quality, Culinary Presentation, Ambiance, Staff & Service.
  - Photo upload and review text submission.

### Application 3: Captain Mobile App (`/captain`)
- **Zone Floor Map (`/captain`):**
  - Displays tables assigned to captain's counter (e.g. Counter 1: T1–T8).
  - State colors: Green (Available), Red (Occupied), Yellow (Starting soon / Bill requested), Grey (Booked later).
- **Order Taking (`/captain/order/[tableId]`):**
  - Menu catalog with photos, item steppers (`-` and `+`), prep notes box.
  - "Continue" button: Sets table Red on POS, pushes KOT to Kitchen Board.
- **Bookings & Arrival Queue (`/captain/bookings`):**
  - Lists counter bookings by time.
  - "Arrived" button: Marks guest arrived, releases pre-order to kitchen as urgent ticket.
  - "Hold Pre-order" button: Seats friend while holding pre-order for host.
- **Calls from Tables Queue (`/captain/calls`):**
  - Real-time list of table calls with reasons and timers.
  - "On my way" $\to$ "Done" action toggles with audio alert.
- **Settlement Verification (`/captain/settle/[tableId]`):**
  - Mode selector: Cash vs Online.
  - **Online:** Device camera captures payment screenshot, uploads to CDN, attaches to bill, and frees table.

### Application 4: Kitchen Kiosk App (`/kitchen`)
- **Route:** `app/(dashboard)/kitchen/page.tsx`.
- **Landscape Kiosk Layout:** Dark kitchen theme, large tap targets, audio chimes.
- **Live Ticket Board:**
  - Header: Ticket #, Source badge (Table 4, Parcel, Online #1042), Elapsed timer.
  - Timer color coding: White ($< 10$m), Amber ($10–20$m), Red ($> 20$m).
  - Urgent pre-order tickets pinned to top.
  - ADD-ON tags for supplementary orders.
  - Item strike-through Prepared ticks.
  - "Ready" button: Notifies captain, moves ticket to Recently Done drawer.
- **Recently Done Drawer:** 10-minute recall queue to restore tickets marked ready by mistake.
- **Head Chef Inventory Modal:** PIN-protected modal to deduct ingredients used in cooking or wasted.

---

## 7. Real-Time Architecture & State Machines

### State Machine 1: Table Session Lifecycle
```mermaid
stateDiagram-v2
    [*] --> Available: Table Clean & Free (Green)
    Available --> Occupied: QR Scan / Captain Start Order (Red)
    Available --> BookedLater: Booking > 30m away (Grey)
    BookedLater --> BookedSoon: Slot starts in <= 30m (Yellow)
    BookedSoon --> Occupied: Guest Arrived / Pre-order Released (Red)
    Occupied --> BillRequested: Customer / Captain Requests Bill (Red + Bill Badge)
    BillRequested --> Settling: Settle initiated / Slip capture
    Settling --> Available: Payment Verified -> Table Freed (Green)
```

### State Machine 2: Kitchen Ticket & Online Order Lifecycle
```mermaid
stateDiagram-v2
    [*] --> PendingOnline: Online order placed
    PendingOnline --> Accepted: Manual Accept / 60s Auto-Accept
    PendingOnline --> Rejected: Rejected with reason (Auto-refund)
    Accepted --> InKitchen: Ticket generated on Kitchen Board
    InKitchen --> Ready: Chef ticks all items & marks Ready
    Ready --> Dispatched: Delivery / Pickup handoff
    Dispatched --> Completed: Delivery confirmed
```

---

## 8. Implementation Steps & Task Breakdown

### Step 1: Security Shield & Backdoor Neutralization
- [x] Remove hardcoded backdoor password `Kuldeep@123` from `app/api/auth/[...nextauth]/route.ts`.
- [x] Implement OTP-based password reset in `app/api/auth/reset-password`.
- [x] Hardcode public registration to `role: 'customer'` in `app/api/auth/register/route.ts`.
- [x] Protect `POST /api/seed` with environment guard and admin secret token.
- [x] Remove `isMock` bypass in `app/api/payments/verify/route.ts`.
- [x] Deploy `requireTenantContext` guard across core API endpoints.

### Step 2: Database Models & Realistic Seed Fixtures
- [x] Expand Mongoose schemas in `lib/db/models` (Bill refund/reprint fields, sequential invoice numbers, Table sections, 4-metric Reviews, Booking add-ons, Inventory & Partners, KitchenTicket, TableCall).
- [x] Update `scripts/seedFixtures.ts` and `scripts/seed.ts` with complete, rich dummy data:
  - 14 tables across Indoor, Outdoor, VIP sections in realistic active states.
  - 9 accounts across Owner, Manager, Cashier, Captains, Head Chef (with PIN), Customers, Superadmin.
  - Kitchen tickets with elapsed timers and pre-orders.
  - 3-hour booking slots with add-ons and pre-orders.
  - Low-stock inventory items triggering 15s alerts with supplier directory.
  - Sequential bills and 4-dimension reviews.

### Step 3: Kitchen Kiosk App (`/kitchen`)
- [x] Build `app/(dashboard)/kitchen/page.tsx` with kiosk landscape tablet UI.
- [x] Implement live KOT ticket board with elapsed timers (Amber @10m, Red @20m).
- [x] Add `PRE-ORDER, URGENT` pinned tickets, item strike-through toggles, and `ADD-ON` badges.
- [x] Build 10-minute `Recently Done` recall drawer.
- [x] Implement Head Chef PIN-protected inventory reduction modal.

### Step 4: Web POS & Operational Enhancements
- [x] Implement Cashier shift handover summary console & persistent audit submission.
- [x] Build Manage Tables modal with stepper $(-, +)$ controls, table delete, and bulk QR PDF flyer print sheet.
- [x] Build Pre-Booking Calendar with 30-min time axis (`/manager/calendar`).
- [x] Build 3-view Inventory Console with 15s low-stock alert, suggested reorder calculation, and WhatsApp list dispatcher.
- [x] Update Invoicing engine with CGST/SGST, voluntary service charge, booking advance credit, refund & reprint endpoints.

### Step 5: Mobile Customer & Captain Upgrades
- [x] Implement 3-hour movie slot reservation with algorithmic table locking and celebration add-ons.
- [x] Build collaborative QR co-ordering handshake modal (Session Admin Accept/Deny).
- [x] Implement Call Captain modal & real-time dispatch (`POST /api/tables/calls`).
- [x] Build Captain real-time Calls queue ("On my way" $\to$ "Done") and Arrival Pre-order Release/Hold controls.
- [x] Implement real camera photo capture and upload via `/api/upload` for online payment settlement.
- [x] Implement 10-minute post-billing review with 4 star ratings.

### Step 6: Performance, AppContext Scoping & Quality
- [x] Refactor `AppContext.tsx` with role-aware fetching so unauthenticated/public sessions skip protected endpoints without 401 waterfalls.
- [x] Fix all ESLint errors across `app`, `lib`, `components`, `features`, `hooks`, `scripts` (`0 errors` verified).
- [x] Verify `npx tsc --noEmit` and `npm run build` pass cleanly with `0 errors`.

---

## 9. Verification & Acceptance Testing Protocol

### Security & Multi-Tenancy Tests
1. **Backdoor Check:** Send login request with `password: "Kuldeep@123"` for any non-default account $\to$ **Must fail with 401 Unauthorized**.
2. **Password Reset Check:** Send unauthenticated `POST /api/auth/reset-password` without OTP $\to$ **Must reject with 400/401**.
3. **Privilege Escalation Check:** Register new user with `{ role: 'superadmin' }` $\to$ **User must be created strictly as `customer`**.
4. **Tenant Isolation Check:** Manager of `r1` calls `/api/orders?restaurantId=r2` $\to$ **Must return 403 Forbidden**.
5. **Payment Bypass Check:** Send `/api/payments/verify` with `{ isMock: true }` $\to$ **Must reject invalid signature**.

### End-to-End User Journey Tests
1. **Journey 1: Customer Reservation:**
   - User books 2 guests for 6:30 PM slot $\to$ 6-person tables lock $\to$ adds Birthday Cake & Petal writing $\to$ pre-orders Masala soda $\to$ pays deposit $\to$ booking appears in Manager Calendar.
2. **Journey 2: Dining & Co-Ordering Handshake:**
   - Host scans Table T5 $\to$ becomes Session Admin $\to$ Friend scans Table T5 $\to$ Host receives modal prompt $\to$ Host accepts $\to$ Friend cart mirrors in real-time.
3. **Journey 3: Call Captain & Waitstaff Alert:**
   - Host taps "Call Captain" with reason "Bring the bill" $\to$ Table T5 shows Bill badge $\to$ Captain app chimes $\to$ Captain taps "On my way" $\to$ Host sees "Captain is on the way".
4. **Journey 4: Kitchen KOT Board Execution:**
   - Order arrives on Kitchen Board $\to$ timer starts $\to$ Amber at 10m $\to$ Chef marks Ready $\to$ ticket enters Recently Done for 10m.
5. **Journey 5: Settlement & 4-Rating Review:**
   - Captain opens Table T5 $\to$ takes camera photo of UPI slip $\to$ settles bill with advance deducted $\to$ Table returns to Green $\to$ Customer gets 10-minute prompt rating Food (5★), Presentation (5★), Ambiance (4★), Staff (5★).

---

*Master Plan approved for engineering implementation.*
