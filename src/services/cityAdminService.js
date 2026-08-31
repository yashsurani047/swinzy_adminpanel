// Service for City Admin Database Table, Credentials, Application Requests, and Authorization

const CITY_ADMIN_TABLE_KEY = 'tiffinzy_city_admin_table';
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

// Initial pre-seeded records in city_admin table
const INITIAL_CITY_ADMIN_TABLE = [
  {
    id: 'ca_surat_01',
    request_id: 'REQ-SRT-801',
    name: 'Rajesh Patel',
    email: 'surat.admin@tiffinzy.com',
    phone: '+91 98250 12345',
    password: 'password123',
    city_name: 'Surat',
    district: 'Surat',
    state: 'Gujarat',
    role_title: 'City Operations Director',
    status: 'approved',
    is_approved: true,
    is_active: true,
    created_at: '2026-01-15T10:00:00.000Z',
    approved_at: '2026-01-18T14:30:00.000Z',
    experience: '8+ years managing cloud kitchens and food supply chains in Surat.',
    capacity: 'Dedicated commercial office in Vesu, 12 delivery riders on standby.',
    motivation: 'To digitize Surat homemade tiffin delivery ecosystem with highest quality standards.',
    analysis_notes: 'Strong financial backing and proven logistics fleet in Surat region.',
    permissions: [
      'can_manage_orders',
      'can_manage_vendors',
      'can_verify_vendors',
      'can_manage_menu',
      'can_manage_address_requests',
      'can_manage_documents',
      'can_manage_item_deletions',
      'can_view_customers',
      'can_manage_subscriptions',
      'can_view_revenue',
    ]
  },
  {
    id: 'ca_ahmedabad_02',
    request_id: 'REQ-AMD-802',
    name: 'Pooja Shah',
    email: 'ahmedabad.admin@tiffinzy.com',
    phone: '+91 97240 54321',
    password: 'password123',
    city_name: 'Ahmedabad',
    district: 'Ahmedabad',
    state: 'Gujarat',
    role_title: 'Regional City Admin',
    status: 'approved',
    is_approved: true,
    is_active: true,
    created_at: '2026-02-01T11:30:00.000Z',
    approved_at: '2026-02-05T16:00:00.000Z',
    experience: '6 years managing regional catering operations in West Ahmedabad.',
    capacity: 'Hub office at SG Highway with 15 delivery personnel.',
    motivation: 'Provide authentic homestyle food to corporate employees across Ahmedabad.',
    analysis_notes: 'Excellent operational plan for SG Highway and Prahlad Nagar corporate hubs.',
    permissions: [
      'can_manage_orders',
      'can_manage_vendors',
      'can_verify_vendors',
      'can_manage_menu',
      'can_manage_address_requests',
      'can_manage_documents',
      'can_manage_item_deletions',
      'can_view_customers',
      'can_manage_subscriptions',
      'can_view_revenue'
    ]
  },
  {
    id: 'ca_vadodara_03',
    request_id: 'REQ-BDQ-803',
    name: 'Amit Trivedi',
    email: 'vadodara.admin@tiffinzy.com',
    phone: '+91 99090 98765',
    password: 'password123',
    city_name: 'Vadodara',
    district: 'Vadodara',
    state: 'Gujarat',
    role_title: 'Prospective City Admin',
    status: 'under_review',
    is_approved: false,
    is_active: false,
    created_at: '2026-02-18T14:15:00.000Z',
    experience: '5 years food logistics and delivery hub manager in Alkapuri.',
    capacity: 'Hub near Alkapuri, 8 delivery personnel ready for rollout.',
    motivation: 'Expand Tiffinzy to university students and corporate parks in Vadodara.',
    analysis_notes: 'High demand in Sayajigunj & Alkapuri. Awaiting Super Admin review and approval.',
    permissions: []
  },
  {
    id: 'ca_rajkot_04',
    request_id: 'REQ-RJK-804',
    name: 'Ketan Jadeja',
    email: 'rajkot.admin@tiffinzy.com',
    phone: '+91 98980 11223',
    password: 'password123',
    city_name: 'Rajkot',
    district: 'Rajkot',
    state: 'Gujarat',
    role_title: 'Applicant',
    status: 'under_review',
    is_approved: false,
    is_active: false,
    created_at: '2026-02-22T09:00:00.000Z',
    experience: '4 years running local tiffin supply chain.',
    capacity: 'Office in Kalawad Road with 5 riders.',
    motivation: 'Connect home chefs in Rajkot with working professionals.',
    analysis_notes: 'Application submitted. Ready for market demand evaluation.',
    permissions: []
  },
  {
    id: 'ca_bhavnagar_05',
    request_id: 'REQ-BHV-805',
    name: 'Hitesh Mehta',
    email: 'bhavnagar.admin@tiffinzy.com',
    phone: '+91 94260 33445',
    password: 'password123',
    city_name: 'Bhavnagar',
    district: 'Bhavnagar',
    state: 'Gujarat',
    role_title: 'Applicant',
    status: 'under_review',
    is_approved: false,
    is_active: false,
    created_at: '2026-02-24T12:00:00.000Z',
    experience: 'Local restaurant owner and delivery supervisor.',
    capacity: 'Commercial space in Waghawadi Road.',
    motivation: 'Establish daily tiffin subscription network for college students in Bhavnagar.',
    analysis_notes: 'New territory application. Candidate has local vendor connections.',
    permissions: []
  }
];

export const cityAdminService = {
  // Read all records from the city_admin table
  getCityAdminsTable: () => {
    try {
      const stored = localStorage.getItem(CITY_ADMIN_TABLE_KEY);
      if (!stored) {
        localStorage.setItem(CITY_ADMIN_TABLE_KEY, JSON.stringify(INITIAL_CITY_ADMIN_TABLE));
        return INITIAL_CITY_ADMIN_TABLE;
      }
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to read city_admin table:', e);
      return INITIAL_CITY_ADMIN_TABLE;
    }
  },

  // Save records to the city_admin table
  saveCityAdminsTable: (records) => {
    try {
      localStorage.setItem(CITY_ADMIN_TABLE_KEY, JSON.stringify(records));
    } catch (e) {
      console.error('Failed to save city_admin table:', e);
    }
  },

  // Submit a new City Admin Request (adds new row to city_admin table with is_approved: false)
  submitCityAdminRequest: (formData) => {
    const table = cityAdminService.getCityAdminsTable();
    
    // Check if email already exists
    const existing = table.find(r => r.email.toLowerCase() === formData.email.trim().toLowerCase());
    if (existing) {
      throw new Error(`An account or request already exists for email "${formData.email}".`);
    }

    const cityCode = (formData.city_name || 'CTY').substring(0, 3).toUpperCase();
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const reqId = `REQ-${cityCode}-${randomSuffix}`;

    const newRecord = {
      id: `ca_${Date.now()}`,
      request_id: reqId,
      name: formData.name,
      email: formData.email.trim(),
      phone: formData.phone || '',
      password: formData.password || 'password123',
      city_name: formData.city_name,
      district: formData.district || formData.city_name,
      state: formData.state || 'Gujarat',
      role_title: formData.role_title || 'City Admin Candidate',
      experience: formData.experience || '',
      capacity: formData.capacity || '',
      motivation: formData.motivation || '',
      status: 'under_review',
      is_approved: false,
      is_active: false,
      created_at: new Date().toISOString(),
      analysis_notes: 'New applicant request received. Pending Super Admin market analysis and approval.',
      permissions: []
    };

    const updated = [newRecord, ...table];
    cityAdminService.saveCityAdminsTable(updated);
    return newRecord;
  },

  // Get all pending requests for Super Admin
  getPendingRequests: () => {
    const table = cityAdminService.getCityAdminsTable();
    return table.filter(r => !r.is_approved && r.status !== 'rejected');
  },

  // Get all approved City Admins
  getApprovedCityAdmins: () => {
    const table = cityAdminService.getCityAdminsTable();
    return table.filter(r => r.is_approved && r.status === 'approved');
  },

  // Super Admin: Analyze city market demand for an applicant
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

  // Super Admin: Approve City Admin Request & Grant City Authorities
  approveCityAdminRequest: (adminId, { permissions, role_title, notes }) => {
    const table = cityAdminService.getCityAdminsTable();
    const updated = table.map(record => {
      if (record.id === adminId) {
        return {
          ...record,
          status: 'approved',
          is_approved: true,
          is_active: true,
          role_title: role_title || record.role_title || 'Authorized City Admin',
          permissions: permissions || CITY_ADMIN_PERMISSIONS.map(p => p.id),
          analysis_notes: notes || 'Super Admin analyzed credentials, approved request, and granted official City Admin authority.',
          approved_at: new Date().toISOString()
        };
      }
      return record;
    });

    cityAdminService.saveCityAdminsTable(updated);
    return updated.find(r => r.id === adminId);
  },

  // Super Admin: Reject City Admin Request
  rejectCityAdminRequest: (adminId, reason) => {
    const table = cityAdminService.getCityAdminsTable();
    const updated = table.map(record => {
      if (record.id === adminId) {
        return {
          ...record,
          status: 'rejected',
          is_approved: false,
          is_active: false,
          analysis_notes: reason || 'Application declined by Super Admin.'
        };
      }
      return record;
    });

    cityAdminService.saveCityAdminsTable(updated);
    return updated.find(r => r.id === adminId);
  },

  // Super Admin: Toggle Active / Suspended
  toggleCityAdminActive: (adminId) => {
    const table = cityAdminService.getCityAdminsTable();
    let newStatus = false;
    const updated = table.map(record => {
      if (record.id === adminId) {
        newStatus = !record.is_active;
        return { ...record, is_active: newStatus };
      }
      return record;
    });
    cityAdminService.saveCityAdminsTable(updated);
    return newStatus;
  },

  // Authenticate City Admin Login against city_admin table
  authenticateCityAdmin: (email, password) => {
    const table = cityAdminService.getCityAdminsTable();
    const found = table.find(r => r.email.toLowerCase() === email.trim().toLowerCase());

    if (!found) {
      return { 
        success: false, 
        error: 'No City Admin account found with this email. If you recently applied, please wait for Super Admin approval.' 
      };
    }

    if (found.password !== password) {
      return { 
        success: false, 
        error: 'Incorrect password for City Admin account.' 
      };
    }

    // Check approval status
    if (!found.is_approved || found.status !== 'approved') {
      if (found.status === 'under_review') {
        return {
          success: false,
          error: `Your request to manage ${found.city_name} is currently [Under Review]. Super Admin must analyze and approve your request before you can log in.`
        };
      }
      if (found.status === 'rejected') {
        return {
          success: false,
          error: `Your City Admin request was declined by Super Admin: "${found.analysis_notes || 'Not approved'}"`
        };
      }
      return {
        success: false,
        error: `Your City Admin authorization for ${found.city_name} is pending approval.`
      };
    }

    if (!found.is_active) {
      return {
        success: false,
        error: `Your City Admin access for ${found.city_name} has been temporarily suspended by Super Admin.`
      };
    }

    return { success: true, cityAdmin: found };
  },

  // Get currently logged-in City Admin session
  getCurrentCityAdminSession: () => {
    try {
      const stored = localStorage.getItem(CURRENT_CITY_ADMIN_SESSION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  // Set currently logged-in City Admin session
  setCurrentCityAdminSession: (cityAdmin) => {
    if (cityAdmin) {
      localStorage.setItem(CURRENT_CITY_ADMIN_SESSION_KEY, JSON.stringify(cityAdmin));
    } else {
      localStorage.removeItem(CURRENT_CITY_ADMIN_SESSION_KEY);
    }
  }
};
