/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  MESS-SKIP · SINGLE SOURCE OF TRUTH
 *  Every editable name, price, slot, cutoff and menu lives in this file.
 *  Change a value here and it updates everywhere in the prototype.
 *  All data is SIMULATED for a concept prototype.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import type {
  DropPoint,
  Hostel,
  MealType,
  MessDay,
  Restaurant,
} from './types';

/* ── App & campus ─────────────────────────────────────────────────────────── */

export const APP = {
  name: 'Mess-Skip',
  tagline: 'For the days the mess menu says lauki',
  poweredBy: 'Swiggy for Campus',
  footer: 'Concept prototype - simulated data',
  rewardsBadge: 'Verified via Swiggy Student Rewards',
};

export const CAMPUS = {
  name: 'IIT Patna',
  address: 'Kanpa Road, Bihta, Bihar 801106',
  distanceFromPatnaKm: 35,
  emailDomain: 'iitp.ac.in',
  gymkhana: "Students' Gymkhana",
  fests: {
    tech: 'Celesta',
    cultural: 'Anwesha',
    sports: 'Infinito',
  },
};

/** Pre-filled demo student (onboarding lets you change it). */
export const DEMO_USER = {
  name: 'Anish',
  email: `anish_2301mc40@${CAMPUS.emailDomain}`,
  otp: '482913',
  defaultHostelId: 'aryabhatta',
};

/**
 * Simulated clock so the demo always lands before the dinner cutoff.
 * enabled=false → use the real device clock.
 */
export const DEMO_CLOCK = {
  enabled: true,
  dayIndex: 2, // 0 = Sunday … 2 = Tuesday (lauki night)
  startTime: '17:21', // 24h HH:MM
};

/* ── Hostels & drop points ────────────────────────────────────────────────── */

export const HOSTELS: Hostel[] = [
  { id: 'aryabhatta', name: 'Aryabhatta Hostel', short: 'Aryabhatta', residents: 620, skipBias: 0, gender: 'boys' },
  { id: 'cvraman', name: 'Dr. C.V. Raman Hostel', short: 'C.V. Raman', residents: 540, skipBias: -4, gender: 'boys' },
  { id: 'kalam', name: 'APJ Abdul Kalam Hostel', short: 'Kalam', residents: 700, skipBias: 3, gender: 'boys' },
  { id: 'asima', name: 'Asima Hostel', short: 'Asima', residents: 380, skipBias: 6, gender: 'girls' },
];

/** walkMin = typical walk from a room in that hostel to the point. */
export const DROP_POINTS: DropPoint[] = [
  { id: 'aryabhatta-gate', hostelId: 'aryabhatta', name: 'Aryabhatta main gate', kind: 'gate', walkMin: 2, batched: true },
  { id: 'aryabhatta-locker', hostelId: 'aryabhatta', name: 'Aryabhatta lobby smart locker', kind: 'locker', walkMin: 1, batched: true },
  { id: 'cvraman-gate', hostelId: 'cvraman', name: 'C.V. Raman reception', kind: 'gate', walkMin: 2, batched: true },
  { id: 'cvraman-locker', hostelId: 'cvraman', name: 'C.V. Raman smart locker', kind: 'locker', walkMin: 1, batched: true },
  { id: 'kalam-gate', hostelId: 'kalam', name: 'Kalam hostel gate', kind: 'gate', walkMin: 3, batched: true },
  { id: 'kalam-locker', hostelId: 'kalam', name: 'Kalam smart locker', kind: 'locker', walkMin: 2, batched: true },
  { id: 'asima-gate', hostelId: 'asima', name: 'Asima hostel gate', kind: 'gate', walkMin: 2, batched: true },
  { id: 'asima-locker', hostelId: 'asima', name: 'Asima smart locker', kind: 'locker', walkMin: 1, batched: true },
  { id: 'main-gate', hostelId: null, name: 'Main gate pickup (non-batched)', kind: 'main', walkMin: 14, batched: false },
];

/* ── Mess timings, cutoffs & delivery slots ───────────────────────────────── */

export const MEALS: Record<
  MealType,
  { label: string; messTime: string; cutoff: string; slots: string[]; slotBaseOrders: number[] }
> = {
  breakfast: { label: 'Breakfast', messTime: '7:30 – 9:30 AM', cutoff: '06:30', slots: ['07:45', '08:15'], slotBaseOrders: [5, 8] },
  lunch: { label: 'Lunch', messTime: '12:30 – 2:30 PM', cutoff: '11:00', slots: ['12:45', '13:15', '13:45'], slotBaseOrders: [10, 12, 7] },
  dinner: { label: 'Dinner', messTime: '7:30 – 9:30 PM', cutoff: '18:00', slots: ['20:00', '20:30', '21:00'], slotBaseOrders: [9, 14, 6] },
  latenight: { label: 'Late-night', messTime: 'Mess closed', cutoff: '21:30', slots: ['23:00', '23:30'], slotBaseOrders: [11, 5] },
};

/* ── Pricing ──────────────────────────────────────────────────────────────── */

export const PRICING = {
  studentMealRange: { min: 99, max: 129 },
  budgetOptions: [99, 119, 129, 149],
  defaultBudget: 129,
  platformFee: 5,
  /** What a normal one-off order to campus costs in delivery (long distance from Bihta / Patna). */
  soloDeliveryFee: 49,
  soloMinOrder: 199,
  /** Batch delivery fee falls as more orders join the same hostel + slot batch. */
  batchFeeTiers: [
    { fromOrders: 1, fee: 39 },
    { fromOrders: 4, fee: 25 },
    { fromOrders: 8, fee: 12 },
    { fromOrders: 12, fee: 0 },
  ],
  batchCapacity: 20,
  studentCoupon: { code: 'STUDENT-MESSSKIP', label: 'Swiggy Student Rewards price' },
};

export const MESS_PASS = {
  name: 'Mess Pass',
  /** Covers one meal up to this value; pay any difference. */
  creditValue: 129,
  plans: [
    { meals: 3, price: 309, label: 'Weekday rescue' },
    { meals: 5, price: 489, label: 'Most popular' },
    { meals: 7, price: 659, label: 'Full week' },
  ],
  /** Demo user's current pass. */
  demoActivePlanMeals: 5,
  demoCreditsLeft: 3,
};

/* ── Mess menu (weekly rotation; index 0 = Sunday) ────────────────────────── */
/** skipPct = baseline share of a hostel skipping that meal (simulated crowd vote). */
export const MESS_MENU: MessDay[] = [
  {
    day: 'Sunday',
    breakfast: { items: ['Chole bhature', 'Onion salad', 'Lassi'], skipPct: 12 },
    lunch: { items: ['Paneer butter masala', 'Veg pulao', 'Butter naan', 'Gulab jamun'], skipPct: 9 },
    dinner: { items: ['Mess closed (Sunday off)'], skipPct: 100, closed: true },
  },
  {
    day: 'Monday',
    breakfast: { items: ['Aloo paratha', 'Curd', 'Mango pickle', 'Tea'], skipPct: 14 },
    lunch: { items: ['Rajma chawal', 'Roti', 'Green salad'], skipPct: 22 },
    dinner: { items: ['Mix veg', 'Dal tadka', 'Rice', 'Roti', 'Kheer'], skipPct: 35 },
  },
  {
    day: 'Tuesday',
    breakfast: { items: ['Poha', 'Jalebi', 'Tea'], skipPct: 26 },
    lunch: { items: ['Kadhi pakoda', 'Rice', 'Aloo bhujia', 'Roti'], skipPct: 31 },
    dinner: { items: ['Lauki chana dal', 'Jeera rice', 'Roti', 'Salad'], skipPct: 68 },
  },
  {
    day: 'Wednesday',
    breakfast: { items: ['Idli sambar', 'Coconut chutney', 'Coffee'], skipPct: 30 },
    lunch: { items: ['Lauki kofta', 'Arhar dal', 'Rice', 'Roti'], skipPct: 59 },
    dinner: { items: ['Egg curry / Paneer bhurji', 'Rice', 'Roti'], skipPct: 24 },
  },
  {
    day: 'Thursday',
    breakfast: { items: ['Puri sabzi', 'Tea'], skipPct: 18 },
    lunch: { items: ['Chole rice', 'Roti', 'Boondi raita'], skipPct: 20 },
    dinner: { items: ['Tinda masala', 'Arhar dal', 'Rice', 'Roti'], skipPct: 61 },
  },
  {
    day: 'Friday',
    breakfast: { items: ['Bread omelette / Bread jam', 'Banana', 'Milk'], skipPct: 21 },
    lunch: { items: ['Dal-bhaat', 'Aloo chokha', 'Bhindi fry'], skipPct: 27 },
    dinner: { items: ['Chicken curry / Paneer butter masala', 'Rice', 'Roti'], skipPct: 11 },
  },
  {
    day: 'Saturday',
    breakfast: { items: ['Upma', 'Tea'], skipPct: 38 },
    lunch: { items: ['Khichdi', 'Papad', 'Aloo chokha', 'Achaar'], skipPct: 41 },
    dinner: { items: ['Aloo gobhi', 'Dal makhani', 'Rice', 'Roti'], skipPct: 29 },
  },
];

/* ── Restaurants (INVENTED names; mock prices & ratings) ──────────────────── */
/** price = regular Swiggy menu price; studentPrice = price after Student Rewards. */
export const RESTAURANTS: Restaurant[] = [
  {
    id: 'r-bihta-rasoi',
    name: 'Bihta Rasoi Ghar',
    area: 'Bihta',
    distanceKm: 4.2,
    etaMin: 30,
    rating: 4.3,
    ratingCount: '2.1K',
    cuisines: ['North Indian', 'Thali'],
    bulkReady: true,
    menu: [
      { id: 'd-br-1', name: 'Paneer Do Pyaza Thali', desc: 'Paneer do pyaza, dal fry, jeera rice, 3 tawa roti, salad', price: 159, studentPrice: 119, diet: 'veg', jain: false, spice: 2, tags: ['thali', 'paneer', 'homely', 'protein'], rating: 4.4 },
      { id: 'd-br-2', name: 'Rajma Chawal Bowl + Raita', desc: 'Slow-cooked rajma, steamed rice, boondi raita', price: 139, studentPrice: 99, diet: 'veg', jain: false, spice: 1, tags: ['homely', 'light', 'rice'], rating: 4.2 },
      { id: 'd-br-3', name: 'Chicken Curry Thali', desc: 'Home-style chicken curry, rice, 2 roti, onion salad', price: 179, studentPrice: 129, diet: 'nonveg', jain: false, spice: 2, tags: ['thali', 'protein', 'homely'], rating: 4.3 },
    ],
  },
  {
    id: 'r-kanpa-kitchen',
    lateNight: true,
    name: 'Kanpa Road Kitchen',
    area: 'Bihta',
    distanceKm: 2.8,
    etaMin: 26,
    rating: 4.1,
    ratingCount: '1.4K',
    cuisines: ['Rice Bowls', 'Rolls'],
    bulkReady: true,
    menu: [
      { id: 'd-kk-1', name: 'Chilli Paneer Rice Bowl', desc: 'Fiery chilli paneer over fried rice, spring onion', price: 149, studentPrice: 115, diet: 'veg', jain: false, spice: 3, tags: ['chinese', 'paneer', 'spicy', 'bowl'], rating: 4.3 },
      { id: 'd-kk-2', name: 'Egg Bhurji Paratha Roll x2', desc: 'Two masala egg bhurji rolls, mint chutney', price: 129, studentPrice: 99, diet: 'nonveg', jain: false, spice: 2, tags: ['protein', 'roll', 'quick'], rating: 4.1 },
      { id: 'd-kk-3', name: 'Chicken 65 Rice Bowl', desc: 'Crispy chicken 65, curry-leaf rice, pickled onion', price: 169, studentPrice: 125, diet: 'nonveg', jain: false, spice: 3, tags: ['spicy', 'protein', 'bowl'], rating: 4.4 },
    ],
  },
  {
    id: 'r-litti-adda',
    name: 'Chokha Chaupal',
    area: 'Bihta',
    distanceKm: 5.1,
    etaMin: 32,
    rating: 4.5,
    ratingCount: '3.2K',
    cuisines: ['Bihari', 'Street Food'],
    bulkReady: true,
    menu: [
      { id: 'd-la-1', name: 'Litti Chokha (4 pc) + Ghee', desc: 'Sattu litti, baingan-aloo chokha, desi ghee, chutney', price: 139, studentPrice: 99, diet: 'veg', jain: false, spice: 2, tags: ['bihari', 'homely', 'filling'], rating: 4.6 },
      { id: 'd-la-2', name: 'Mirchi Litti Combo', desc: 'Litti with green-chilli chokha, mirchi achaar, raita', price: 139, studentPrice: 109, diet: 'veg', jain: false, spice: 3, tags: ['bihari', 'spicy', 'filling'], rating: 4.5 },
      { id: 'd-la-3', name: 'Litti + Mutton Curry', desc: '3 litti with Champaran-style mutton curry', price: 199, studentPrice: 129, diet: 'nonveg', jain: false, spice: 3, tags: ['bihari', 'spicy', 'protein'], rating: 4.6 },
    ],
  },
  {
    id: 'r-dum-house',
    name: 'Dum Pukht Biryani House',
    area: 'Bihta',
    distanceKm: 6.3,
    etaMin: 36,
    rating: 4.2,
    ratingCount: '2.8K',
    cuisines: ['Biryani', 'Mughlai'],
    bulkReady: true,
    menu: [
      { id: 'd-dh-1', name: 'Chicken Dum Biryani (Student Half)', desc: 'Half plate dum biryani, salan, raita', price: 179, studentPrice: 129, diet: 'nonveg', jain: false, spice: 2, tags: ['biryani', 'protein', 'rice'], rating: 4.3 },
      { id: 'd-dh-2', name: 'Paneer Tikka Biryani', desc: 'Smoky paneer tikka, saffron rice, mirchi salan', price: 169, studentPrice: 119, diet: 'veg', jain: false, spice: 2, tags: ['biryani', 'paneer', 'rice'], rating: 4.1 },
      { id: 'd-dh-3', name: 'Egg Biryani', desc: '2 masala eggs, dum rice, raita', price: 149, studentPrice: 109, diet: 'nonveg', jain: false, spice: 2, tags: ['biryani', 'protein', 'rice'], rating: 4.0 },
    ],
  },
  {
    id: 'r-wok-hostel',
    lateNight: true,
    name: 'The Hungry Hostel Co.',
    area: 'Bihta',
    distanceKm: 3.6,
    etaMin: 28,
    rating: 4.0,
    ratingCount: '980',
    cuisines: ['Chinese', 'Momos'],
    bulkReady: true,
    menu: [
      { id: 'd-wh-1', name: 'Schezwan Noodles + Manchurian', desc: 'Hakka noodles in schezwan, veg manchurian gravy', price: 159, studentPrice: 109, diet: 'veg', jain: false, spice: 3, tags: ['chinese', 'spicy', 'noodles'], rating: 4.1 },
      { id: 'd-wh-2', name: 'Veg Momos (8) + Thukpa', desc: 'Steamed momos, light veg thukpa, red chutney', price: 139, studentPrice: 99, diet: 'veg', jain: false, spice: 1, tags: ['chinese', 'light', 'momos'], rating: 4.0 },
      { id: 'd-wh-3', name: 'Chicken Fried Rice + Chilli Chicken', desc: 'Egg-chicken fried rice, dry chilli chicken', price: 179, studentPrice: 129, diet: 'nonveg', jain: false, spice: 3, tags: ['chinese', 'spicy', 'protein'], rating: 4.2 },
    ],
  },
  {
    id: 'r-sattvik',
    name: 'Sattvik Bhojanalaya',
    area: 'Bihta',
    distanceKm: 4.8,
    etaMin: 31,
    rating: 4.4,
    ratingCount: '1.1K',
    cuisines: ['Pure Veg', 'Jain'],
    bulkReady: true,
    menu: [
      { id: 'd-sv-1', name: 'Jain Thali', desc: 'No onion-garlic: paneer sabzi, dal, rice, 3 phulka, papad', price: 149, studentPrice: 109, diet: 'veg', jain: true, spice: 1, tags: ['thali', 'jain', 'homely', 'light'], rating: 4.5 },
      { id: 'd-sv-2', name: 'Moong Dal Khichdi + Kadhi', desc: 'Ghee khichdi, Rajasthani kadhi, papad (Jain)', price: 129, studentPrice: 99, diet: 'veg', jain: true, spice: 0, tags: ['light', 'homely', 'jain'], rating: 4.3 },
      { id: 'd-sv-3', name: 'Rajasthani Dal Baati', desc: '3 baati, panchmel dal, churma (Jain on request)', price: 169, studentPrice: 125, diet: 'veg', jain: true, spice: 2, tags: ['filling', 'homely', 'jain'], rating: 4.4 },
    ],
  },
  {
    id: 'r-danapur-dhaba',
    name: 'Danapur Highway Dhaba',
    area: 'Danapur',
    distanceKm: 21,
    etaMin: 44,
    rating: 4.3,
    ratingCount: '4.6K',
    cuisines: ['Punjabi', 'Tandoor'],
    bulkReady: true,
    menu: [
      { id: 'd-dd-1', name: 'Dal Makhani + Butter Naan', desc: 'Overnight dal makhani, 2 butter naan, laccha onion', price: 169, studentPrice: 119, diet: 'veg', jain: false, spice: 1, tags: ['punjabi', 'homely', 'filling'], rating: 4.4 },
      { id: 'd-dd-2', name: 'Butter Chicken + Rice', desc: 'Half butter chicken, jeera rice', price: 199, studentPrice: 129, diet: 'nonveg', jain: false, spice: 1, tags: ['punjabi', 'protein'], rating: 4.5 },
    ],
  },
  {
    id: 'r-night-owl',
    name: 'Night Owl Canteen Co.',
    area: 'Bihta',
    distanceKm: 3.2,
    etaMin: 24,
    rating: 4.2,
    ratingCount: '1.9K',
    cuisines: ['Snacks', 'Beverages'],
    bulkReady: true,
    lateNight: true,
    menu: [
      { id: 'd-no-1', name: 'Masala Maggi + Cold Coffee', desc: 'Double-masala Maggi, veggies, chilled cold coffee', price: 129, studentPrice: 99, diet: 'veg', jain: false, spice: 2, tags: ['studyfuel', 'caffeine', 'quick'], rating: 4.3 },
      { id: 'd-no-2', name: 'Paneer Kathi Roll + Sweet Lassi', desc: 'Tikka paneer roll, mint mayo, a tall lassi', price: 149, studentPrice: 115, diet: 'veg', jain: false, spice: 2, tags: ['studyfuel', 'filling', 'roll', 'paneer'], rating: 4.4 },
      { id: 'd-no-3', name: 'Chicken Momos (8) + Masala Chai', desc: 'Steamed chicken momos, fiery chutney, kadak chai', price: 149, studentPrice: 115, diet: 'nonveg', jain: false, spice: 3, tags: ['studyfuel', 'caffeine', 'protein', 'momos'], rating: 4.3 },
      { id: 'd-no-4', name: 'PB Banana Shake + Grilled Sandwich', desc: 'Peanut-butter banana shake, veg grilled sandwich', price: 139, studentPrice: 105, diet: 'veg', jain: false, spice: 0, tags: ['studyfuel', 'protein', 'light'], rating: 4.1 },
      { id: 'd-no-5', name: 'Egg Bhurji Pav + Filter Coffee', desc: '3-egg bhurji, 2 butter pav, filter coffee', price: 129, studentPrice: 99, diet: 'nonveg', jain: false, spice: 2, tags: ['studyfuel', 'caffeine', 'protein'], rating: 4.2 },
    ],
  },
  {
    id: 'r-boring-road',
    name: 'Patliputra Tandoor Co.',
    area: 'Patna',
    distanceKm: 34,
    etaMin: 62,
    rating: 4.6,
    ratingCount: '7.9K',
    cuisines: ['Mughlai', 'Kebabs'],
    bulkReady: false,
    menu: [
      { id: 'd-pt-1', name: 'Paneer Tikka Masala Combo', desc: 'Paneer tikka masala, 2 laccha paratha', price: 229, studentPrice: 179, diet: 'veg', jain: false, spice: 2, tags: ['paneer', 'filling'], rating: 4.6 },
      { id: 'd-pt-2', name: 'Mutton Rogan Josh Combo', desc: 'Rogan josh, rice, paratha', price: 299, studentPrice: 239, diet: 'nonveg', jain: false, spice: 2, tags: ['protein'], rating: 4.7 },
    ],
  },
];

/** Kitchens farther than this can't make a fixed batch slot reliably. */
export const BATCH_MAX_ETA_MIN = 45;

/* ── AI meal picker quick prompts ─────────────────────────────────────────── */
export const QUICK_PROMPTS = [
  'Something spicy, veg, under 120',
  'High-protein non-veg under 130',
  'Light & homely, like ghar ka khana',
  'Biryani, any kind',
  'Bihari - litti chokha please',
  'Jain thali',
];

export const LATE_NIGHT_PROMPTS = [
  'Study fuel under 110',
  'Caffeine + snack, keep me awake',
  'Something filling, non-veg',
  'Light, not too heavy before bed',
];

/* ── Late-night batch (exam week / fest week) ─────────────────────────────── */
export const LATE_NIGHT = {
  title: 'Exam-week 11 PM batch',
  subtitle: 'Study-fuel combos delivered to your hostel at 11:00 / 11:30 PM',
  /** Shown as a seasonal tag; swap for the fest that is on. */
  seasonTag: `End-sems · also runs in ${CAMPUS.fests.tech} & ${CAMPUS.fests.cultural} fest week`,
};

/* ── Group skip (room / wing orders) ──────────────────────────────────────── */
export const WING = {
  name: 'Wing B-2',
  inviteBase: 'messskip.app/g/',
};
/** Friends in the demo user's wing (invented names). */
export const WING_FRIENDS = [
  { id: 'f1', name: 'Rohan', room: 'B-204', diet: 'nonveg', spice: 3 },
  { id: 'f2', name: 'Kunal', room: 'B-207', diet: 'veg', spice: 1 },
  { id: 'f3', name: 'Vikram', room: 'B-211', diet: 'nonveg', spice: 2 },
  { id: 'f4', name: 'Harsh', room: 'B-215', diet: 'veg', spice: 2 },
  { id: 'f5', name: 'Aditya', room: 'B-218', diet: 'veg', spice: 3 },
] as const;

/* ── Smart skip ───────────────────────────────────────────────────────────── */
export const SMART_SKIP = {
  /** Dishes the AI has "learned" the demo user skips (match on mess menu items). */
  learnedDislikes: [
    { dish: 'Lauki', skips: 6 },
    { dish: 'Tinda', skips: 4 },
    { dish: 'Kadhi', skips: 3 },
  ],
  suggestions: ['Karela', 'Bhindi', 'Upma', 'Khichdi'],
  nudgeTime: '21:00',
  autoRules: [
    { id: 'auto-dislike', label: 'Auto pre-book when the mess serves a dish I dislike', sub: "Uses your top AI pick; you'll get a confirm nudge before the cutoff", on: true },
    { id: 'auto-lab', label: 'Skip lunch on lab days (Tue, Thu)', sub: 'Lab 2–5 PM clashes with mess timing: deliver at 1:15 PM to the hostel', on: false },
    { id: 'auto-sunday', label: 'Plan Sunday dinner with my wing', sub: 'Mess is closed. The agent proposes a Dineout table on Saturday night', on: true },
  ],
};

/* ── Dineout weekend mess-off ─────────────────────────────────────────────── */
export const MESS_OFF = {
  budgetOptions: [199, 249, 299, 399],
  defaultBudget: 249,
  defaultSlotPref: 'dinner' as 'lunch' | 'dinner',
};

/* ── Seeded notifications (simulated push) ────────────────────────────────── */
export const SEED_NOTIFICATIONS = [
  { kind: 'nudge', minsAgo: 1260, title: "Tomorrow's lunch is lauki kofta", body: 'Pre-book something better by 11:00 AM? Your top pick is ready.', action: { label: 'Pre-book', screen: 'nudge' } },
  { kind: 'pass', minsAgo: 300, title: 'Mess Pass: 3 credits left', body: 'Renews Monday. You saved ₹214 this week vs. solo orders.', action: { label: 'View pass', screen: 'pass' } },
  { kind: 'cutoff', minsAgo: 21, title: 'Dinner pre-book closes at 6:00 PM', body: '68% of your hostel is skipping lauki tonight. Batch delivery is ₹0 right now.', action: { label: 'Pick a meal', screen: 'picker' } },
] as const;

/* ── Agent activity panel ─────────────────────────────────────────────────── */
/** Simulated latency (ms) per mock MCP call. */
export const MCP_DELAY = { min: 350, max: 900 };

/* ── Dineout venues (INVENTED; used by Weekend mess-off) ──────────────────── */
export const DINEOUT_VENUES = [
  { id: 'do-1', name: 'Sone Riverside Cafe', area: 'Bihta', distanceKm: 6.5, costPerPerson: 249, rating: 4.3, studentDeal: 'Flat 25% off with student ID', slots: ['12:30', '13:30', '19:30', '20:30'] },
  { id: 'do-2', name: 'Kanpa Courtyard Kitchen', area: 'Bihta', distanceKm: 3.9, costPerPerson: 199, rating: 4.1, studentDeal: 'Unlimited thali ₹199', slots: ['13:00', '20:00', '21:00'] },
  { id: 'do-3', name: 'The Danapur Social Table', area: 'Danapur', distanceKm: 22, costPerPerson: 399, rating: 4.5, studentDeal: '', slots: ['19:00', '21:30'] },
];

/* ── Business views (/ops, /partner, /council) - SAMPLE numbers ───────────── */
export const OPS = {
  /** Swiggy's cost of one rider trip from a Bihta kitchen to campus and back. */
  riderTripCost: 140,
  /** Swiggy's cost to deliver one non-batched order to campus. */
  soloOrderCost: 95,
  /** Sample weekly headline numbers for the pilot hostels. */
  weeklyOrders: 1284,
  skipToOrderConversion: 0.38,
  passHolders: 412,
  /** Kitchen partner shown by default in /partner. */
  defaultPartnerId: 'r-litti-adda',
  partnerSlotCapacity: 40,
};
