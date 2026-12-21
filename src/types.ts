export type MealType = 'breakfast' | 'lunch' | 'dinner';
export type Diet = 'veg' | 'nonveg' | 'jain';
export type SpiceLevel = 0 | 1 | 2 | 3;

export interface Hostel {
  id: string;
  name: string;
  short: string;
  residents: number;
  /** +/- percentage points added to the menu's baseline skip rate. */
  skipBias: number;
  gender: 'boys' | 'girls';
}

export interface DropPoint {
  id: string;
  hostelId: string | null;
  name: string;
  kind: 'gate' | 'locker' | 'main';
  walkMin: number;
  batched: boolean;
}

export interface MessMeal {
  items: string[];
  skipPct: number;
  closed?: boolean;
}

export interface MessDay {
  day: string;
  breakfast: MessMeal;
  lunch: MessMeal;
  dinner: MessMeal;
}

export interface Dish {
  id: string;
  name: string;
  desc: string;
  price: number;
  studentPrice: number;
  diet: 'veg' | 'nonveg';
  jain: boolean;
  spice: SpiceLevel;
  tags: string[];
  rating: number;
}

export interface Restaurant {
  id: string;
  name: string;
  area: 'Bihta' | 'Danapur' | 'Patna';
  distanceKm: number;
  etaMin: number;
  rating: number;
  ratingCount: string;
  cuisines: string[];
  /** Kitchen accepts bulk pre-orders for a fixed slot. */
  bulkReady: boolean;
  menu: Dish[];
}

export interface Profile {
  name: string;
  email: string;
  hostelId: string;
  diet: Diet;
  spice: SpiceLevel;
  budget: number;
}

export interface MealPick {
  dish: Dish;
  restaurant: Restaurant;
  reasons: string[];
  score: number;
  cartId: string;
  bill: Bill;
}

export interface BillLine {
  label: string;
  amount: number;
  /** Struck-through reference value, e.g. the solo delivery fee. */
  was?: number;
  kind?: 'discount' | 'fee' | 'item' | 'credit';
}

export interface Bill {
  lines: BillLine[];
  total: number;
  savings: number;
}

export interface Order {
  orderId: string;
  pick: MealPick;
  meal: MealType;
  slot: string;
  dropPointId: string;
  batchSize: number;
  bill: Bill;
  paidWith: 'pass' | 'upi';
  pickupCode: string;
  lockerNo?: string;
  placedAt: number;
}
