export const usersData = [
  {
    id: "u1",
    name: "Riya Kapoor",
    email: "riya@example.com",
    phone: "+91-9876543210",
    role: "customer",
    avatar: "RK",
    username: "riya.eats",
    preferences: { dietFilter: "veg", city: "Mumbai" },
    followedRestaurants: ["r1", "r2"],
    wishlist: ["r1"]
  },
  {
    id: "u_rahul",
    name: "Rahul Sharma",
    email: "rahul@example.com",
    phone: "+91-9811122233",
    role: "customer",
    avatar: "RS",
    username: "rahul.foodie",
    preferences: { dietFilter: "both", city: "Mumbai" },
    followedRestaurants: ["r1"],
    wishlist: []
  },
  {
    id: "u2",
    name: "Vikram Mehta",
    email: "vikram@spiceroute.com",
    phone: "+91-9988776655",
    role: "owner",
    username: "vikram.owner",
    restaurantId: "r1",
    monthlySalary: 120000,
    joinedDate: "2025-01-01",
    avatar: "VM"
  },
  {
    id: "u3",
    name: "Priya Nair",
    email: "priya@spiceroute.com",
    phone: "+91-9988776656",
    role: "manager",
    username: "priya.manager",
    restaurantId: "r1",
    monthlySalary: 65000,
    joinedDate: "2025-03-01",
    avatar: "PN"
  },
  {
    id: "u_cashier",
    name: "Karan Malhotra",
    email: "karan.cashier@spiceroute.com",
    phone: "+91-9988776657",
    role: "cashier",
    username: "karan.cashier",
    restaurantId: "r1",
    monthlySalary: 32000,
    joinedDate: "2025-06-01",
    avatar: "KM"
  },
  {
    id: "u4",
    name: "Aman Joshi",
    email: "aman@spiceroute.com",
    phone: "+91-9988776658",
    role: "captain",
    username: "aman.captain",
    restaurantId: "r1",
    counterId: "c1",
    assignedTables: ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"],
    monthlySalary: 28000,
    joinedDate: "2025-04-15",
    avatar: "AJ"
  },
  {
    id: "u5",
    name: "Rohit Verma",
    email: "rohit@spiceroute.com",
    phone: "+91-9988776659",
    role: "captain",
    username: "rohit.captain",
    restaurantId: "r1",
    counterId: "c2",
    assignedTables: ["t9", "t10", "t11", "t12", "t13", "t14"],
    monthlySalary: 28000,
    joinedDate: "2025-05-10",
    avatar: "RV"
  },
  {
    id: "u_chef",
    name: "Suresh Chef",
    email: "suresh@spiceroute.com",
    phone: "+91-9988776660",
    role: "head_chef",
    username: "suresh.chef",
    restaurantId: "r1",
    pinCode: "1234",
    inventoryPermission: true,
    monthlySalary: 55000,
    joinedDate: "2025-02-01",
    avatar: "SC"
  },
  {
    id: "u_super",
    name: "SaaS Platform Admin",
    email: "superadmin@plateful.app",
    role: "superadmin",
    username: "admin.saas",
    avatar: "SA"
  }
];

export const restaurantsData = [
  {
    id: "r1",
    name: "Spice Route",
    city: "Mumbai",
    address: "Bandra West, Mumbai",
    cuisine: "North Indian",
    rating: 4.8,
    reviewCount: 142,
    avatar: "SR",
    description: "Authentic North Indian cuisines featuring traditional tandoor items, slow-cooked dal makhani, and artisanal curries.",
    phone: "+91-9988776655",
    email: "contact@spiceroute.com",
    features: ["Veg", "Non-Veg", "Dine-in", "Pre-book", "AC Indoor", "Outdoor Patio"],
    coverImage: "/images/spice-route.jpg",
    subscriptionPlan: "Enterprise",
    subscriptionStatus: "Active"
  },
  {
    id: "r2",
    name: "Grill House",
    city: "Mumbai",
    address: "Andheri West, Mumbai",
    cuisine: "BBQ & Grills",
    rating: 4.3,
    reviewCount: 89,
    avatar: "GH",
    description: "Smoked grills, barbecued kebabs, and an interactive live grill table experience.",
    phone: "+91-9988776644",
    email: "contact@grillhouse.com",
    features: ["Non-Veg", "Dine-in", "Bar"],
    coverImage: "/images/grill-house.jpg",
    subscriptionPlan: "Premium",
    subscriptionStatus: "Active"
  },
  {
    id: "r3",
    name: "Cafe Mocha",
    city: "Mumbai",
    address: "Powai, Mumbai",
    cuisine: "Cafe & Desserts",
    rating: 4.5,
    reviewCount: 215,
    avatar: "CM",
    description: "Artisanal single-origin coffees, hand-crafted Belgian chocolates, and specialty desserts in a warm aesthetic setting.",
    phone: "+91-9988776633",
    email: "hello@cafemocha.com",
    features: ["Veg", "Dine-in", "Desserts"],
    coverImage: "/images/cafe-mocha.jpg",
    subscriptionPlan: "Basic",
    subscriptionStatus: "Active"
  }
];

export const menuItemsData = [
  {
    id: "m1",
    restaurantId: "r1",
    name: "Volcano paneer tikka",
    price: 320,
    category: "Starters",
    isVeg: true,
    isAvailable: true,
    description: "Smoky cottage cheese skewers marinated in hot Kashmiri red chillies and mustard oil, served with mint emulsion.",
    presentationNote: "Served bubbling hot on black volcanic slate, garnished with micro-greens and dry-ice vapor cascade.",
    image: "/images/paneer-tikka.jpg"
  },
  {
    id: "m2",
    restaurantId: "r1",
    name: "Galouti dream",
    price: 450,
    category: "Mains",
    isVeg: false,
    isAvailable: true,
    description: "Melt-in-mouth minced mutton patties spiced with 32 fragrant Lucknowi herbs, served with saffron mini-sheermal.",
    presentationNote: "Plated with pure edible silver leaf, pickled onion curls, and freshly bloomed edible rose petals.",
    image: "/images/galouti.jpg"
  },
  {
    id: "m3",
    restaurantId: "r1",
    name: "Truffle butter naan",
    price: 120,
    category: "Breads",
    isVeg: true,
    isAvailable: true,
    description: "Leavened flatbread baked in clay tandoor, brushed generously with black truffle butter and sea salt crystals.",
    presentationNote: "Cut into diamond triangles, delivered warm inside a rustic artisan linen warmer pouch.",
    image: "/images/truffle-naan.jpg"
  },
  {
    id: "m4",
    restaurantId: "r1",
    name: "Midnight cocoa cloud",
    price: 250,
    category: "Desserts",
    isVeg: true,
    isAvailable: true,
    description: "Rich 70% Single Origin dark chocolate mousse resting on a flourless cocoa sponge with raspberry coulis core.",
    presentationNote: "Enclosed in a crystal cloche filled with cold cherrywood smoke that billows when opened table-side.",
    image: "/images/cocoa-cloud.jpg"
  },
  {
    id: "m5",
    restaurantId: "r1",
    name: "Dahi ke sholey",
    price: 280,
    category: "Starters",
    isVeg: true,
    isAvailable: true,
    description: "Crispy bread parcels stuffed with velvety spiced hung curd, crushed roasted cumin, and sweet bell peppers.",
    presentationNote: "Sliced diagonally on a handmade ceramic trough with tamarind glaze and green mango salsa.",
    image: "/images/dahi-sholey.jpg"
  },
  {
    id: "m6",
    restaurantId: "r1",
    name: "Murg malai kebab",
    price: 380,
    category: "Starters",
    isVeg: false,
    isAvailable: true,
    description: "Tender chicken suprêmes steeped in green cardamom cream, royal cumin, and charcoal grilled on iron skewers.",
    presentationNote: "Served upright on brass mini-skewers, garnished with charred lime wheels and pomegranate pearls.",
    image: "/images/murgh-malai.jpg"
  },
  {
    id: "m7",
    restaurantId: "r1",
    name: "Dal Makhani Grand Cru",
    price: 340,
    category: "Mains",
    isVeg: true,
    isAvailable: true,
    description: "Black lentils slow-cooked for 36 hours over gentle charcoal embers, enriched with churned white butter and tomato puree.",
    presentationNote: "Served in a rustic copper handi with an aromatic dollop of cultured butter and fresh ginger juliennes.",
    image: "/images/dal-makhani.jpg"
  },
  {
    id: "m8",
    restaurantId: "r2",
    name: "Smoked lamb chops",
    price: 550,
    category: "Grills",
    isVeg: false,
    isAvailable: true,
    description: "Hickory-smoked Australian lamb chops glazed with smoky bourbon honey sauce.",
    presentationNote: "Served on a cast-iron sizzler plate over caramelized sweet onions.",
    image: "/images/lamb-chops.jpg"
  },
  {
    id: "m9",
    restaurantId: "r3",
    name: "Hot Fudge Affogato",
    price: 180,
    category: "Desserts",
    isVeg: true,
    isAvailable: true,
    description: "Double shot of fresh Arabica espresso poured over Madagascar vanilla bean gelato.",
    presentationNote: "Crystal glass with artisanal biscotti crumble.",
    image: "/images/affogato.jpg"
  }
];

export const tablesData = [
  {
    id: "t1",
    number: 1,
    capacity: 4,
    status: "available",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t1",
    section: "Indoor",
    isJoinable: true,
    hasBillBadge: false,
    activeSession: null
  },
  {
    id: "t2",
    number: 2,
    capacity: 2,
    status: "occupied",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t2",
    section: "Indoor",
    isJoinable: false,
    hasBillBadge: false,
    activeSession: {
      customerName: "Rahul Sharma",
      customerPhone: "+91-9811122233",
      startedBy: "u4",
      startedAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      items: [{ menuItemId: "m2", quantity: 1, name: "Galouti dream", price: 450 }],
      total: 450,
      preparationNote: "Make it spice level medium please"
    }
  },
  {
    id: "t3",
    number: 3,
    capacity: 6,
    status: "billing",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t3",
    section: "Indoor",
    isJoinable: true,
    hasBillBadge: true,
    activeSession: {
      customerName: "Preeti Sinha",
      customerPhone: "+91-9822233344",
      startedBy: "u4",
      startedAt: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
      items: [
        { menuItemId: "m1", quantity: 1, name: "Volcano paneer tikka", price: 320 },
        { menuItemId: "m3", quantity: 2, name: "Truffle butter naan", price: 120 }
      ],
      total: 560,
      preparationNote: ""
    }
  },
  {
    id: "t4",
    number: 4,
    capacity: 4,
    status: "occupied",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t4",
    section: "Indoor",
    isJoinable: true,
    hasBillBadge: true,
    activeSession: {
      customerName: "Karan Johar",
      customerPhone: "+91-9833344455",
      startedBy: "u4",
      startedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      items: [
        { menuItemId: "m1", quantity: 1, name: "Volcano paneer tikka", price: 320 },
        { menuItemId: "m3", quantity: 2, name: "Truffle butter naan", price: 120 },
        { menuItemId: "m4", quantity: 1, name: "Midnight cocoa cloud", price: 250 }
      ],
      total: 810,
      preparationNote: "No raw onions in the salad garnish"
    }
  },
  {
    id: "t5",
    number: 5,
    capacity: 4,
    status: "booked_soon",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t5",
    section: "Indoor",
    isJoinable: true,
    hasBillBadge: false,
    upcomingBooking: {
      bookingId: "b_today_t5",
      customerName: "Vikram Singhania",
      partySize: 4,
      timeSlot: "07:00 PM - 10:00 PM",
      startsInMinutes: 15,
      hasPreOrder: true
    },
    activeSession: null
  },
  {
    id: "t6",
    number: 6,
    capacity: 8,
    status: "available",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t6",
    section: "Indoor",
    isJoinable: true,
    hasBillBadge: false,
    activeSession: null
  },
  {
    id: "t7",
    number: 7,
    capacity: 4,
    status: "occupied",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t7",
    section: "Indoor",
    isJoinable: true,
    hasBillBadge: false,
    activeSession: {
      customerName: "Anil Kapoor",
      customerPhone: "+91-9844455566",
      startedBy: "u4",
      startedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      items: [{ menuItemId: "m5", quantity: 2, name: "Dahi ke sholey", price: 280 }],
      total: 560,
      preparationNote: ""
    }
  },
  {
    id: "t8",
    number: 8,
    capacity: 6,
    status: "booked_later",
    counterId: "c1",
    restaurantId: "r1",
    qrToken: "qr_t8",
    section: "Indoor",
    isJoinable: true,
    hasBillBadge: false,
    upcomingBooking: {
      bookingId: "b_t8_later",
      customerName: "Sanjay Gupta",
      partySize: 6,
      timeSlot: "08:30 PM - 11:30 PM",
      startsInMinutes: 110,
      hasPreOrder: false
    },
    activeSession: null
  },
  {
    id: "t9",
    number: 9,
    capacity: 4,
    status: "occupied",
    counterId: "c2",
    restaurantId: "r1",
    qrToken: "qr_t9",
    section: "Outdoor",
    isJoinable: true,
    hasBillBadge: false,
    activeSession: {
      customerName: "Ayesha Roy",
      customerPhone: "+91-9866677788",
      startedBy: "u5",
      startedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
      items: [{ menuItemId: "m6", quantity: 1, name: "Murg malai kebab", price: 380 }],
      total: 380,
      preparationNote: "Outdoor heaters please"
    }
  },
  {
    id: "t10",
    number: 10,
    capacity: 2,
    status: "available",
    counterId: "c2",
    restaurantId: "r1",
    qrToken: "qr_t10",
    section: "Outdoor",
    isJoinable: true,
    hasBillBadge: false,
    activeSession: null
  },
  {
    id: "t11",
    number: 11,
    capacity: 4,
    status: "available",
    counterId: "c2",
    restaurantId: "r1",
    qrToken: "qr_t11",
    section: "Outdoor",
    isJoinable: true,
    hasBillBadge: false,
    activeSession: null
  },
  {
    id: "t12",
    number: 12,
    capacity: 6,
    status: "available",
    counterId: "c2",
    restaurantId: "r1",
    qrToken: "qr_t12",
    section: "Outdoor",
    isJoinable: true,
    hasBillBadge: false,
    activeSession: null
  },
  {
    id: "t13",
    number: 13,
    capacity: 8,
    status: "available",
    counterId: "c2",
    restaurantId: "r1",
    qrToken: "qr_t13",
    section: "VIP",
    isJoinable: false,
    hasBillBadge: false,
    activeSession: null
  },
  {
    id: "t14",
    number: 14,
    capacity: 10,
    status: "occupied",
    counterId: "c2",
    restaurantId: "r1",
    qrToken: "qr_t14",
    section: "VIP",
    isJoinable: false,
    hasBillBadge: false,
    activeSession: {
      customerName: "Sameer Nair",
      customerPhone: "+91-9877700112",
      startedBy: "u5",
      startedAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
      items: [
        { menuItemId: "m2", quantity: 3, name: "Galouti dream", price: 450 },
        { menuItemId: "m7", quantity: 2, name: "Dal Makhani Grand Cru", price: 340 },
        { menuItemId: "m3", quantity: 5, name: "Truffle butter naan", price: 120 }
      ],
      total: 2630,
      preparationNote: "Celebration dinner. Serve appetizers together."
    }
  }
];

export const kitchenTicketsData = [
  {
    id: "kt_urgent_t5",
    serialNumber: 13,
    restaurantId: "r1",
    source: "preorder",
    tableNumber: 5,
    customerName: "Vikram Singhania",
    items: [
      { name: "Galouti dream", quantity: 2, notes: "Lucknowi spiced, extra soft" },
      { name: "Volcano paneer tikka", quantity: 1, notes: "Mild chili for kids" }
    ],
    preparationNote: "GUEST ARRIVING IN 15 MINS (TABLE 5 PRE-ORDER)",
    isUrgentPreorder: true,
    status: "pending",
    createdAt: new Date(Date.now() - 5 * 60 * 1000)
  },
  {
    id: "kt_14",
    serialNumber: 14,
    restaurantId: "r1",
    orderId: "o1",
    source: "dine_in",
    tableNumber: 4,
    customerName: "Karan Johar",
    items: [
      { name: "Volcano paneer tikka", quantity: 1, notes: "Dry ice on slate" },
      { name: "Truffle butter naan", quantity: 2, notes: "Crispy edges" },
      { name: "Midnight cocoa cloud", quantity: 1, isAddOn: true, notes: "ADD-ON ORDER" }
    ],
    preparationNote: "No raw onions on garnish",
    isUrgentPreorder: false,
    status: "preparing",
    createdAt: new Date(Date.now() - 12 * 60 * 1000) // Amber timer >10m
  },
  {
    id: "kt_15",
    serialNumber: 15,
    restaurantId: "r1",
    orderId: "o1041",
    source: "parcel",
    customerName: "Amit Trivedi",
    items: [
      { name: "Galouti dream", quantity: 1, notes: "Packed hot" },
      { name: "Truffle butter naan", quantity: 2, notes: "Foil wrapped" }
    ],
    preparationNote: "Parcel counter pickup",
    isUrgentPreorder: false,
    status: "preparing",
    createdAt: new Date(Date.now() - 22 * 60 * 1000) // Red timer >20m
  },
  {
    id: "kt_16",
    serialNumber: 16,
    restaurantId: "r1",
    orderId: "o1042",
    source: "online",
    customerName: "Suresh Gupta",
    items: [
      { name: "Volcano paneer tikka", quantity: 2, notes: "Extra mint chutney" }
    ],
    preparationNote: "Zomato delivery partner waiting",
    isUrgentPreorder: false,
    status: "pending",
    createdAt: new Date(Date.now() - 3 * 60 * 1000)
  },
  {
    id: "kt_done_1",
    serialNumber: 12,
    restaurantId: "r1",
    source: "dine_in",
    tableNumber: 2,
    customerName: "Rahul Sharma",
    items: [
      { name: "Galouti dream", quantity: 1, notes: "Medium spice" }
    ],
    status: "ready",
    createdAt: new Date(Date.now() - 28 * 60 * 1000),
    readyAt: new Date(Date.now() - 4 * 60 * 1000) // Within 10 min recall window
  }
];

export const tableCallsData = [
  {
    id: "call_1",
    restaurantId: "r1",
    tableId: "t4",
    tableNumber: 4,
    reason: "bill",
    customNote: "Ready to pay via UPI QR code",
    status: "new",
    calledAt: new Date(Date.now() - 2 * 60 * 1000)
  },
  {
    id: "call_2",
    restaurantId: "r1",
    tableId: "t2",
    tableNumber: 2,
    reason: "water",
    customNote: "Warm water please",
    status: "on_my_way",
    respondedBy: "Aman Joshi",
    calledAt: new Date(Date.now() - 6 * 60 * 1000),
    respondedAt: new Date(Date.now() - 4 * 60 * 1000)
  }
];

export const inventoryPartnersData = [
  {
    id: "partner_1",
    restaurantId: "r1",
    name: "Sharma Dairy Products",
    category: "Dairy & Milk",
    mobile: "+91-9820112345",
    email: "orders@sharmadairy.in",
    shopAddress: "Gala 4, Pali Market, Bandra West, Mumbai",
    notes: "Daily delivery at 6:00 AM. Invoices paid bi-weekly via NEFT."
  },
  {
    id: "partner_2",
    restaurantId: "r1",
    name: "Fresh Mart Farm Produce",
    category: "Vegetables & Herbs",
    mobile: "+91-9820223456",
    email: "freshmart.mumbai@gmail.com",
    shopAddress: "Wholesale Veg Yard, APMC Market, Vashi",
    notes: "Grade A organic herbs and micro-greens. Pre-order 12 hours prior."
  },
  {
    id: "partner_3",
    restaurantId: "r1",
    name: "Annapurna Grocery Traders",
    category: "Dry Staples & Spices",
    mobile: "+91-9820334567",
    email: "sales@annapurnatraders.co.in",
    shopAddress: "Bazaar Lane, Dadar Wholesale Market, Mumbai",
    notes: "Basmati rice, Kashmiri chili, saffron, pure ghee. Net-30 credit terms."
  }
];

export const inventoryItemsData = [
  {
    id: "inv_1",
    restaurantId: "r1",
    name: "Full Cream Cow Milk",
    category: "Dairy",
    currentStock: 9,
    unit: "ltr",
    minThreshold: 15,
    orderUpToLevel: 45,
    lastClosingStock: 12,
    lastUpdatedDate: new Date().toISOString().split("T")[0],
    partnerId: "partner_1",
    partnerName: "Sharma Dairy Products",
    costPerUnit: 66
  },
  {
    id: "inv_2",
    restaurantId: "r1",
    name: "Fresh Malai Paneer",
    category: "Dairy",
    currentStock: 6,
    unit: "kg",
    minThreshold: 10,
    orderUpToLevel: 30,
    lastClosingStock: 8,
    lastUpdatedDate: new Date().toISOString().split("T")[0],
    partnerId: "partner_1",
    partnerName: "Sharma Dairy Products",
    costPerUnit: 340
  },
  {
    id: "inv_3",
    restaurantId: "r1",
    name: "Truffle Cultured Butter",
    category: "Dairy",
    currentStock: 3.5,
    unit: "kg",
    minThreshold: 5,
    orderUpToLevel: 15,
    lastClosingStock: 4,
    lastUpdatedDate: new Date().toISOString().split("T")[0],
    partnerId: "partner_1",
    partnerName: "Sharma Dairy Products",
    costPerUnit: 850
  },
  {
    id: "inv_4",
    restaurantId: "r1",
    name: "Royal Basmati Rice XXL",
    category: "Staples",
    currentStock: 48,
    unit: "kg",
    minThreshold: 20,
    orderUpToLevel: 80,
    lastClosingStock: 52,
    lastUpdatedDate: new Date().toISOString().split("T")[0],
    partnerId: "partner_3",
    partnerName: "Annapurna Grocery Traders",
    costPerUnit: 95
  },
  {
    id: "inv_5",
    restaurantId: "r1",
    name: "Ripe Hybrid Tomatoes",
    category: "Produce",
    currentStock: 28,
    unit: "kg",
    minThreshold: 15,
    orderUpToLevel: 50,
    lastClosingStock: 32,
    lastUpdatedDate: new Date().toISOString().split("T")[0],
    partnerId: "partner_2",
    partnerName: "Fresh Mart Farm Produce",
    costPerUnit: 35
  },
  {
    id: "inv_6",
    restaurantId: "r1",
    name: "Fine Maida Flour",
    category: "Staples",
    currentStock: 7,
    unit: "kg",
    minThreshold: 12,
    orderUpToLevel: 40,
    lastClosingStock: 9,
    lastUpdatedDate: new Date().toISOString().split("T")[0],
    partnerId: "partner_3",
    partnerName: "Annapurna Grocery Traders",
    costPerUnit: 42
  }
];

export const ordersData = [
  {
    id: "o1042",
    restaurantId: "r1",
    type: "online",
    items: [{ menuItemId: "m1", quantity: 2, name: "Volcano paneer tikka", price: 320 }],
    total: 640,
    status: "pending",
    createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    customerName: "Suresh Gupta",
    customerPhone: "+91-9922334455",
    deliveryAddress: "Flat 302, Sea Breeze Apartments, Bandra West"
  },
  {
    id: "o1041",
    restaurantId: "r1",
    type: "online",
    items: [
      { menuItemId: "m2", quantity: 1, name: "Galouti dream", price: 450 },
      { menuItemId: "m3", quantity: 2, name: "Truffle butter naan", price: 120 }
    ],
    total: 690,
    status: "preparing",
    createdAt: new Date(Date.now() - 22 * 60 * 1000).toISOString(),
    customerName: "Amit Trivedi",
    customerPhone: "+91-9933445566",
    deliveryAddress: "Bungalow 12, Pali Hill, Bandra West"
  },
  {
    id: "o1040",
    restaurantId: "r1",
    type: "online",
    items: [{ menuItemId: "m4", quantity: 3, name: "Midnight cocoa cloud", price: 250 }],
    total: 750,
    status: "ready",
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    customerName: "Neha Kakkar",
    customerPhone: "+91-9944556677",
    deliveryAddress: "Silver Sands, Carter Road, Bandra"
  },
  {
    id: "o1",
    restaurantId: "r1",
    type: "dine-in",
    tableId: "t4",
    items: [
      { menuItemId: "m1", quantity: 1, name: "Volcano paneer tikka", price: 320 },
      { menuItemId: "m3", quantity: 2, name: "Truffle butter naan", price: 120 },
      { menuItemId: "m4", quantity: 1, name: "Midnight cocoa cloud", price: 250 }
    ],
    total: 810,
    status: "preparing",
    createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    customerName: "Karan Johar",
    customerPhone: "+91-9833344455"
  }
];

export const billsData = [
  {
    id: "B-2291",
    invoiceNumber: "INV-2026-0001",
    billingType: "dine_in",
    tableNumber: 6,
    restaurantId: "r1",
    customerName: "Siddharth Malhotra",
    customerPhone: "+91-9877788899",
    paymentMode: "UPI",
    subtotal: 1420,
    cgst: 35.5,
    sgst: 35.5,
    serviceCharge: 71,
    advanceDeducted: 0,
    roundOff: 0,
    total: 1420,
    tax: 71,
    discount: 0,
    grandTotal: 1562,
    refundStatus: "none",
    startedBy: "u3",
    settledBy: "u_cashier",
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    items: [
      { name: "Galouti dream", quantity: 2, price: 450 },
      { name: "Truffle butter naan", quantity: 2, price: 120 },
      { name: "Midnight cocoa cloud", quantity: 1, price: 250 }
    ]
  },
  {
    id: "B-2290",
    invoiceNumber: "INV-2026-0002",
    billingType: "dine_in",
    tableNumber: 2,
    restaurantId: "r1",
    customerName: "Varun Dhawan",
    customerPhone: "+91-9888899900",
    paymentMode: "Cash",
    subtotal: 860,
    cgst: 21.5,
    sgst: 21.5,
    serviceCharge: 43,
    advanceDeducted: 0,
    roundOff: 0,
    total: 860,
    tax: 43,
    discount: 0,
    grandTotal: 946,
    refundStatus: "none",
    startedBy: "u4",
    settledBy: "u4",
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    items: [
      { name: "Volcano paneer tikka", quantity: 2, price: 320 },
      { name: "Truffle butter naan", quantity: 2, price: 110 }
    ]
  },
  {
    id: "B-2289",
    invoiceNumber: "INV-2026-0003",
    billingType: "dine_in",
    tableNumber: 9,
    restaurantId: "r1",
    customerName: "Alia Bhatt",
    customerPhone: "+91-9899900011",
    paymentMode: "Card",
    subtotal: 2180,
    cgst: 54.5,
    sgst: 54.5,
    serviceCharge: 109,
    advanceDeducted: 500,
    roundOff: 0,
    total: 2180,
    tax: 109,
    discount: 100,
    grandTotal: 1898,
    refundStatus: "none",
    startedBy: "u5",
    settledBy: "u_cashier",
    createdAt: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
    items: [
      { name: "Galouti dream", quantity: 3, price: 450 },
      { name: "Murg malai kebab", quantity: 1, price: 380 },
      { name: "Midnight cocoa cloud", quantity: 2, price: 250 }
    ]
  }
];

export const expensesData = [
  {
    id: "e1",
    restaurantId: "r1",
    itemName: "Basmati rice XXL",
    quantity: "50 kg",
    cost: 4750,
    category: "Raw Material",
    date: new Date().toISOString().split("T")[0],
    notes: "Annapurna Grocery bill #981"
  },
  {
    id: "e2",
    restaurantId: "r1",
    itemName: "Fresh Malai Paneer & Cream",
    quantity: "25 kg",
    cost: 8500,
    category: "Dairy",
    date: new Date().toISOString().split("T")[0],
    notes: "Sharma Dairy delivery"
  },
  {
    id: "e3",
    restaurantId: "r1",
    itemName: "Commercial LPG cylinder refill",
    quantity: "2 units",
    cost: 2200,
    category: "Utilities",
    date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    notes: "Kitchen main line tanks"
  },
  {
    id: "e4",
    restaurantId: "r1",
    itemName: "Prime Tender Mutton",
    quantity: "15 kg",
    cost: 9300,
    category: "Raw Material",
    date: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString().split("T")[0],
    notes: "Fresh delivery for Galouti prep"
  }
];

export const forecastData = [
  {
    id: "f1",
    restaurantId: "r1",
    itemName: "Full Cream Cow Milk",
    quantityNeeded: "36 ltr",
    estimatedCost: 2376,
    isPurchased: false
  },
  {
    id: "f2",
    restaurantId: "r1",
    itemName: "Fresh Malai Paneer",
    quantityNeeded: "24 kg",
    estimatedCost: 8160,
    isPurchased: false
  },
  {
    id: "f3",
    restaurantId: "r1",
    itemName: "Ripe Hybrid Tomatoes",
    quantityNeeded: "25 kg",
    estimatedCost: 875,
    isPurchased: false
  }
];

export const bookingsData = [
  {
    id: "b_today_t5",
    userId: "u1",
    userName: "Vikram Singhania",
    restaurantId: "r1",
    restaurantName: "Spice Route",
    date: new Date().toISOString().split("T")[0],
    timeSlot: "07:00 PM - 10:00 PM",
    partySize: 4,
    specialRequest: "Corner booth, anniversary setup please",
    status: "confirmed",
    advancePaid: 500,
    tableNumber: 5,
    slotId: "slot_evening_1",
    durationHours: 3,
    addOns: [{ name: "Chef Special Amuse-Bouche & Flowers", price: 300 }],
    preOrderItems: [
      { menuItemId: "m2", name: "Galouti dream", quantity: 2, price: 450 },
      { menuItemId: "m1", name: "Volcano paneer tikka", quantity: 1, price: 320 }
    ],
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "b1",
    userId: "u1",
    userName: "Riya Kapoor",
    restaurantId: "r1",
    restaurantName: "Spice Route",
    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    timeSlot: "07:00 PM - 10:00 PM",
    partySize: 2,
    specialRequest: "Window table with garden view if available",
    status: "confirmed",
    advancePaid: 300,
    tableNumber: 2,
    slotId: "slot_evening_1",
    durationHours: 3,
    addOns: [],
    preOrderItems: [],
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "b2",
    userId: "u_rahul",
    userName: "Rahul Sharma",
    restaurantId: "r1",
    restaurantName: "Spice Route",
    date: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split("T")[0],
    timeSlot: "01:00 PM - 04:00 PM",
    partySize: 4,
    specialRequest: "High chair for child",
    status: "pending",
    advancePaid: 500,
    slotId: "slot_lunch_1",
    durationHours: 3,
    addOns: [],
    preOrderItems: [],
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
  }
];

export const reviewsData = [
  {
    id: "rv1",
    visitId: "v1",
    restaurantId: "r1",
    userId: "u1",
    userName: "Riya Kapoor",
    foodRating: 5,
    presentationRating: 5,
    ambianceRating: 5,
    staffRating: 5,
    text: "The Truffle butter naan was ethereal, piping hot from the tandoor! The Volcano paneer tikka dry-ice cascade was pure theater. Captain Aman gave world-class service.",
    photoUrl: "/images/review-naan.jpg",
    createdAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
    ownerResponse: "Thank you so much Riya! Thrilled you loved the culinary experience and Aman's hospitality. See you again soon! - Vikram"
  },
  {
    id: "rv2",
    visitId: "v2",
    restaurantId: "r1",
    userId: "u_rahul",
    userName: "Rahul Sharma",
    foodRating: 5,
    presentationRating: 5,
    ambianceRating: 4,
    staffRating: 4,
    text: "Galouti dream truly lives up to its name, just melted on the tongue. Silver foil presentation was spectacular.",
    photoUrl: "/images/galouti.jpg",
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  }
];

export const storiesData = [
  {
    id: "s1",
    restaurantId: "r1",
    mediaUrl: "/images/story-tikka.jpg",
    caption: "Fresh off the tandoor: sizzling Volcano paneer tikka!",
    isPermanent: false,
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "s2",
    restaurantId: "r1",
    mediaUrl: "/images/story-naan.jpg",
    caption: "Truffle butter naan brushed with artisanal compound butter.",
    isPermanent: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    expiresAt: null
  },
  {
    id: "s3",
    restaurantId: "r2",
    mediaUrl: "/images/story-ribs.jpg",
    caption: "Smoked lamb ribs ready for the weekend rush!",
    isPermanent: false,
    createdAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString()
  }
];

export const postsData = [
  {
    id: "p1",
    authorType: "restaurant",
    authorId: "r1",
    authorName: "Spice Route",
    authorAvatar: "SR",
    city: "Mumbai",
    photoUrl: "/images/truffle-naan.jpg",
    caption: "Freshly pulled from 400°C clay embers: our signature Truffle Butter Naan dusted with sea salt crystals. #spiceroute #foodie #mumbai",
    isVeg: true,
    rating: 4.8,
    likesCount: 168,
    commentsCount: 14,
    createdAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "p2",
    authorType: "customer",
    authorId: "u1",
    authorName: "Riya Kapoor",
    authorAvatar: "RK",
    restaurantId: "r1",
    restaurantName: "Spice Route, Bandra",
    city: "Mumbai",
    photoUrl: "/images/paneer-tikka.jpg",
    caption: "Look at this presentation! The Volcano Paneer Tikka arrived on volcanic slate enveloped in cold aromatic vapor. 10/10 dining experience @Spice Route",
    isVeg: true,
    rating: 5,
    likesCount: 112,
    commentsCount: 9,
    createdAt: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString()
  }
];

export const messagesData = [
  {
    id: "msg1",
    restaurantId: "r1",
    userId: "u1",
    sender: "customer",
    text: "Hi! Do you have gluten-free or Jain-friendly preparation for paneer tikka?",
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "msg2",
    restaurantId: "r1",
    userId: "u1",
    sender: "restaurant",
    text: "Hello Riya! Absolutely, we have dedicated Jain spice marinades and can prepare your tandoori items without root vegetables. Please mention it to your captain!",
    createdAt: new Date(Date.now() - 2.8 * 60 * 60 * 1000).toISOString()
  }
];

export const countersData = [
  {
    id: "c1",
    name: "Main Hall Counter 1",
    restaurantId: "r1",
    tableRange: "Tables 1 - 8 (Indoor Dining)",
    captainId: "u4",
    captainName: "Aman Joshi"
  },
  {
    id: "c2",
    name: "Patio & VIP Counter 2",
    restaurantId: "r1",
    tableRange: "Tables 9 - 14 (Outdoor & VIP Suites)",
    captainId: "u5",
    captainName: "Rohit Verma"
  }
];

export const visitsData = [
  {
    id: "v1",
    userId: "u1",
    restaurantId: "r1",
    tableId: "t6",
    paymentConfirmedAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
    reviewWindowOpensAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
    reviewWindowClosesAt: new Date(Date.now() - 19.8 * 60 * 60 * 1000).toISOString(),
    isReviewed: true,
    billId: "B-2291"
  },
  {
    id: "v2",
    userId: "u_rahul",
    restaurantId: "r1",
    tableId: "t2",
    paymentConfirmedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    reviewWindowOpensAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    reviewWindowClosesAt: new Date(Date.now() - 23.8 * 60 * 60 * 1000).toISOString(),
    isReviewed: true,
    billId: "B-2290"
  },
  {
    id: "v_active",
    userId: "u1",
    restaurantId: "r1",
    tableId: "t4",
    paymentConfirmedAt: new Date().toISOString(),
    reviewWindowOpensAt: new Date().toISOString(),
    reviewWindowClosesAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // Active 10m review window!
    isReviewed: false,
    billId: "B-2292"
  }
];

export const notificationsData = [
  {
    id: "n1",
    userId: "u1",
    type: "booking_confirmed",
    title: "Reservation Confirmed!",
    message: "Spice Route has confirmed your 4-guest reservation for 07:00 PM with your pre-ordered appetizers.",
    isRead: false,
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    link: "/customer/bookings"
  }
];
