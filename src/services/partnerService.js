// Service to manage Authorized City Partners / Sub-Admins, Onboarding Lifecycle, and Granular Permissions

const PARTNERS_STORAGE_KEY = 'tiffinzy_city_partners';
const CURRENT_PARTNER_KEY = 'tiffinzy_current_partner';

// Default permissions definition
export const ALL_PERMISSIONS = [
  { id: 'can_manage_orders', label: 'Manage Orders', description: 'View, update order dispatch and delivery status', category: 'Operations' },
  { id: 'can_manage_vendors', label: 'Manage Vendors', description: 'View and toggle vendor online/active status', category: 'Vendors' },
  { id: 'can_verify_vendors', label: 'Verify Vendors', description: 'Approve or revoke kitchen verification badge', category: 'Vendors' },
  { id: 'can_manage_menu', label: 'Menu Items Verification', description: 'Approve or revoke menu dishes and food items', category: 'Menu' },
  { id: 'can_manage_address_requests', label: 'Address Change Requests', description: 'Approve or reject kitchen address update requests', category: 'Requests' },
  { id: 'can_manage_documents', label: 'Document KYC Verification', description: 'Approve or verify FSSAI, GST & KYC documents', category: 'Requests' },
  { id: 'can_manage_item_deletions', label: 'Item Deletion Requests', description: 'Approve or reject food item removal requests', category: 'Requests' },
  { id: 'can_view_customers', label: 'View Customers', description: 'Access customer list and user contact details', category: 'Users' },
  { id: 'can_manage_subscriptions', label: 'Manage Subscriptions', description: 'View and manage meal plan subscriptions', category: 'Subscriptions' },
  { id: 'can_view_revenue', label: 'View Financial & Revenue Stats', description: 'Access city-level revenue, payout & financial analytics', category: 'Finance' },
];

// Stages in the City Partner Onboarding Lifecycle
export const ONBOARDING_STAGES = [
  { id: 'under_review', label: 'Under Initial Review', step: 1, color: '#f59e0b', description: 'Application submitted and under initial screening by Super Admin' },
  { id: 'interview', label: 'Interview Round', step: 2, color: '#3b82f6', description: 'Telephonic & operations capability assessment' },
  { id: 'meeting', label: 'Executive Meeting', step: 3, color: '#8b5cf6', description: 'Formal strategic planning, logistics & commission meeting' },
  { id: 'final_round', label: 'Final Evaluation', step: 4, color: '#ec4899', description: 'Agreement signing & final Super Admin review' },
  { id: 'authorized', label: 'Authorized & Active', step: 5, color: '#16a34a', description: 'Granted official city administrative authority by Super Admin' },
  { id: 'rejected', label: 'Application Declined', step: 0, color: '#dc2626', description: 'Application not approved by Super Admin' },
  { id: 'suspended', label: 'Access Suspended', step: 0, color: '#64748b', description: 'Previously authorized partner temporarily suspended' }
];

// Initial seed data with partners in various lifecycle stages
const INITIAL_PARTNERS = [
  {
    id: 'partner_surat_01',
    application_id: 'APP-SRT-1001',
    name: 'Rajesh Patel',
    email: 'surat.admin@tiffinzy.com',
    phone: '+91 98250 12345',
    password: 'password123',
    city: 'Surat',
    district: 'Surat',
    role_title: 'City Franchise Director',
    status: 'authorized',
    is_active: true,
    created_at: '2026-01-15T10:00:00.000Z',
    experience: '8+ years managing cloud kitchens and food supply chains in Surat.',
    capacity: 'Dedicated commercial office in Vesu, 12 delivery riders on standby.',
    motivation: 'To digitize Surat tiffin delivery ecosystem with highest quality standards.',
    stage_notes: 'Final round cleared with distinction. Full city operations authority granted.',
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
    id: 'partner_ahmedabad_02',
    application_id: 'APP-AMD-1002',
    name: 'Pooja Shah',
    email: 'ahmedabad.admin@tiffinzy.com',
    phone: '+91 97240 54321',
    password: 'password123',
    city: 'Ahmedabad',
    district: 'Ahmedabad',
    role_title: 'Regional Operations Manager',
    status: 'authorized',
    is_active: true,
    created_at: '2026-02-01T11:30:00.000Z',
    experience: '6 years managing regional catering operations in West Ahmedabad.',
    capacity: 'Office at SG Highway with a 15-member team.',
    motivation: 'Provide authentic homestyle food to corporate employees across Ahmedabad.',
    stage_notes: 'All verification documents approved. Full permissions granted.',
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
    id: 'applicant_vadodara_03',
    application_id: 'APP-BDQ-1003',
    name: 'Amit Trivedi',
    email: 'vadodara.applicant@tiffinzy.com',
    phone: '+91 99090 98765',
    password: 'password123',
    city: 'Vadodara',
    district: 'Vadodara',
    role_title: 'Prospective City Franchisee',
    status: 'final_round',
    is_active: false,
    created_at: '2026-02-12T14:15:00.000Z',
    experience: '5 years food logistics and delivery hub manager.',
    capacity: 'Hub near Alkapuri, 8 delivery personnel.',
    motivation: 'Expand Tiffinzy to university students and corporate parks in Vadodara.',
    stage_notes: 'Executive meeting completed successfully. Pending final agreement sign-off and Super Admin authority delegation.',
    scheduled_date: '2026-08-26T15:00:00.000Z',
    permissions: []
  },
  {
    id: 'applicant_bhavnagar_04',
    application_id: 'APP-BHV-1004',
    name: 'Hitesh Mehta',
    email: 'bhavnagar.applicant@tiffinzy.com',
    phone: '+91 94260 33445',
    password: 'password123',
    city: 'Bhavnagar',
    district: 'Bhavnagar',
    role_title: 'City Partner Applicant',
    status: 'meeting',
    is_active: false,
    created_at: '2026-02-16T09:40:00.000Z',
    experience: 'Local restaurant owner and delivery supervisor.',
    capacity: 'Commercial space in Waghawadi Road.',
    motivation: 'Establish daily tiffin subscription network for college students in Bhavnagar.',
    stage_notes: 'Interview round passed. Executive strategy meeting scheduled on Google Meet.',
    scheduled_date: '2026-08-27T11:00:00.000Z',
    meeting_link: 'https://meet.google.com/tif-zybh-vng',
    permissions: []
  },
  {
    id: 'applicant_rajkot_05',
    application_id: 'APP-RJK-1005',
    name: 'Ketan Jadeja',
    email: 'rajkot.applicant@tiffinzy.com',
    phone: '+91 98980 11223',
    password: 'password123',
    city: 'Rajkot',
    district: 'Rajkot',
    role_title: 'City Partner Applicant',
    status: 'interview',
    is_active: false,
    created_at: '2026-02-20T10:00:00.000Z',
    experience: '4 years running local tiffin supply chain.',
    capacity: 'Office in Kalawad Road with 5 riders.',
    motivation: 'Connect home chefs in Rajkot with working professionals.',
    stage_notes: 'Initial profile reviewed. Telephonic interview scheduled with Super Admin operations lead.',
    scheduled_date: '2026-08-25T16:30:00.000Z',
    permissions: []
  },
  {
    id: 'applicant_jamnagar_06',
    application_id: 'APP-JAM-1006',
    name: 'Divya Parmar',
    email: 'jamnagar.applicant@tiffinzy.com',
    phone: '+91 97120 77889',
    password: 'password123',
    city: 'Jamnagar',
    district: 'Jamnagar',
    role_title: 'Applicant',
    status: 'under_review',
    is_active: false,
    created_at: '2026-02-23T14:20:00.000Z',
    experience: '3 years in FMCG distribution.',
    capacity: 'Starting with a team of 4.',
    motivation: 'Bring structured meal delivery to industrial workers around Jamnagar.',
    stage_notes: 'Application received. Pending initial screening by Super Admin.',
    permissions: []
  }
];

export const partnerService = {
  // Get all partners (both active and applicants)
  getPartners: () => {
    try {
      const stored = localStorage.getItem(PARTNERS_STORAGE_KEY);
      if (!stored) {
        localStorage.setItem(PARTNERS_STORAGE_KEY, JSON.stringify(INITIAL_PARTNERS));
        return INITIAL_PARTNERS;
      }
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to read partners from storage:', e);
      return INITIAL_PARTNERS;
    }
  },

  // Save partners list
  savePartners: (partners) => {
    try {
      localStorage.setItem(PARTNERS_STORAGE_KEY, JSON.stringify(partners));
    } catch (e) {
      console.error('Failed to save partners:', e);
    }
  },

  // Register / Submit "Take City Responsibility" Application Form
  submitPartnerApplication: (formData) => {
    const partners = partnerService.getPartners();
    
    // Check if email already registered
    const existing = partners.find(p => p.email.toLowerCase() === formData.email.trim().toLowerCase());
    if (existing) {
      throw new Error(`An application or partner account already exists for ${formData.email}. Please use Track Application or Sign In.`);
    }

    const cityCode = (formData.city || 'CTY').substring(0, 3).toUpperCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const appId = `APP-${cityCode}-${randomSuffix}`;

    const newApplicant = {
      id: `applicant_${Date.now()}`,
      application_id: appId,
      name: formData.name,
      email: formData.email.trim(),
      phone: formData.phone || '',
      password: formData.password || 'password123',
      city: formData.city,
      district: formData.district || formData.city,
      role_title: formData.role_title || 'City Partner Applicant',
      experience: formData.experience || '',
      capacity: formData.capacity || '',
      motivation: formData.motivation || '',
      status: 'under_review',
      is_active: false,
      created_at: new Date().toISOString(),
      stage_notes: 'Application successfully received. Super Admin will review your profile for initial screening.',
      permissions: []
    };

    const updated = [newApplicant, ...partners];
    partnerService.savePartners(updated);
    return newApplicant;
  },

  // Get application status by email or application ID
  getApplicationStatus: (query) => {
    if (!query) return null;
    const partners = partnerService.getPartners();
    const cleanQuery = query.trim().toLowerCase();
    
    return partners.find(p => 
      (p.email && p.email.toLowerCase() === cleanQuery) ||
      (p.application_id && p.application_id.toLowerCase() === cleanQuery)
    );
  },

  // Advance applicant to next round (e.g. interview, meeting, final_round, rejected)
  advancePartnerStage: (partnerId, newStage, details = {}) => {
    const partners = partnerService.getPartners();
    const updated = partners.map(p => {
      if (p.id === partnerId) {
        return {
          ...p,
          status: newStage,
          stage_notes: details.stage_notes || p.stage_notes,
          scheduled_date: details.scheduled_date || p.scheduled_date,
          meeting_link: details.meeting_link || p.meeting_link,
          last_updated: new Date().toISOString()
        };
      }
      return p;
    });
    partnerService.savePartners(updated);
    return updated.find(p => p.id === partnerId);
  },

  // Grant official city authority & activate partner (transitions to 'authorized')
  grantPartnerAuthority: (partnerId, { permissions, role_title, city, stage_notes }) => {
    const partners = partnerService.getPartners();
    const updated = partners.map(p => {
      if (p.id === partnerId) {
        return {
          ...p,
          status: 'authorized',
          is_active: true,
          permissions: permissions || ALL_PERMISSIONS.map(x => x.id),
          role_title: role_title || p.role_title || 'Authorized City Partner',
          city: city || p.city,
          stage_notes: stage_notes || 'Super Admin has verified all rounds and officially granted City Administrative Authority.',
          authorized_at: new Date().toISOString()
        };
      }
      return p;
    });
    partnerService.savePartners(updated);

    // If active session is this partner, update it
    const current = partnerService.getCurrentPartner();
    if (current && current.id === partnerId) {
      const authorizedPartner = updated.find(p => p.id === partnerId);
      partnerService.setCurrentPartner(authorizedPartner);
    }

    return updated.find(p => p.id === partnerId);
  },

  // Update existing partner
  updatePartner: (partnerId, updateData) => {
    const partners = partnerService.getPartners();
    const updated = partners.map(p => {
      if (p.id === partnerId) {
        return { ...p, ...updateData };
      }
      return p;
    });
    partnerService.savePartners(updated);
    
    // Also update current active session if updating the logged-in partner
    const current = partnerService.getCurrentPartner();
    if (current && current.id === partnerId) {
      const updatedCurrent = { ...current, ...updateData };
      partnerService.setCurrentPartner(updatedCurrent);
    }
    return updated.find(p => p.id === partnerId);
  },

  // Toggle active / suspended status
  togglePartnerStatus: (partnerId) => {
    const partners = partnerService.getPartners();
    let updatedStatus = false;
    const updated = partners.map(p => {
      if (p.id === partnerId) {
        updatedStatus = !p.is_active;
        const newStatus = updatedStatus ? 'authorized' : 'suspended';
        return { ...p, is_active: updatedStatus, status: newStatus };
      }
      return p;
    });
    partnerService.savePartners(updated);
    return updatedStatus;
  },

  // Delete partner or application
  deletePartner: (partnerId) => {
    const partners = partnerService.getPartners();
    const updated = partners.filter(p => p.id !== partnerId);
    partnerService.savePartners(updated);
  },

  // Authenticate city partner with lifecycle status validation
  authenticatePartner: (email, password) => {
    const partners = partnerService.getPartners();
    const found = partners.find(p => p.email.toLowerCase() === email.trim().toLowerCase());
    
    if (!found) {
      return { 
        success: false, 
        error: 'No account found with this email. If you recently applied, please use the "Track Application" tab.' 
      };
    }
    if (found.password !== password) {
      return { 
        success: false, 
        error: 'Incorrect password for City Partner portal.' 
      };
    }

    // Check onboarding status
    if (found.status !== 'authorized' || !found.is_active) {
      if (found.status === 'under_review') {
        return {
          success: false,
          error: `Your application for ${found.city} is currently [Under Initial Review]. Portal access unlocks once Super Admin completes all evaluation rounds.`,
          applicant: found
        };
      }
      if (found.status === 'interview') {
        return {
          success: false,
          error: `Your application is at the [Interview Round] stage. Please complete the interview before authority is granted.`,
          applicant: found
        };
      }
      if (found.status === 'meeting') {
        return {
          success: false,
          error: `Your application is at the [Executive Strategy Meeting] stage. Awaiting meeting completion.`,
          applicant: found
        };
      }
      if (found.status === 'final_round') {
        return {
          success: false,
          error: `Your application is at the [Final Evaluation Round]. Super Admin is configuring your city authority permissions.`,
          applicant: found
        };
      }
      if (found.status === 'rejected') {
        return {
          success: false,
          error: `Your City Partner application was not approved by Super Admin: "${found.stage_notes || 'Criteria not met'}"`,
          applicant: found
        };
      }
      if (found.status === 'suspended' || !found.is_active) {
        return { 
          success: false, 
          error: `Your Authorized Partner access for ${found.city} has been suspended by Super Admin. Please contact head administration.` 
        };
      }
    }

    return { success: true, partner: found };
  },

  // Get currently logged-in partner / active partner session
  getCurrentPartner: () => {
    try {
      const stored = localStorage.getItem(CURRENT_PARTNER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  // Set current partner session
  setCurrentPartner: (partner) => {
    if (partner) {
      localStorage.setItem(CURRENT_PARTNER_KEY, JSON.stringify(partner));
    } else {
      localStorage.removeItem(CURRENT_PARTNER_KEY);
    }
  },

  // Check if a partner has a specific permission
  hasPermission: (partner, permissionId) => {
    if (!partner) return true; // Super Admin has all permissions
    if (partner.role === 'super_admin' || !partner.city) return true;
    return partner.permissions && partner.permissions.includes(permissionId);
  }
};
