import type { Restaurant, PriceRow, MenuItem, Review } from "@/types";

/**
 * DEMO DATA ONLY.
 * These restaurants, prices, menu items and reviews are illustrative
 * placeholders for building and testing the Khao Hatke UI. None of this
 * reflects real Swiggy/Zomato/restaurant pricing or real reviews. Replace
 * with live data once legitimate partner integrations exist (see PHASE 6
 * of the product spec).
 */
export const restaurants: Restaurant[] = [
  {
    id: "r1",
    slug: "brew-and-bloom-chandigarh",
    name: "Brew & Bloom",
    description:
      "A plant-filled cafe in Sector 9 known for slow-bar coffee, all-day breakfast, and reliable Wi-Fi for long work sessions.",
    image:
      "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1521017432531-fbd92d768814?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1445116572660-236099ec97a0?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Chandigarh",
    address: "SCO 42, Sector 9-D, Chandigarh",
    category: "Cafe",
    cuisines: ["Cafe", "Breakfast"],
    tags: ["Study", "Work"],
    features: ["Wifi", "Study Friendly", "Cozy", "Dine-in"],
    rating: 4.5,
    reviewCount: 612,
    priceForTwo: 700,
    distanceKm: 1.2,
    openNow: true,
    openingHours: "8:00 AM – 11:00 PM",
    isVeg: false,
    bestPrice: 180,
    listedPrice: 210,
    offer: "Save ₹30 on cappuccino, direct order",
  },
  {
    id: "r2",
    slug: "pinch-of-spice-mohali",
    name: "Pinch of Spice",
    description:
      "North Indian comfort food with generous portions — a Mohali favourite for family dinners and celebrations.",
    image:
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1517244683847-7456b63c5969?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1600891964092-4316c288032e?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Mohali",
    address: "Phase 7 Market, Mohali",
    category: "Restaurant",
    cuisines: ["Indian"],
    tags: ["Celebrations", "Friends"],
    features: ["Dine-in", "Delivery"],
    rating: 4.3,
    reviewCount: 894,
    priceForTwo: 900,
    distanceKm: 3.4,
    openNow: true,
    openingHours: "12:00 PM – 11:30 PM",
    isVeg: false,
    bestPrice: 799,
    listedPrice: 999,
    offer: "20% off on thalis",
  },
  {
    id: "r3",
    slug: "slice-theory-panchkula",
    name: "Slice Theory",
    description: "Wood-fired pizza with a thin, blistered crust — quick service and a solid late-night menu.",
    image:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1548369937-47519962c11a?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1594007654729-407eedc4be65?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Panchkula",
    address: "Sector 11 Market, Panchkula",
    category: "Fast Food",
    cuisines: ["Pizza", "Italian"],
    tags: ["Friends", "Late Night"],
    features: ["Delivery", "Dine-in"],
    rating: 4.2,
    reviewCount: 431,
    priceForTwo: 500,
    distanceKm: 2.1,
    openNow: true,
    openingHours: "11:00 AM – 1:00 AM",
    isVeg: false,
    bestPrice: 249,
    listedPrice: 349,
    offer: "Buy 1 Get 1 on weekdays",
  },
  {
    id: "r4",
    slug: "the-quiet-cup-delhi",
    name: "The Quiet Cup",
    description: "A study-first cafe with individual desks, plug points at every seat, and no music after 6 PM.",
    image:
      "https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1495465798138-718f86d1a4bc?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Delhi",
    address: "Hauz Khas Village, Delhi",
    category: "Cafe",
    cuisines: ["Cafe", "Desserts"],
    tags: ["Study", "Work"],
    features: ["Wifi", "Study Friendly", "Cozy"],
    rating: 4.7,
    reviewCount: 1023,
    priceForTwo: 550,
    distanceKm: 5.8,
    openNow: true,
    openingHours: "7:00 AM – 10:00 PM",
    isVeg: true,
    bestPrice: 160,
    listedPrice: 180,
    offer: "Loyalty card: 6th coffee free",
  },
  {
    id: "r5",
    slug: "ember-rooftop-chandigarh",
    name: "Ember Rooftop",
    description: "Candle-lit rooftop dining with continental mains — the go-to spot for anniversaries in the Tricity.",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Chandigarh",
    address: "Sector 26, Chandigarh",
    category: "Restaurant",
    cuisines: ["Continental", "Italian"],
    tags: ["Date", "Celebrations"],
    features: ["Outdoor Seating", "Dine-in", "Cozy"],
    rating: 4.6,
    reviewCount: 758,
    priceForTwo: 1600,
    distanceKm: 4.0,
    openNow: false,
    openingHours: "6:00 PM – 12:00 AM",
    isVeg: false,
    bestPrice: 1499,
    listedPrice: 1799,
    offer: "Free dessert with mains for two",
  },
  {
    id: "r6",
    slug: "green-bowl-mohali",
    name: "Green Bowl Co.",
    description: "Fresh salads, grain bowls, and cold-pressed juices for the health-conscious crowd.",
    image:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Mohali",
    address: "Phase 5, Mohali",
    category: "Cafe",
    cuisines: ["Healthy"],
    tags: ["Work", "Study"],
    features: ["Wifi", "Outdoor Seating", "Delivery"],
    rating: 4.4,
    reviewCount: 356,
    priceForTwo: 450,
    distanceKm: 2.9,
    openNow: true,
    openingHours: "9:00 AM – 9:00 PM",
    isVeg: true,
    bestPrice: 220,
    listedPrice: 260,
    offer: "Free add-on with any bowl",
  },
  {
    id: "r7",
    slug: "the-pizza-cafe-chandigarh",
    name: "The Pizza Cafe",
    description: "Casual pizza cafe with thin crusts, garlic knots, and a weekday student deal.",
    image:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1571997478779-2adcbbe9ab2f?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Chandigarh",
    address: "Sector 15 Market, Chandigarh",
    category: "Cafe",
    cuisines: ["Pizza", "Cafe"],
    tags: ["Friends", "Study"],
    features: ["Wifi", "Dine-in", "Delivery"],
    rating: 4.1,
    reviewCount: 288,
    priceForTwo: 380,
    distanceKm: 0.8,
    openNow: true,
    openingHours: "11:00 AM – 11:00 PM",
    isVeg: true,
    bestPrice: 229,
    listedPrice: 299,
    offer: "20% off on personal pizzas",
  },
  {
    id: "r8",
    slug: "oven-story-mohali",
    name: "Oven Story",
    description: "Wood-fired pizzas and loaded sides — reliable delivery and late-night slices.",
    image:
      "https://images.unsplash.com/photo-1541745537411-b8046dc6d66c?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1541745537411-b8046dc6d66c?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Mohali",
    address: "Sector 70, Mohali",
    category: "Fast Food",
    cuisines: ["Pizza", "Italian"],
    tags: ["Friends", "Late Night"],
    features: ["Delivery", "Dine-in"],
    rating: 4.6,
    reviewCount: 540,
    priceForTwo: 280,
    distanceKm: 4.2,
    openNow: true,
    openingHours: "12:00 PM – 1:00 AM",
    isVeg: false,
    bestPrice: 199,
    listedPrice: 349,
    offer: "Buy 1 Get 1 on medium pizzas",
  },
  {
    id: "r9",
    slug: "wok-lane-chandigarh",
    name: "Wok Lane",
    description: "Hakka noodles, dumplings, and chilli gravy — a neighbourhood Chinese favourite.",
    image:
      "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?q=80&w=1200&auto=format&fit=crop",
    ],
    city: "Chandigarh",
    address: "Sector 22, Chandigarh",
    category: "Restaurant",
    cuisines: ["Chinese"],
    tags: ["Friends", "Late Night"],
    features: ["Delivery", "Dine-in"],
    rating: 4.3,
    reviewCount: 412,
    priceForTwo: 420,
    distanceKm: 1.6,
    openNow: true,
    openingHours: "12:00 PM – 11:00 PM",
    isVeg: false,
    bestPrice: 249,
    listedPrice: 320,
    offer: "15% off on combos",
  },
];

/**
 * DEMO menu items, grouped by restaurant. A handful of items per place is
 * enough to exercise the menu + popular-dishes UI; expand freely later.
 */
export const menuItems: MenuItem[] = [
  // Brew & Bloom (r1)
  { id: "m101", restaurantId: "r1", name: "Cappuccino", description: "Double shot espresso with steamed milk foam.", category: "Beverages", price: 180, image: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m102", restaurantId: "r1", name: "Avocado Toast", description: "Sourdough, smashed avocado, chilli flakes, poached egg.", category: "Starters", price: 320, image: "https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m103", restaurantId: "r1", name: "Belgian Waffle", description: "Served with maple syrup and seasonal fruit.", category: "Desserts", price: 260, image: "https://images.unsplash.com/photo-1562376552-0d160a2f238d?q=80&w=600&auto=format&fit=crop" },
  { id: "m104", restaurantId: "r1", name: "Cold Brew", description: "18-hour steeped, served over ice.", category: "Beverages", price: 210, image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=600&auto=format&fit=crop" },

  // Pinch of Spice (r2)
  { id: "m201", restaurantId: "r2", name: "Butter Chicken", description: "Tandoori chicken simmered in a rich tomato-butter gravy.", category: "Main Course", price: 420, image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m202", restaurantId: "r2", name: "Dal Makhani", description: "Slow-cooked black lentils finished with cream.", category: "Main Course", price: 320, image: "https://images.unsplash.com/photo-1626777553635-be0fb5c93b25?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m203", restaurantId: "r2", name: "Seekh Kebab", description: "Minced lamb skewers grilled over charcoal.", category: "Starters", price: 380, image: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?q=80&w=600&auto=format&fit=crop" },
  { id: "m204", restaurantId: "r2", name: "Gulab Jamun", description: "Warm milk dumplings in cardamom syrup.", category: "Desserts", price: 150, image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?q=80&w=600&auto=format&fit=crop" },

  // Slice Theory (r3)
  { id: "m301", restaurantId: "r3", name: "Margherita", description: "San Marzano tomato, fresh mozzarella, basil.", category: "Pizza", price: 349, image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m302", restaurantId: "r3", name: "Pepperoni", description: "Double pepperoni, mozzarella, chilli oil drizzle.", category: "Pizza", price: 399, image: "https://images.unsplash.com/photo-1628840042765-356cda07504e?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m303", restaurantId: "r3", name: "Garlic Bread", description: "Wood-fired with garlic butter and oregano.", category: "Starters", price: 180, image: "https://images.unsplash.com/photo-1619535215871-b6e4b1e5b6f9?q=80&w=600&auto=format&fit=crop" },
  { id: "m304", restaurantId: "r3", name: "Classic Cheeseburger", description: "Smashed patty, cheddar, house sauce.", category: "Burgers", price: 249, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=600&auto=format&fit=crop" },

  // The Quiet Cup (r4)
  { id: "m401", restaurantId: "r4", name: "Flat White", description: "Ristretto shots with velvety micro-foam.", category: "Beverages", price: 160, image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m402", restaurantId: "r4", name: "Banana Bread", description: "Baked in-house, served warm.", category: "Desserts", price: 140, image: "https://images.unsplash.com/photo-1605286658233-4dd0ac9e2df9?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m403", restaurantId: "r4", name: "Veg Club Sandwich", description: "Triple-layer with grilled vegetables and mint mayo.", category: "Starters", price: 260, image: "https://images.unsplash.com/photo-1567234669003-dce7a7a88821?q=80&w=600&auto=format&fit=crop" },

  // Ember Rooftop (r5)
  { id: "m501", restaurantId: "r5", name: "Truffle Risotto", description: "Arborio rice, wild mushrooms, truffle oil.", category: "Main Course", price: 650, image: "https://images.unsplash.com/photo-1476124369491-e7addf5db371?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m502", restaurantId: "r5", name: "Grilled Basa", description: "Lemon-butter sauce with roasted vegetables.", category: "Main Course", price: 720, image: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop" },
  { id: "m503", restaurantId: "r5", name: "Molten Chocolate Cake", description: "Warm centre, vanilla bean ice cream.", category: "Desserts", price: 320, image: "https://images.unsplash.com/photo-1624353365286-3f8d62daad51?q=80&w=600&auto=format&fit=crop", popular: true },

  // Green Bowl Co. (r6)
  { id: "m601", restaurantId: "r6", name: "Quinoa Power Bowl", description: "Quinoa, roasted chickpeas, avocado, tahini dressing.", category: "Main Course", price: 320, image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m602", restaurantId: "r6", name: "Cold-Pressed Green Juice", description: "Spinach, cucumber, apple, ginger.", category: "Beverages", price: 180, image: "https://images.unsplash.com/photo-1610970881699-44a5587cabec?q=80&w=600&auto=format&fit=crop", popular: true },

  // The Pizza Cafe (r7)
  { id: "m701", restaurantId: "r7", name: "Farmhouse Pizza", description: "Peppers, onion, corn, mozzarella.", category: "Pizza", price: 299, image: "https://images.unsplash.com/photo-1571997478779-2adcbbe9ab2f?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m702", restaurantId: "r7", name: "Garlic Knots", description: "Butter, parsley, side of marinara.", category: "Starters", price: 149, image: "https://images.unsplash.com/photo-1619535860116-ea80b83a0c5e?q=80&w=600&auto=format&fit=crop" },

  // Oven Story (r8)
  { id: "m801", restaurantId: "r8", name: "BBQ Chicken Pizza", description: "Smoky barbecue base, chicken, onion.", category: "Pizza", price: 349, image: "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m802", restaurantId: "r8", name: "Cheese Burst Pizza", description: "Liquid cheese core with herb seasoning.", category: "Pizza", price: 399, image: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?q=80&w=600&auto=format&fit=crop", popular: true },

  // Wok Lane (r9)
  { id: "m901", restaurantId: "r9", name: "Hakka Noodles", description: "Wok-tossed veggies, soy, chilli.", category: "Main Course", price: 249, image: "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?q=80&w=600&auto=format&fit=crop", popular: true },
  { id: "m902", restaurantId: "r9", name: "Chilli Paneer", description: "Crispy paneer in Indo-Chinese gravy.", category: "Starters", price: 280, image: "https://images.unsplash.com/photo-1626132647523-66f0bf380132?q=80&w=600&auto=format&fit=crop", popular: true },
];

/**
 * DEMO reviews, a handful per restaurant.
 */
export const reviews: Review[] = [
  { id: "rv101", restaurantId: "r1", author: "Ananya S.", rating: 5, text: "My go-to for weekend work sessions — great coffee and nobody rushes you out.", date: "2026-06-02" },
  { id: "rv102", restaurantId: "r1", author: "Karan M.", rating: 4, text: "Lovely ambience, gets a little loud after 6 PM though.", date: "2026-05-18" },
  { id: "rv103", restaurantId: "r1", author: "Priya D.", rating: 5, text: "Avocado toast is worth every rupee. Wi-Fi never drops.", date: "2026-04-30" },

  { id: "rv201", restaurantId: "r2", author: "Rohit K.", rating: 4, text: "Butter chicken is consistently good. Service slows down on weekends.", date: "2026-06-10" },
  { id: "rv202", restaurantId: "r2", author: "Simran G.", rating: 5, text: "Went for a birthday dinner, they got the cake timing just right.", date: "2026-05-22" },

  { id: "rv301", restaurantId: "r3", author: "Aditya R.", rating: 4, text: "Best thin-crust pizza in Panchkula, hands down.", date: "2026-06-05" },
  { id: "rv302", restaurantId: "r3", author: "Neha P.", rating: 4, text: "Great for a late-night craving, delivery is quick too.", date: "2026-05-11" },

  { id: "rv401", restaurantId: "r4", author: "Ishaan V.", rating: 5, text: "Individual desks changed my WFH routine. Quiet and cozy.", date: "2026-06-08" },
  { id: "rv402", restaurantId: "r4", author: "Meera T.", rating: 5, text: "Banana bread + flat white is my standard order now.", date: "2026-05-29" },

  { id: "rv501", restaurantId: "r5", author: "Yash B.", rating: 5, text: "Proposed here — the rooftop view and service made it unforgettable.", date: "2026-04-14" },
  { id: "rv502", restaurantId: "r5", author: "Divya N.", rating: 4, text: "Excellent food, slightly steep pricing for a weekday.", date: "2026-03-27" },

  { id: "rv601", restaurantId: "r6", author: "Tanvi J.", rating: 4, text: "Fresh ingredients every time, the quinoa bowl is filling.", date: "2026-06-01" },
  { id: "rv602", restaurantId: "r6", author: "Arjun L.", rating: 5, text: "Best juice bar around, and they don't skimp on portions.", date: "2026-05-06" },

  { id: "rv701", restaurantId: "r7", author: "Sana K.", rating: 4, text: "Farmhouse pizza is consistently good for a study-break dinner.", date: "2026-06-12" },
  { id: "rv801", restaurantId: "r8", author: "Harsh P.", rating: 5, text: "Cheese burst pizza is the move. Delivery stayed hot.", date: "2026-06-09" },
  { id: "rv901", restaurantId: "r9", author: "Nisha V.", rating: 4, text: "Hakka noodles have the right amount of wok heat.", date: "2026-06-03" },
];

/**
 * DEMO price-comparison rows, keyed by restaurant id. Each represents the
 * restaurant's flagship/best-selling item across three demo "platforms" —
 * structured so PriceComparison never hardcodes a restaurant or platform.
 */
export const priceRowsByRestaurant: Record<string, PriceRow[]> = Object.fromEntries(
  restaurants.map((r) => {
    const direct = r.bestPrice;
    const platformA = Math.round(direct * 1.08) + 12;
    const platformB = Math.round(direct * 1.04) + 10;
    const rows: PriceRow[] = [
      { platform: "Platform A", itemPrice: Math.round(direct * 1.02), deliveryFee: 30, platformFee: 12, discount: -Math.round(direct * 0.12), finalPrice: platformA },
      { platform: "Platform B", itemPrice: Math.round(direct * 0.98), deliveryFee: 25, platformFee: 10, discount: -Math.round(direct * 0.08), finalPrice: platformB },
      { platform: "Direct", itemPrice: direct, deliveryFee: 0, platformFee: 0, discount: 0, finalPrice: direct },
    ];
    return [r.id, rows];
  })
);

/** Kept for backwards-compatible imports; prefer `priceRowsByRestaurant`. */
export const samplePriceRows: PriceRow[] = priceRowsByRestaurant["r1"];
