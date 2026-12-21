# Mess-Skip

Concept prototype for Swiggy **Food for Thought 2.0**, built by a student team from IIT Patna.

Hostel students pay the mess fee upfront, then skip meals anyway when the menu is lauki, a lab runs into lunch, or they just want something else. The fallback is Maggi, the canteen, or an expensive solo delivery to a campus 35 km from Patna. Mess-Skip lets a student skip today's mess meal and pre-book a ₹99–129 meal before a cutoff. Every order for the same hostel and slot rides with one rider to one drop point, so delivery costs fall to near zero and kitchens prep in bulk.

> All data is simulated. Restaurant names, prices, ratings and business numbers are invented. Nothing here places a real order.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
```

Node 20+ recommended. No backend, no keys.

| Route      | What it is |
|------------|------------|
| `/`        | Student app in a phone frame, with the Agent activity console beside it |
| `/ops`     | Swiggy campus ops dashboard (sample data) |
| `/partner` | Restaurant partner view: batch orders, prep list, capacity |
| `/council` | Anonymised mess-dish ratings for the student council |

## Recording the walkthrough

- **Play demo** (left sidebar) runs the core journey by itself in about 70 seconds, with a cursor and captions. It clicks the real UI, so the MCP console fills up as it goes.
- The campus clock is fixed to **Tuesday 5:21 PM** (`DEMO_CLOCK` in `config.ts`) so the 6:00 PM dinner cutoff is always live.
- **Reset demo data** clears the saved profile between takes.
- **Dark mode** and **Simulate Swiggy outage** are in the sidebar. The outage switch makes every MCP call fail so you can show the error and retry states.
- The phone UI scale is one variable: `--ui-scale` in `src/index.css`.

## Features

**Core journey**
1. College-email sign-in (simulated OTP), hostel, diet, spice level, budget.
2. Home: today's mess menu, live skip vote ("68% of Aryabhatta are skipping dinner"), countdown to the pre-book cutoff.
3. Meal picker: free text or quick prompts. The agent chains Food MCP tools and returns 3 meals with the reasons for each.
4. Slot and drop point: live batch meter and fee curve, walking time to each drop point vs. the campus main gate.
5. Checkout with Mess Pass credit or student pricing, `place_food_order`, confirmation with pickup code and locker number.
6. Batch tracking: kitchen → rider → drop point → collected.

**Loyalty, groups, occasions**
- Mess Pass: weekly 3/5/7-meal plans, credits, renewal, savings vs. solo ordering.
- Group skip: invite link, one shared cart from one kitchen that suits every diet, automatic bill split, single drop.
- Smart skip: learned dislikes, flagged mess meals for the next 4 days, auto-skip rules, night-before nudge. The picker hides dishes you usually skip.
- Sunday mess-off via Dineout: find a place with a student deal, check slots, book the table, split per head.
- Exam-week 11 PM batch with study-fuel combos from late-night kitchens.
- Notification centre and in-app push banners.

**Business side** (supports the business-impact slide)
- `/ops`: skip rate by hostel × meal, delivery cost vs. batch size, slot demand forecast, batch sizes, top dishes, Mess Pass retention, monthly pilot economics. Every chart has hover values and a table view.
- `/partner`: batch orders per slot, lock countdown, bulk prep checklist, packing by hostel, capacity and pause.
- `/council`: anonymous dish ratings (minimum 20 votes), flagged dishes with suggestions, CSV export. Ratings students give in the app show up here.

## Where things live

```
src/
  config.ts              every editable value: campus, hostels, drop points, slots,
                         cutoffs, fees, Mess Pass, mess menu, restaurants, sample-data knobs
  mcp/
    swiggyFood.ts        Food MCP adapter (mock)
    swiggyDineout.ts     Dineout MCP adapter (mock)
    mockCall.ts          latency, logging and the outage switch
    activityLog.ts       store behind the Agent activity console
  agent/mealPicker.ts    intent parsing, ranking, tool chain, group planning
  state/store.tsx        app state, navigation, notifications
  screens/               phone screens
  business/              /ops, /partner, /council and their sample data
  demo/director.ts       Play demo script
```

## Swiggy MCP integration

Every Swiggy call goes through two adapter files. Each function is named after the capability it stands for and logs its tool name, arguments, result and latency to the console panel.

| Adapter function | Tool name used in the log |
|---|---|
| `food.searchRestaurants` | `search_restaurants` |
| `food.getMenu` | `get_restaurant_menu` |
| `food.updateCart` / `updateCartItems` | `update_food_cart` |
| `food.getBillBreakdown` | `get_bill_breakdown` |
| `food.applyCoupon` | `apply_coupon` |
| `food.placeFoodOrder` | `place_food_order` |
| `food.trackOrder` | `track_food_order` |
| `dineout.searchRestaurants` | `search_dineout_restaurants` |
| `dineout.getSlots` | `get_available_slots` |
| `dineout.bookTable` | `book_table` |

`place_food_order` and `book_table` come from the Swiggy MCP docs. The other names are placeholders kept in `FOOD_TOOLS` / `DINEOUT_TOOLS`; check them against https://mcp.swiggy.com/builders/docs/ and edit them in one place.

**Going live.** Replace the body of an adapter function with an MCP `tools/call` to `https://mcp.swiggy.com/food` (or `/dineout`) and map the response into the same return type. The screens and the agent don't change. Keep `placeFoodOrder` and `bookTable` mocked in any demo build.

**Production agent.** `agent/mealPicker.ts` parses intent with rules so the demo is deterministic. In production, an LLM would take the student's message plus profile and call the same tools; the ranking and "why this one" reasons would come from its tool results.

## Notes

- Fonts: Bricolage Grotesque (display) and Figtree (text), from Google Fonts.
- Charts use a colour-blind-checked categorical palette; the brand orange is reserved for the app.
- The PWA manifest and icons are in `public/`, so the app can be added to a phone's home screen. There's no service worker, so it doesn't work offline.

Concept prototype - simulated data.
