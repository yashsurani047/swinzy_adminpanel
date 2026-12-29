import { apiFetch } from './api';

/**
 * Swinzy Analytics & Help Desk Service
 * -------------------------------------------------------
 * 1. TRACKING (called from customer mobile/web app)
 *    POST /api/events/track/
 *
 * 2. READING & SUPPORT DESK (called from admin panel)
 *    GET  /api/events/funnel/
 *    GET  /api/events/cart-abandoned/
 *    GET  /api/events/help-desk/
 *    POST /api/events/help-desk/action/
 *    GET  /api/events/list/
 */

// ─── EVENT NAMES ─────────────────────────────────────────
export const EVENTS = {
  PAGE_VIEW:             'page_view',
  SCREEN_VIEW:           'screen_view',
  ITEM_VIEWED:           'item_viewed',
  SEARCH_PERFORMED:      'search_performed',
  CATEGORY_BROWSED:      'category_browsed',
  CART_ADD:              'cart_add',
  CART_REMOVE:           'cart_remove',
  CART_VIEWED:           'cart_viewed',
  CHECKOUT_STARTED:      'checkout_started',
  ADDRESS_SELECTED:      'address_selected',
  PAYMENT_METHOD_CHOSEN: 'payment_method_chosen',
  ORDER_PLACED:          'order_placed',
  PAYMENT_FAILED:        'payment_failed',
  SUBSCRIPTION_STARTED:  'subscription_started',
  SUBSCRIPTION_PLACED:   'subscription_placed',
  APP_OPENED:            'app_opened',
  SESSION_START:         'session_start',
  SESSION_END:           'session_end',
};

// ─── FUNNEL STAGES (ordered) ──────────────────────────────
export const FUNNEL_STAGES = [
  { key: 'item_viewed',            label: 'Browsed Items',    color: '#6366f1', icon: '👀' },
  { key: 'cart_add',               label: 'Added to Cart',    color: '#f59e0b', icon: '🛒' },
  { key: 'checkout_started',       label: 'Started Checkout', color: '#3b82f6', icon: '🧾' },
  { key: 'address_selected',       label: 'Selected Address', color: '#8b5cf6', icon: '📍' },
  { key: 'payment_method_chosen',  label: 'Chose Payment',    color: '#ec4899', icon: '💳' },
  { key: 'order_placed',           label: 'Order Placed ✅',  color: '#10b981', icon: '✅' },
];

// ─── TRACKING ─────────────────────────────────────────────
export async function trackEvent(eventName, userId, metadata = {}) {
  try {
    await apiFetch('/events/track/', {
      method: 'POST',
      body: JSON.stringify({
        event: eventName,
        user_id: userId,
        timestamp: new Date().toISOString(),
        ...metadata,
      }),
    });
  } catch (_err) {
    console.warn('[Analytics] Event track failed:', eventName);
  }
}

function buildQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && String(v).trim() !== '') {
      qs.set(k, String(v).trim());
    }
  });
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

// ─── ADMIN READING API ────────────────────────────────────
export async function fetchFunnelData(dateRange = '7d', cityScope = null) {
  try {
    const query = buildQueryString({ range: dateRange, city: cityScope });
    const res = await apiFetch(`/events/funnel/${query}`);
    if (res.ok) return await res.json();
  } catch (_err) {}
  return null;
}

export async function fetchHelpDeskData(dateRange = '7d', cityScope = null) {
  try {
    const query = buildQueryString({ range: dateRange, city: cityScope });
    const res = await apiFetch(`/events/help-desk/${query}`);
    if (res.ok) return await res.json();
  } catch (_err) {}
  return null;
}

export async function fetchConsumerActivityDetail(userId) {
  try {
    if (!userId) return null;
    const res = await apiFetch(`/events/consumer-detail/${encodeURIComponent(userId)}/`);
    if (res.ok) return await res.json();
  } catch (_err) {}
  return null;
}

export async function updateHelpDeskTicket(payload) {
  try {
    const res = await apiFetch('/events/help-desk/action/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
    const err = await res.json().catch(() => ({}));
    return { status: 'error', message: err.message || 'Failed to update ticket' };
  } catch (_err) {
    return { status: 'error', message: 'Network error while updating ticket' };
  }
}

export function getEmptyFunnelData() {
  return {
    funnel: {
      item_viewed: 0,
      cart_add: 0,
      checkout_started: 0,
      address_selected: 0,
      payment_method_chosen: 0,
      order_placed: 0,
    },
    top_drop_off_users: [],
    daily_events: [],
    total_events: 0,
    cart_abandoned_count: 0,
    payment_fail_count: 0,
    avg_session_duration_sec: 0,
  };
}

export async function fetchCartAbandonedUsers() {
  try {
    const res = await apiFetch('/events/cart-abandoned/');
    if (res.ok) {
      const data = await res.json();
      return data.data || [];
    }
  } catch (_err) {}
  return [];
}

export async function fetchEventsList(page = 1, pageSize = 50, eventFilter = null) {
  try {
    let endpoint = `/events/list/?page=${page}&page_size=${pageSize}`;
    if (eventFilter) endpoint += `&event=${eventFilter}`;
    const res = await apiFetch(endpoint);
    if (res.ok) return await res.json();
  } catch (_err) {}
  return { data: [], total: 0 };
}

// ─── MOCK DATA (until backend is ready) ──────────────────
export function getMockFunnelData() {
  const browsed       = 1240;
  const cartAdd       = 843;
  const checkoutStart = 571;
  const addressSel    = 489;
  const paymentChosen = 402;
  const orderPlaced   = 367;

  return {
    funnel: {
      item_viewed:            browsed,
      cart_add:               cartAdd,
      checkout_started:       checkoutStart,
      address_selected:       addressSel,
      payment_method_chosen:  paymentChosen,
      order_placed:           orderPlaced,
    },
    top_drop_off_users: [
      { user_id: 'U1042', name: 'Priya Mehta',  phone: '9876543210', last_event: 'cart_add',              last_at: '2026-10-03T10:22:00Z', cart_items: 3 },
      { user_id: 'U1093', name: 'Raj Patel',    phone: '9988776655', last_event: 'checkout_started',      last_at: '2026-10-03T09:45:00Z', cart_items: 1 },
      { user_id: 'U1107', name: 'Sneha Shah',   phone: '9123456789', last_event: 'payment_method_chosen', last_at: '2026-10-03T11:05:00Z', cart_items: 2 },
      { user_id: 'U1115', name: 'Ankit Sharma', phone: '9012345678', last_event: 'cart_add',              last_at: '2026-10-03T08:30:00Z', cart_items: 4 },
      { user_id: 'U1198', name: 'Kavita Desai', phone: '9654321098', last_event: 'address_selected',      last_at: '2026-10-03T12:15:00Z', cart_items: 2 },
      { user_id: 'U1201', name: 'Deepak Nair',  phone: '9871234560', last_event: 'checkout_started',      last_at: '2026-10-03T13:20:00Z', cart_items: 1 },
    ],
    daily_events: _generateDailyMockData(),
    total_events: 4312,
    cart_abandoned_count: browsed - orderPlaced,
    payment_fail_count: 34,
    avg_session_duration_sec: 187,
  };
}

function _generateDailyMockData() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    days.push({
      date: label,
      item_viewed:      Math.floor(150 + Math.random() * 100),
      cart_add:         Math.floor(90  + Math.random() * 60),
      checkout_started: Math.floor(55  + Math.random() * 40),
      order_placed:     Math.floor(40  + Math.random() * 25),
    });
  }
  return days;
}
