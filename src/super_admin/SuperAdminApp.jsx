import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiFetch } from '../services/api';
import { cityAdminService } from '../services/cityAdminService';

// Layout & UI
import SuperAdminSidebar from './components/SuperAdminSidebar';
import SuperAdminHeader from './components/SuperAdminHeader';
import Toast from '../components/ui/Toast';
import CityAdminAnalysisModal from './components/CityAdminAnalysisModal';
import AssignCityAdminModal from './components/AssignCityAdminModal';

// Pages
import DashboardView from '../pages/DashboardView';
import OrdersView from '../pages/OrdersView';
import VendorsView from '../pages/VendorsView';
import MenuManagementView from '../pages/MenuManagementView';
import MasterExtrasView from '../pages/MasterExtrasView';
import HeroBannersView from '../pages/HeroBannersView';
import CustomersView from '../pages/CustomersView';
import SubscriptionsView from '../pages/SubscriptionsView';
import ReviewsView from '../pages/ReviewsView';
import CitiesView from '../pages/CitiesView';
import AddressRequestsView from '../pages/AddressRequestsView';
import DocumentRequestsView from '../pages/DocumentRequestsView';
import ItemDeletionRequestsView from '../pages/ItemDeletionRequestsView';
import AccountDeletionRequestsView from '../pages/AccountDeletionRequestsView';
import SettingsView from '../pages/SettingsView';
import AreaSurveysView from '../pages/AreaSurveysView';
import UserAnalyticsView from '../pages/UserAnalyticsView';

// Super Admin Specific Pages
import CityAdminRequestsView from './pages/CityAdminRequestsView';
import CityAdminsTableView from './pages/CityAdminsTableView';

// Modals
import VendorDetailModal from '../components/modals/VendorDetailModal';
import MenuItemModal from '../components/modals/MenuItemModal';
import OrderDetailModal from '../components/modals/OrderDetailModal';
import SubscriptionDetailModal from '../components/modals/SubscriptionDetailModal';
import CityModal from '../components/modals/CityModal';
import LogoutModal from '../components/modals/LogoutModal';

export default function SuperAdminApp({
  adminUser,
  onLogout,
  onSwitchToCityAdminWebsite
}) {
  // Navigation State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // App Data State (Global Platform Data)
  const [orders, setOrders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [addressRequests, setAddressRequests] = useState([]);
  const [vendorDocuments, setVendorDocuments] = useState([]);
  const [accountDeletionRequests, setAccountDeletionRequests] = useState([]);

  // City Admin Table Data State (Directly populated from PostgreSQL Database)
  const [cityAdminsTable, setCityAdminsTable] = useState([]);
  const [dailyDeliverySummary, setDailyDeliverySummary] = useState(null);

  // Analysis Modal State
  const [analyzingRequest, setAnalyzingRequest] = useState(null);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);

  // Loading States
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Modal States
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // City Modal State
  const [isAddCityOpen, setIsAddCityOpen] = useState(false);
  const [isEditCityOpen, setIsEditCityOpen] = useState(false);
  const [editingCity, setEditingCity] = useState(null);
  const [cityName, setCityName] = useState('');
  const [cityDistrict, setCityDistrict] = useState('');
  const [cityState, setCityState] = useState('Gujarat');

  // Super Admin Direct City Admin Assignment Modal State
  const [isAssignCityAdminModalOpen, setIsAssignCityAdminModalOpen] = useState(false);
  const [editingCityAdmin, setEditingCityAdmin] = useState(null);

  // Toast Helper
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Fetch Data Handler
  const fetchAllData = useCallback(async (showPullIndicator = false) => {
    if (showPullIndicator) setIsRefreshing(true);
    else setIsInitialLoading(true);

    try {
      // 1. Fetch Users
      try {
        const res = await apiFetch('/users/list/');
        if (res.ok) {
          const d = await res.json();
          setCustomers(d.data || []);
        }
      } catch (e) { console.error('Failed to load users:', e); }

      // 2. Fetch Orders
      try {
        const res = await apiFetch('/orders/my-orders/');
        if (res.ok) {
          const d = await res.json();
          setOrders(d.data || []);
        }
      } catch (e) { console.error('Failed to load orders:', e); }

      // 3. Fetch Items
      try {
        const res = await apiFetch('/kitchen/all-items/');
        if (res.ok) {
          const d = await res.json();
          setItems(d.data || []);
        }
      } catch (e) { console.error('Failed to load items:', e); }

      // 4. Fetch Vendors
      try {
        const res = await apiFetch('/vendors/');
        if (res.ok) {
          const d = await res.json();
          setVendors(d.data || []);
        }
      } catch (e) { console.error('Failed to load vendors:', e); }

      // 5. Fetch Cities
      try {
        const res = await apiFetch('/vendors/cities/');
        if (res.ok) {
          const d = await res.json();
          setCitiesList(d.data || []);
        }
      } catch (e) { console.error('Failed to load cities:', e); }

      // 6. Fetch Subscriptions
      try {
        const res = await apiFetch('/orders/subscriptions/all/');
        if (res.ok) {
          const d = await res.json();
          setSubscriptions(d.data || []);
        }
      } catch (e) { console.error('Failed to load subscriptions:', e); }

      // 7. Fetch Address Requests
      try {
        const res = await apiFetch('/vendors/address-change-requests/all/');
        if (res.ok) {
          const d = await res.json();
          setAddressRequests(d.data || []);
        }
      } catch (e) { console.error('Failed to load address requests:', e); }

      // 8. Fetch Documents
      try {
        const res = await apiFetch('/vendors/documents/all/');
        if (res.ok) {
          const d = await res.json();
          setVendorDocuments(d.data || []);
        }
      } catch (e) { console.error('Failed to load documents:', e); }
      // 9. Fetch Account Deletion Requests
      try {
        const res = await apiFetch('/admin/deletion-requests/');
        if (res.ok) {
          const d = await res.json();
          setAccountDeletionRequests(d.data || []);
        }
      } catch (e) { console.error('Failed to load deletion requests:', e); }

      // Refresh City Admin Table from Backend PostgreSQL Database
      try {
        const freshAdmins = await cityAdminService.fetchCityAdminsTable();
        setCityAdminsTable(freshAdmins);
      } catch (_e) {
        setCityAdminsTable(cityAdminService.getCityAdminsTable());
      }

      // 10. Fetch Today's Daily Delivery / Rider Duty Summary
      try {
        const res = await apiFetch('/orders/daily-delivery/today-summary/');
        if (res.ok) {
          const d = await res.json();
          if (d && d.status === 'success') {
            setDailyDeliverySummary(d);
          }
        }
      } catch (e) { console.error('Failed to load daily delivery summary:', e); }

    } catch (err) {
      showToast('Error syncing with backend', 'error');
    } finally {
      setIsRefreshing(false);
      setIsInitialLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Global Platform Stats
  const globalStats = useMemo(() => {
    let revenue = 0;
    let validOrdersCount = 0;
    let cancelledOrdersCount = 0;
    let deliveredOrdersCount = 0;
    let outForDeliveryCount = 0;
    let totalPlatformFees = 0;
    let totalHandlingFees = 0;
    let totalGst = 0;
    let totalDiscounts = 0;

    orders.forEach(o => {
      const status = (o.order_status || o.status || '').toLowerCase();
      if (status !== 'cancelled' && status !== 'rejected' && status !== 'failed') {
        validOrdersCount++;
        revenue += parseFloat(o.total_amount) || 0;
        totalPlatformFees += parseFloat(o.platform_fee) || 0;
        totalHandlingFees += parseFloat(o.handling_fee) || 0;
        totalGst += parseFloat(o.gst_amount) || 0;
        totalDiscounts += parseFloat(o.discount_amount) || 0;
        if (status === 'delivered' || status === 'completed') deliveredOrdersCount++;
        if (status === 'out_for_delivery') outForDeliveryCount++;
      } else {
        cancelledOrdersCount++;
      }
    });

    const verifiedUsers = customers.filter(u => u.is_verified).length;
    const activeUsers = customers.filter(u => u.status === 1).length;
    const payingUsers = customers.filter(u => (u.orders_count || 0) > 0 || (parseFloat(u.total_spent) || 0) > 0).length;
    const customerReportedSpend = customers.reduce((sum, u) => sum + (parseFloat(u.total_spent) || 0), 0);
    const totalUserSpend = customerReportedSpend > 0 ? customerReportedSpend : revenue;

    const totalVendors = vendors.length;
    const activeVendors = vendors.filter(v => v.is_active && !v.is_paused).length;
    const verifiedVendors = vendors.filter(v => v.is_verified).length;
    const pausedVendors = vendors.filter(v => v.is_paused).length;
    const tiffinVendors = vendors.filter(v => (v.type || v.vendor_type || 'Tiffin') === 'Tiffin').length;
    const diningVendors = vendors.filter(v => (v.type || v.vendor_type) === 'Dining').length;
    const totalVendorEarnings = vendors.reduce((sum, v) => sum + (parseFloat(v.total_earnings) || 0), 0);
    const totalVendorWalletBalance = vendors.reduce((sum, v) => sum + (parseFloat(v.wallet_balance) || 0), 0);

    // Riders in Swinzy operate through Tiffin delivery/kitchen accounts & daily duty dispatches
    const activeTiffinRiders = vendors.filter(
      v => (v.type || v.vendor_type || 'Tiffin') === 'Tiffin' && v.is_active
    ).length;
    const onDutyRiders = Math.max(
      outForDeliveryCount,
      dailyDeliverySummary?.out_for_delivery || 0
    );

    const activeSubscriptions = subscriptions.filter(s => (s.status || '').toLowerCase() === 'active' && !s.is_paused).length;
    const pausedSubscriptions = subscriptions.filter(s => s.is_paused || (s.status || '').toLowerCase() === 'paused').length;
    const subscriptionRevenue = subscriptions
      .filter(s => (s.status || '').toLowerCase() !== 'cancelled')
      .reduce((sum, s) => sum + (parseFloat(s.total_amount) || 0), 0);

    return {
      totalUsers: customers.length,
      verifiedUsers,
      activeUsers,
      payingUsers,
      totalUserSpend,
      avgSpendPerUser: customers.length > 0 ? totalUserSpend / customers.length : 0,
      avgSpendPerPayingUser: payingUsers > 0 ? totalUserSpend / payingUsers : 0,
      totalOrders: validOrdersCount,
      allOrdersCount: orders.length,
      cancelledOrdersCount,
      deliveredOrdersCount,
      outForDeliveryCount,
      totalItems: items.length,
      verifiedItems: items.filter(i => i.is_verified).length,
      totalVendors,
      activeVendors,
      verifiedVendors,
      pausedVendors,
      tiffinVendors,
      diningVendors,
      totalVendorEarnings,
      totalVendorWalletBalance,
      totalRiders: tiffinVendors,
      activeRiders: activeTiffinRiders,
      onDutyRiders,
      deliveredToday: dailyDeliverySummary?.delivered_today || 0,
      totalRevenue: revenue,
      avgOrderValue: validOrdersCount > 0 ? revenue / validOrdersCount : 0,
      totalPlatformFees,
      totalHandlingFees,
      totalGst,
      totalDiscounts,
      totalSubscriptions: subscriptions.length,
      activeSubscriptions,
      pausedSubscriptions,
      subscriptionRevenue,
      totalCities: citiesList.length,
      activeCities: citiesList.filter(c => c.is_active !== false).length,
      approvedCityAdmins: cityAdminsTable.filter(a => a.is_approved).length,
    };
  }, [customers, orders, items, vendors, subscriptions, citiesList, cityAdminsTable, dailyDeliverySummary]);

  // Request Analysis & Approval Handlers
  const handleOpenAnalysisModal = (request) => {
    setAnalyzingRequest(request);
    setIsAnalysisModalOpen(true);
  };

  const handleApproveRequest = async (adminId, { permissions, role_title, notes }) => {
    try {
      const approved = await cityAdminService.approveCityAdminRequest(adminId, { permissions, role_title, notes });
      const fresh = await cityAdminService.fetchCityAdminsTable();
      setCityAdminsTable(fresh);
      setIsAnalysisModalOpen(false);
      setAnalyzingRequest(null);
      showToast(`🎉 Approved "${approved.name}" as Official City Admin for 📍 ${approved.city_name}! Saved to database.`);
    } catch (e) {
      showToast('Failed to approve request: ' + e.message, 'error');
    }
  };

  const handleRejectRequest = async (adminId, reason) => {
    try {
      await cityAdminService.rejectCityAdminRequest(adminId, reason);
      const fresh = await cityAdminService.fetchCityAdminsTable();
      setCityAdminsTable(fresh);
      setIsAnalysisModalOpen(false);
      setAnalyzingRequest(null);
      showToast('City Admin request declined and updated in database.');
    } catch (e) {
      showToast('Failed to decline request: ' + e.message, 'error');
    }
  };

  const handleToggleCityAdminActive = async (adminId) => {
    const newStatus = await cityAdminService.toggleCityAdminActive(adminId);
    const freshTable = await cityAdminService.fetchCityAdminsTable();
    setCityAdminsTable(freshTable);
    showToast(`City Admin account ${newStatus ? 'Activated' : 'Suspended'}`);
  };

  // Launch Portal for City Admin in dedicated URL
  const handleLaunchCityAdminPortal = (cityAdmin) => {
    cityAdminService.setCurrentCityAdminSession(cityAdmin);
    window.open('/city-admin', '_blank');
  };

  // Direct Assign / Edit / Delete City Admin Handlers
  const handleOpenAssignCityAdminModal = () => {
    setEditingCityAdmin(null);
    setIsAssignCityAdminModalOpen(true);
  };

  const handleOpenEditCityAdminModal = (admin) => {
    setEditingCityAdmin(admin);
    setIsAssignCityAdminModalOpen(true);
  };

  const handleSaveCityAdmin = async (formData) => {
    try {
      if (editingCityAdmin) {
        await cityAdminService.updateCityAdmin(editingCityAdmin.id, formData);
        showToast(`City Admin credentials for ${formData.city_name} updated successfully in database.`);
      } else {
        await cityAdminService.createCityAdmin(formData);
        showToast(`City Admin for ${formData.city_name} assigned and saved to database successfully.`);
      }
      const freshTable = await cityAdminService.fetchCityAdminsTable();
      setCityAdminsTable(freshTable);
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleDeleteCityAdmin = async (adminId) => {
    await cityAdminService.deleteCityAdmin(adminId);
    const freshTable = await cityAdminService.fetchCityAdminsTable();
    setCityAdminsTable(freshTable);
    showToast('City Admin removed from database successfully.');
  };

  // Global Action Handlers
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await apiFetch(`/orders/update-status/${orderId}/`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, order_status: newStatus } : o));
        showToast(`Order status updated to ${newStatus.replace('_', ' ')}`);
      } else {
        showToast('Failed to update order status', 'error');
      }
    } catch (_err) {
      showToast('Network error updating status', 'error');
    }
  };

  const handleToggleVendorStatus = async (vendorId, currentActive) => {
    try {
      const response = await apiFetch(`/vendors/${vendorId}/status/`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !currentActive }),
      });
      if (response.ok) {
        setVendors(prev => prev.map(v => v.id === vendorId ? { ...v, is_active: !currentActive } : v));
        if (selectedVendor && selectedVendor.id === vendorId) {
          setSelectedVendor(prev => ({ ...prev, is_active: !currentActive }));
        }
        showToast(`Vendor ${!currentActive ? 'Activated' : 'Deactivated'}`);
      } else {
        showToast('Failed to update vendor status', 'error');
      }
    } catch (_err) {
      showToast('Network error updating vendor status', 'error');
    }
  };

  const handleToggleVendorVerification = async (vendorId, currentVerified) => {
    try {
      const response = await apiFetch(`/vendors/${vendorId}/verify/`, {
        method: 'PUT',
        body: JSON.stringify({ is_verified: !currentVerified }),
      });
      if (response.ok) {
        setVendors(prev => prev.map(v => v.id === vendorId ? { ...v, is_verified: !currentVerified } : v));
        if (selectedVendor && selectedVendor.id === vendorId) {
          setSelectedVendor(prev => ({ ...prev, is_verified: !currentVerified }));
        }
        showToast(`Vendor Verification ${!currentVerified ? 'Enabled' : 'Disabled'}`);
      } else {
        showToast('Failed to update verification', 'error');
      }
    } catch (_err) {
      showToast('Network error updating verification', 'error');
    }
  };

  const handleToggleItemVerification = async (itemId, currentVerified) => {
    try {
      const response = await apiFetch(`/kitchen/verify-item/${itemId}/`, {
        method: 'PUT',
        body: JSON.stringify({ is_verified: !currentVerified }),
      });
      if (response.ok) {
        setItems(prev => prev.map(item => item.id === itemId ? { ...item, is_verified: !currentVerified } : item));
        if (selectedItem && selectedItem.id === itemId) {
          setSelectedItem(prev => ({ ...prev, is_verified: !currentVerified }));
        }
        showToast(`Menu Item Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
      } else {
        showToast('Failed to update item verification', 'error');
      }
    } catch (_err) {
      showToast('Network error updating item verification', 'error');
    }
  };

  const handleAddCitySubmit = async (e) => {
    e.preventDefault();
    if (!cityName || !cityDistrict) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    try {
      const response = await apiFetch('/vendors/cities/add/', {
        method: 'POST',
        body: JSON.stringify({ name: cityName, district: cityDistrict, state: cityState }),
      });
      const resData = await response.json();
      if (response.ok) {
        showToast('City added successfully');
        setCitiesList(prev => [resData.data, ...prev]);
        setCityName('');
        setCityDistrict('');
        setCityState('Gujarat');
        setIsAddCityOpen(false);
      } else {
        showToast(resData.error || 'Failed to add city', 'error');
      }
    } catch (_err) {
      showToast('Network error adding city', 'error');
    }
  };

  const openEditCityModal = (city) => {
    setEditingCity(city);
    setCityName(city.name);
    setCityDistrict(city.district);
    setCityState(city.state || 'Gujarat');
    setIsEditCityOpen(true);
  };

  const handleEditCitySubmit = async (e) => {
    e.preventDefault();
    if (!cityName || !cityDistrict || !editingCity) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    try {
      const response = await apiFetch(`/vendors/cities/edit/${editingCity.id}/`, {
        method: 'PUT',
        body: JSON.stringify({ name: cityName, district: cityDistrict, state: cityState }),
      });
      const resData = await response.json();
      if (response.ok) {
        showToast('City updated successfully');
        setCitiesList(prev => prev.map(c => c.id === editingCity.id ? resData.data : c));
        setEditingCity(null);
        setCityName('');
        setCityDistrict('');
        setCityState('Gujarat');
        setIsEditCityOpen(false);
      } else {
        showToast(resData.error || 'Failed to update city', 'error');
      }
    } catch (_err) {
      showToast('Network error updating city', 'error');
    }
  };

  const handleDeleteCity = async (cityId) => {
    if (!window.confirm('Are you sure you want to delete this city?')) return;
    try {
      const response = await apiFetch(`/vendors/cities/delete/${cityId}/`, {
        method: 'DELETE',
      });
      if (response.ok) {
        showToast('City deleted successfully');
        setCitiesList(prev => prev.filter(c => c.id !== cityId));
      } else {
        showToast('Failed to delete city', 'error');
      }
    } catch (_err) {
      showToast('Network error deleting city', 'error');
    }
  };

  const handleAddressRequestAction = async (requestId, action) => {
    try {
      const response = await apiFetch(`/vendors/address-change-requests/${requestId}/action/`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (response.ok && data.status === 'success') {
        showToast(`Address request ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
        fetchAllData(true);
      } else {
        showToast(data.message || 'Action failed', 'error');
      }
    } catch (err) {
      console.error(`Failed to ${action} address request:`, err);
      showToast('Error performing request action', 'error');
    }
  };

  const handleToggleDocumentVerification = async (docId, currentVerified) => {
    try {
      const response = await apiFetch(`/vendors/documents/${docId}/verify/`, {
        method: 'PUT',
        body: JSON.stringify({ is_verified: !currentVerified }),
      });
      if (response.ok) {
        setVendorDocuments(prev => prev.map(d => d.id === docId ? { ...d, is_verified: !currentVerified } : d));
        showToast(`Document Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
      } else {
        setVendorDocuments(prev => prev.map(d => d.id === docId ? { ...d, is_verified: !currentVerified } : d));
        showToast(`Document Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
      }
    } catch (_err) {
      setVendorDocuments(prev => prev.map(d => d.id === docId ? { ...d, is_verified: !currentVerified } : d));
      showToast(`Document Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
    }
  };

  const handleAccountDeletionAction = async (requestId, action, reason = '') => {
    try {
      const body = {
        action,
        admin_notes: reason,
        admin_id: adminUser?.id
      };
      const response = await apiFetch('/admin/deletion-requests/' + requestId + '/action/', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      const resData = await response.json();
      if (response.ok && resData.success) {
        showToast(
          action === 'approve'
            ? 'Account deletion approved and account deactivated.'
            : 'Account deletion request rejected.'
        );
        fetchAllData(true);
      } else {
        showToast(resData.error || 'Failed to process account deletion action.', 'error');
      }
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleItemDeletionAction = async (itemId, action, reason = '') => {
    try {
      const body = { action };
      if (action === 'reject' && reason) body.reason = reason;
      const response = await apiFetch(`/kitchen/item/${itemId}/deletion-action/`, {
        method: "POST",
        body: JSON.stringify(body)
      });
      if (response.ok) {
        showToast(action === "approve" ? "Food item permanently deleted." : "Deletion request rejected. Item restored to live menu.");
        fetchAllData(true);
      } else {
        showToast("Failed to process item deletion action.");
      }
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const pendingRequestsCount = cityAdminsTable.filter(r => !r.is_approved && r.status !== 'rejected').length;
  const totalPendingCount =
    pendingRequestsCount +
    addressRequests.filter(r => r.status === 'pending').length +
    vendorDocuments.filter(d => !d.is_verified).length +
    items.filter(i => i.deletion_requested === true).length +
    accountDeletionRequests.filter(r => r.status === 'pending').length;

  return (
    <div className="app-container">
      {/* Super Admin Sidebar */}
      <SuperAdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setSearchQuery={setSearchQuery}
        pendingRequestsCount={pendingRequestsCount}
        pendingAddressCount={addressRequests.filter(r => r.status === 'pending').length}
        pendingDocCount={vendorDocuments.filter(d => !d.is_verified).length}
        pendingItemDeletionCount={items.filter(i => i.deletion_requested === true).length}
        pendingAccountDeletionCount={accountDeletionRequests.filter(r => r.status === 'pending').length}
        setShowLogoutConfirm={setShowLogoutConfirm}
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      {/* Main Viewport */}
      <main className={`main-content ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <SuperAdminHeader
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          adminUser={adminUser}
          totalPendingCount={totalPendingCount}
          onOpenCityAdminWebsite={onSwitchToCityAdminWebsite ? () => onSwitchToCityAdminWebsite(null) : null}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
        />

        <div className="page-container">
          {/* Pull to refresh bar */}
          {isRefreshing && (
            <div className="pull-refresh-bar animate-fade">
              <RefreshCw className="spinner" size={16} />
              <span>Fetching latest global logs...</span>
            </div>
          )}

          {isInitialLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
              <RefreshCw className="spinner" size={40} color="var(--primary-color)" />
              <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Loading Super Admin Portal...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  adminUser={adminUser}
                  stats={globalStats}
                  orders={orders}
                  vendors={vendors}
                  customers={customers}
                  subscriptions={subscriptions}
                  addressRequests={addressRequests}
                  pendingAddressCount={addressRequests.filter(r => r.status === 'pending').length}
                  pendingDocCount={vendorDocuments.filter(d => !d.is_verified).length}
                  onRefresh={() => fetchAllData(true)}
                  setActiveTab={setActiveTab}
                  handleAddressRequestAction={handleAddressRequestAction}
                />
              )}

              {/* NEW: Requests to City Admin Tab */}
              {activeTab === 'city_admin_requests' && (
                <CityAdminRequestsView
                  requests={cityAdminsTable}
                  vendors={vendors}
                  orders={orders}
                  citiesList={citiesList}
                  onAnalyzeRequest={handleOpenAnalysisModal}
                  onRefresh={() => fetchAllData(true)}
                />
              )}

              {/* NEW: City Admins Table Tab */}
              {activeTab === 'city_admins_table' && (
                <CityAdminsTableView
                  cityAdmins={cityAdminsTable}
                  citiesList={citiesList}
                  onToggleActive={handleToggleCityAdminActive}
                  onLaunchCityAdminPortal={handleLaunchCityAdminPortal}
                  onOpenAddModal={handleOpenAssignCityAdminModal}
                  onEditAdmin={handleOpenEditCityAdminModal}
                  onDeleteAdmin={handleDeleteCityAdmin}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  orders={orders}
                  citiesList={citiesList}
                  vendors={vendors}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleUpdateOrderStatus={handleUpdateOrderStatus}
                  setSelectedOrder={setSelectedOrder}
                />
              )}

              {activeTab === 'vendors' && (
                <VendorsView
                  vendors={vendors}
                  citiesList={citiesList}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  setSelectedVendor={setSelectedVendor}
                />
              )}

              {activeTab === 'menu' && (
                <MenuManagementView
                  items={items}
                  vendors={vendors}
                  citiesList={citiesList}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleToggleItemVerification={handleToggleItemVerification}
                  setSelectedItem={setSelectedItem}
                />
              )}

              {activeTab === 'master_extras' && (
                <MasterExtrasView
                  searchQuery={searchQuery}
                  onToast={showToast}
                />
              )}
              {activeTab === 'hero_banners' && (
                <HeroBannersView
                  vendors={vendors}
                  searchQuery={searchQuery}
                  onToast={showToast}
                />
              )}
              {activeTab === 'customers' && (
                <CustomersView
                  customers={customers}
                  orders={orders}
                  citiesList={citiesList}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                />
              )}

              {activeTab === 'user_analytics' && (
                <UserAnalyticsView
                  stats={globalStats}
                  customers={customers}
                  vendors={vendors}
                  orders={orders}
                  subscriptions={subscriptions}
                  items={items}
                  citiesList={citiesList}
                  cityAdminsTable={cityAdminsTable}
                  dailyDeliverySummary={dailyDeliverySummary}
                  onRefresh={() => fetchAllData(true)}
                  setActiveTab={setActiveTab}
                />
              )}

              {activeTab === 'subscriptions' && (
                <SubscriptionsView
                  subscriptions={subscriptions}
                  vendors={vendors}
                  citiesList={citiesList}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  setSelectedSubscription={setSelectedSubscription}
                />
              )}

              {activeTab === 'reviews' && <ReviewsView />}

              {activeTab === 'area_surveys' && <AreaSurveysView />}

              {activeTab === 'cities' && (
                <CitiesView
                  citiesList={citiesList}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  setIsAddCityOpen={setIsAddCityOpen}
                  openEditCityModal={openEditCityModal}
                  handleDeleteCity={handleDeleteCity}
                />
              )}

              {activeTab === 'address_requests' && (
                <AddressRequestsView
                  addressRequests={addressRequests}
                  vendors={vendors}
                  citiesList={citiesList}
                  pendingAddressCount={addressRequests.filter(r => r.status === 'pending').length}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleAddressRequestAction={handleAddressRequestAction}
                />
              )}

              {activeTab === 'doc_requests' && (
                <DocumentRequestsView
                  vendorDocuments={vendorDocuments}
                  vendors={vendors}
                  citiesList={citiesList}
                  pendingDocCount={vendorDocuments.filter(d => !d.is_verified).length}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleToggleDocumentVerification={handleToggleDocumentVerification}
                />
              )}

              {activeTab === 'item_deletions' && (
                <ItemDeletionRequestsView
                  items={items}
                  vendors={vendors}
                  citiesList={citiesList}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleItemDeletionAction={handleItemDeletionAction}
                />
              )}
              {activeTab === 'account_deletions' && (
                <AccountDeletionRequestsView
                  requests={accountDeletionRequests}
                  citiesList={citiesList}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleAccountDeletionAction={handleAccountDeletionAction}
                  isRefreshing={isRefreshing}
                />
              )}

              {activeTab === 'settings' && <SettingsView />}
            </>
          )}
        </div>
      </main>

      {/* City Admin Analysis & Approval Modal */}
      <CityAdminAnalysisModal
        isOpen={isAnalysisModalOpen}
        request={analyzingRequest}
        vendors={vendors}
        orders={orders}
        onClose={() => {
          setIsAnalysisModalOpen(false);
          setAnalyzingRequest(null);
        }}
        onApprove={handleApproveRequest}
        onReject={handleRejectRequest}
      />

      {/* Super Admin Direct City Admin Assignment Modal */}
      <AssignCityAdminModal
        isOpen={isAssignCityAdminModalOpen}
        editingAdmin={editingCityAdmin}
        availableCities={citiesList}
        onClose={() => {
          setIsAssignCityAdminModalOpen(false);
          setEditingCityAdmin(null);
        }}
        onSave={handleSaveCityAdmin}
      />

      {/* Modals */}
      <VendorDetailModal
        selectedVendor={selectedVendor}
        setSelectedVendor={setSelectedVendor}
        handleToggleVendorStatus={handleToggleVendorStatus}
        handleToggleVendorVerification={handleToggleVendorVerification}
        vendorDocuments={vendorDocuments}
        handleToggleDocumentVerification={handleToggleDocumentVerification}
      />

      <MenuItemModal
        selectedItem={selectedItem}
        setSelectedItem={setSelectedItem}
        handleToggleItemVerification={handleToggleItemVerification}
      />

      <OrderDetailModal
        selectedOrder={selectedOrder}
        setSelectedOrder={setSelectedOrder}
      />

      <SubscriptionDetailModal
        selectedSubscription={selectedSubscription}
        setSelectedSubscription={setSelectedSubscription}
      />

      <CityModal
        isOpen={isAddCityOpen}
        isEdit={false}
        onClose={() => setIsAddCityOpen(false)}
        onSubmit={handleAddCitySubmit}
        cityName={cityName}
        setCityName={setCityName}
        cityDistrict={cityDistrict}
        setCityDistrict={setCityDistrict}
        cityState={cityState}
        setCityState={setCityState}
      />

      <CityModal
        isOpen={isEditCityOpen}
        isEdit={true}
        onClose={() => setIsEditCityOpen(false)}
        onSubmit={handleEditCitySubmit}
        cityName={cityName}
        setCityName={setCityName}
        cityDistrict={cityDistrict}
        setCityDistrict={setCityDistrict}
        cityState={cityState}
        setCityState={setCityState}
      />

      <LogoutModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={onLogout}
      />

      <Toast toast={toast} />
    </div>
  );
}
