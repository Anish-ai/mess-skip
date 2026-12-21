/**
 * Swiggy Dineout MCP adapter (https://mcp.swiggy.com/dineout).
 * MOCK implementation: discovery, slot availability and table booking.
 * book_table must stay mocked in the prototype.
 */
import { DINEOUT_VENUES } from '../config';
import { mcpCall } from './mockCall';

export const DINEOUT_TOOLS = {
  searchRestaurants: 'search_dineout_restaurants',
  getSlots: 'get_available_slots',
  bookTable: 'book_table',
} as const;

export function searchRestaurants(p: { near: string; partySize: number; maxPerPerson?: number }) {
  return mcpCall(
    'dineout',
    DINEOUT_TOOLS.searchRestaurants,
    { near: p.near, party_size: p.partySize, max_per_person: p.maxPerPerson },
    () => DINEOUT_VENUES.filter((v) => !p.maxPerPerson || v.costPerPerson <= p.maxPerPerson),
    (r) => `${r.length} venues · ${r.filter((v) => v.studentDeal).length} with student deals`,
  );
}

export function getSlots(p: { venueId: string; date: string; partySize: number }) {
  const v = DINEOUT_VENUES.find((x) => x.id === p.venueId);
  return mcpCall(
    'dineout',
    DINEOUT_TOOLS.getSlots,
    { venue_id: p.venueId, date: p.date, party_size: p.partySize },
    () => v?.slots ?? [],
    (s) => `${s.length} slots open (${s.join(', ')})`,
  );
}

export function bookTable(p: { venueId: string; slot: string; partySize: number; name: string }) {
  return mcpCall(
    'dineout',
    DINEOUT_TOOLS.bookTable,
    { venue_id: p.venueId, slot: p.slot, party_size: p.partySize, name: p.name },
    () => ({ bookingId: `DO${Math.floor(1e7 + Math.random() * 9e7)}` }),
    (r) => `table booked ✓ ${r.bookingId}`,
    1.3,
  );
}
