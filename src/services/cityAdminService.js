// Service for City Admin - 100% Pure Direct Database Operations
import { apiFetch } from './api';

const CURRENT_CITY_ADMIN_SESSION_KEY = 'tiffinzy_city_admin_session';

// Standard City Admin System Permissions
export const CITY_ADMIN_PERMISSIONS = [
  { id: 'can_manage_orders', label: 'Manage Orders', description: 'View and update order dispatch & delivery status in assigned city', category: 'Operations' },
  { id: 'can_manage_vendors', label: 'Manage Kitchens', description: 'View and toggle vendor online/active status in assigned city', category: 'Kitchens' },
  { id: 'can_verify_vendors', label: 'Verify Kitchens', description: 'Approve or revoke kitchen verification badge in assigned city', category: 'Kitchens' },
  { id: 'can_manage_menu', label: 'Menu Item Verification', description: 'Approve or revoke dishes and food items in assigned city', category: 'Menu' },
  { id: 'can_manage_address_requests', label: 'Address Requests', description: 'Approve or reject kitchen relocation requests in assigned city', category: 'Requests' },
  { id: 'can_manage_documents', label: 'Document KYC Verification', description: 'Approve or verify FSSAI, GST & KYC documents in assigned city', category: 'Requests' },
  { id: 'can_manage_item_deletions', label: 'Item Deletion Requests', description: 'Approve or reject food item removal requests in assigned city', category: 'Requests' },
  { id: 'can_view_customers', label: 'View Customers', description: 'Access customer list and user contact details in assigned city', category: 'Users' },
  { id: 'can_manage_subscriptions', label: 'Manage Subscriptions', description: 'View and manage meal plan subscriptions in assigned city', category: 'Subscriptions' },
  { id: 'can_view_revenue', label: 'View City Revenue Stats', description: 'Access city-level financial analytics, revenue & payouts', category: 'Finance' },
];

// Runtime state holding data received directly from PostgreSQL
let memoryAdminsTable = [];

export const cityAdminService = {
  // Read current records
  getCityAdminsTable: () => memoryAdminsTable,

  // Fetch live records directly from Backend PostgreSQL admins table
  fetchCityAdminsTable: async () => {
    try {
      const res = await apiFetch('/city-admins/');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          memoryAdminsTable = json.data;
          return memoryAdminsTable;
        }
      }
    } catch (err) {
      console.error('Failed to fetch city admins directly from database:', err);
    }
    return memoryAdminsTable;
  },

  // Submit a new City Admin Request directly into PostgreSQL
  submitCityAdminRequest: async (formData) => {
    const res = await apiFetch('/city-admins/', {
      method: 'POST',
      body: JSON.stringify({
        name: formData.name,
        email: formData.email.trim(),
        username: (formData.username || formData.email.split('@')[0]).trim().toLowerCase(),
        password: formData.password || 'password123',
        city_name: formData.city_name,
        phone: formData.phone || '',
        role_title: formData.role_title || `${formData.city_name} City Admin Candidate`,
        permissions: [],
        is_approved: false,
        status: 0
      })
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to submit city admin request to database.');
    }
    await cityAdminService.fetchCityAdminsTable();
    return json.data;
  },

  // Super Admin: Approve City Admin Request & Grant City Authorities in PostgreSQL
  approveCityAdminRequest: async (adminId, { permissions, role_title, notes }) => {
    const res = await apiFetch(`/city-admins/${adminId}/`, {
      method: 'PUT',
      body: JSON.stringify({
        is_approved: true,
        status: 1,
        is_active: true,
        role_title: role_title || 'Authorized City Admin',
        permissions: permissions || CITY_ADMIN_PERMISSIONS.map(p => p.id),
        analysis_notes: notes || 'Approved by Super Admin.'
      })
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to update authorization in database.');
    }
    await cityAdminService.fetchCityAdminsTable();
    return json.data;
  },

  // Super Admin: Reject City Admin Request in PostgreSQL
  rejectCityAdminRequest: async (adminId, reason) => {
    const res = await apiFetch(`/city-admins/${adminId}/`, {
      method: 'PUT',
      body: JSON.stringify({
        is_approved: false,
        status: 0,
        is_active: false,
        analysis_notes: reason || 'Application declined by Super Admin.'
      })
    });
    await cityAdminService.fetchCityAdminsTable();
    return true;
  },

  // Super Admin: Toggle Active / Suspended directly in PostgreSQL
  toggleCityAdminActive: async (adminId) => {
    const current = memoryAdminsTable.find(r => String(r.id) === String(adminId));
    const newStatus = current ? !current.is_active : true;

    const res = await apiFetch(`/city-admins/${adminId}/`, {
      method: 'PUT',
      body: JSON.stringify({
        is_active: newStatus,
        status: newStatus ? 1 : 0
      })
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to toggle status in database.');
    }
    await cityAdminService.fetchCityAdminsTable();
    return newStatus;
  },

  // Super Admin: Assign / Create a New City Admin directly in PostgreSQL
  createCityAdmin: async (formData) => {
    const email = (formData.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new Error('A valid City Admin email address is required.');
    }
    const username = (formData.username || email.split('@')[0] || '').trim().toLowerCase();

    const payload = {
      name: formData.name || `${formData.city_name} City Admin`,
      email,
      username,
      city_name: formData.city_name,
      phone: formData.phone || '',
      role_title: formData.role_title || `${formData.city_name} Operations Director`,
      permissions: formData.permissions && formData.permissions.length > 0
        ? formData.permissions
        : CITY_ADMIN_PERMISSIONS.map(p => p.id),
      is_approved: true,
      status: 1
    };
    if (formData.password) {
      payload.password = formData.password;
    }

    const res = await apiFetch('/city-admins/', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to save City Admin to PostgreSQL database.');
    }
    await cityAdminService.fetchCityAdminsTable();
    return json.data;
  },

  // Super Admin: Update Existing City Admin directly in PostgreSQL
  updateCityAdmin: async (adminId, formData) => {
    const res = await apiFetch(`/city-admins/${adminId}/`, {
      method: 'PUT',
      body: JSON.stringify(formData)
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to update City Admin in PostgreSQL database.');
    }
    await cityAdminService.fetchCityAdminsTable();
    return json.data;
  },

  // Super Admin: Delete City Admin directly from PostgreSQL
  deleteCityAdmin: async (adminId) => {
    const res = await apiFetch(`/city-admins/${adminId}/`, {
      method: 'DELETE'
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Failed to delete City Admin from PostgreSQL database.');
    }
    await cityAdminService.fetchCityAdminsTable();
    return true;
  },

  // Market Demand Analysis
  analyzeCityDemand: (cityName, vendorsList = [], ordersList = []) => {
    const cleanCity = cityName ? cityName.toLowerCase() : '';
    const cityVendors = vendorsList.filter(v => v.city && v.city.toLowerCase() === cleanCity);
    const cityOrders = ordersList.filter(o => o.delivery_city && o.delivery_city.toLowerCase() === cleanCity);

    let totalRevenue = 0;
    cityOrders.forEach(o => {
      if (o.total_amount) totalRevenue += parseFloat(o.total_amount) || 0;
    });

    return {
      cityName,
      activeVendorsCount: cityVendors.length,
      verifiedVendorsCount: cityVendors.filter(v => v.is_verified).length,
      totalOrdersCount: cityOrders.length,
      estimatedMonthlyRevenue: totalRevenue || (cityVendors.length * 15000),
      marketPotential: cityVendors.length > 5 ? 'High Demand Zone' : 'Emerging Expansion Zone'
    };
  },

  // Send Verification OTP to authorized City Admin email
  sendCityAdminOtp: async (email) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    try {
      const res = await apiFetch('/admin/send-otp/', {
        method: 'POST',
        body: JSON.stringify({
          email: cleanEmail,
          portal: 'city_admin'
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return { success: true, message: json.message };
      }
      return { success: false, error: json.error || 'Failed to send verification OTP.' };
    } catch (e) {
      return { success: false, error: 'Database connection failed: ' + e.message };
    }
  },

  // Verify Email OTP for City Admin login
  verifyCityAdminOtp: async (email, otp) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanOtp = (otp || '').replace(/\D/g, '').slice(0, 6);

    try {
      const res = await apiFetch('/admin/verify-otp/', {
        method: 'POST',
        body: JSON.stringify({
          email: cleanEmail,
          otp: cleanOtp,
          portal: 'city_admin'
        })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const u = json.data;
        const cityAdminObj = {
          id: String(u.id),
          name: u.name,
          email: u.email,
          username: u.username || cleanEmail.split('@')[0],
          city_name: u.city_name || '',
          district: u.city_name || '',
          state: 'Gujarat',
          phone: u.phone || '',
          role_title: u.role_title || `${u.city_name} City Operations Director`,
          permissions: u.permissions && u.permissions.length > 0 ? u.permissions : CITY_ADMIN_PERMISSIONS.map(p => p.id),
          is_approved: Boolean(u.is_approved),
          is_active: u.status === 1,
          status: u.status === 1 ? 'approved' : 'suspended',
          token: json.access_token
        };
        if (json.access_token) {
          localStorage.setItem('admin_token', json.access_token);
        }
        return { success: true, cityAdmin: cityAdminObj };
      }
      return { success: false, error: json.error || 'Invalid or expired verification OTP.' };
    } catch (e) {
      return { success: false, error: 'Database connection failed: ' + e.message };
    }
  },

  // Logged-in City Admin active browser session
  getCurrentCityAdminSession: () => {
    try {
      const stored = localStorage.getItem(CURRENT_CITY_ADMIN_SESSION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  setCurrentCityAdminSession: (cityAdmin) => {
    if (cityAdmin) {
      localStorage.setItem(CURRENT_CITY_ADMIN_SESSION_KEY, JSON.stringify(cityAdmin));
    } else {
      localStorage.removeItem(CURRENT_CITY_ADMIN_SESSION_KEY);
    }
  }
};
