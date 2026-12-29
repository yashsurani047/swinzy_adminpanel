import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiFetch } from '../services/api';
import { cityAdminService } from '../services/cityAdminService';
import { computePlatformStats } from '../utils/analyticsUtils';
import { readPortalCache, clearPortalCache, loadPortalSlicesInParallel } from '../services/portalCache';

// Layout & UI
import CityAdminSidebar from './components/CityAdminSidebar';
import CityAdminHeader from './components/CityAdminHeader';
import Toast from '../components/ui/Toast';

// Auth Pages
import CityAdminLogin from './CityAdminLogin';
import CityAdminRegister from './CityAdminRegister';

// City-Scoped Pages
import CityAdminDashboard from './pages/CityAdminDashboard';
import OrdersView from '../pages/OrdersView';
import VendorsView from '../pages/VendorsView';
import MenuManagementView from '../pages/MenuManagementView';
import CustomersView from '../pages/CustomersView';
import SubscriptionsView from '../pages/SubscriptionsView';
import AddressRequestsView from '../pages/AddressRequestsView';
import DocumentRequestsView from '../pages/DocumentRequestsView';
import ItemDeletionRequestsView from '../pages/ItemDeletionRequestsView';
import AccountDeletionRequestsView from '../pages/AccountDeletionRequestsView';
import SettingsView from '../pages/SettingsView';
import UserAnalyticsView from '../pages/UserAnalyticsView';
import HelpSupportView from '../pages/HelpSupportView';

// Modals
import VendorDetailModal from '../components/modals/VendorDetailModal';
import MenuItemModal from '../components/modals/MenuItemModal';
import OrderDetailModal from '../components/modals/OrderDetailModal';
import SubscriptionDetailModal from '../components/modals/SubscriptionDetailModal';
import LogoutModal from '../components/modals/LogoutModal';

export default function CityAdminApp({ onSwitchToHelpDeskWebsite = null }) {
  // City Admin Auth State
  const [currentCityAdmin, setCurrentCityAdmin] = useState(
    () => cityAdminService.getCurrentCityAdminSession()
  );
  const [authView, setAuthView] = useState('login'); // 'login' | 'register'

  // Layout State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const cacheKey = currentCityAdmin?.city_name
    ? `city_admin_${currentCityAdmin.city_name.trim().toLowerCase()}`
    : null;
  const initialCache = useMemo(() => readPortalCache(cacheKey), [cacheKey]);

  // Global Backend Data (to be filtered by city)
  const [orders, setOrders] = useState(() => initialCache?.orders || []);
  const [vendors, setVendors] = useState(() => initialCache?.vendors || []);
  const [items, setItems] = useState(() => initialCache?.items || []);
  const [customers, setCustomers] = useState(() => initialCache?.customers || []);
  const [subscriptions, setSubscriptions] = useState(() => initialCache?.subscriptions || []);
  const [addressRequests, setAddressRequests] = useState(() => initialCache?.addressRequests || []);
  const [vendorDocuments, setVendorDocuments] = useState(() => initialCache?.vendorDocuments || []);
  const [accountDeletionRequests, setAccountDeletionRequests] = useState(() => initialCache?.accountDeletionRequests || []);
  const [dailyDeliverySummary, setDailyDeliverySummary] = useState(() => initialCache?.dailyDeliverySummary || null);
  const [helpDeskData, setHelpDeskData] = useState(() => initialCache?.helpDeskData || null);

  // Loading States
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(() => !initialCache);

  // Modals State
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Toast Helper
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Fetch Global Data Concurrently to Scope Locally
  const fetchCityData = useCallback(async (showPullIndicator = false) => {
    const activeCityName = currentCityAdmin?.city_name?.trim();
    const activeCacheKey = activeCityName
      ? `city_admin_${activeCityName.toLowerCase()}`
      : 'city_admin_default';
    const hasCachedData = Boolean(readPortalCache(activeCacheKey));

    if (showPullIndicator || hasCachedData) {
      setIsRefreshing(true);
    } else {
      setIsInitialLoading(true);
    }

    const cityParam = activeCityName ? `?city=${encodeURIComponent(activeCityName)}` : '';

    try {
      await loadPortalSlicesInParallel({
        cacheKey: activeCacheKey,
        onFirstDataReady: () => setIsInitialLoading(false),
        onAllFailed: () => showToast('Error syncing city data', 'error'),
        slices: [
          { key: 'customers', endpoint: '/users/list/', priority: true, onSuccess: setCustomers },
          { key: 'orders', endpoint: '/orders/my-orders/', priority: true, onSuccess: setOrders },
          { key: 'items', endpoint: '/kitchen/all-items/', priority: true, onSuccess: setItems },
          { key: 'vendors', endpoint: '/vendors/', priority: true, onSuccess: setVendors },
          { key: 'subscriptions', endpoint: '/orders/subscriptions/all/', onSuccess: setSubscriptions },
          { key: 'addressRequests', endpoint: '/vendors/address-change-requests/all/', onSuccess: setAddressRequests },
          { key: 'vendorDocuments', endpoint: '/vendors/documents/all/', onSuccess: setVendorDocuments },
          { key: 'accountDeletionRequests', endpoint: `/admin/deletion-requests/${cityParam}`, onSuccess: setAccountDeletionRequests },
          {
            key: 'dailyDeliverySummary',
            endpoint: '/orders/daily-delivery/today-summary/',
            extract: (d) => (d && d.status === 'success' ? d : null),
            onSuccess: (summary) => {
              if (summary) setDailyDeliverySummary(summary);
            },
          },
          {
            key: 'helpDeskData',
            endpoint: activeCityName
              ? `/events/help-desk/?range=7d&city=${encodeURIComponent(activeCityName)}`
              : '/events/help-desk/?range=7d',
            extract: (d) => (d && d.status === 'success' ? d : null),
            onSuccess: (hd) => {
              if (hd) setHelpDeskData(hd);
            },
          },
        ],
      });
    } finally {
      setIsRefreshing(false);
      setIsInitialLoading(false);
    }
  }, [currentCityAdmin?.city_name, showToast]);

  useEffect(() => {
    if (currentCityAdmin) {
      fetchCityData();
    }
  }, [currentCityAdmin, fetchCityData]);

  // STRICT CITY SCOPING: Filter all records by currentCityAdmin.city_name
  const cityName = currentCityAdmin?.city_name?.trim().toLowerCase();

  const cityVendors = useMemo(() => {
    if (!cityName) return [];
    return vendors.filter(v =>
      (v.city && v.city.trim().toLowerCase() === cityName) ||
      (v.district && v.district.trim().toLowerCase() === cityName) ||
      (v.address && v.address.toLowerCase().includes(cityName))
    );
  }, [vendors, cityName]);

  const cityVendorIds = useMemo(() => {
    const ids = new Set();
    cityVendors.forEach(v => {
      if (v.id !== undefined && v.id !== null) {
        ids.add(v.id);
        ids.add(String(v.id));
      }
    });
    return ids;
  }, [cityVendors]);

  const cityOrders = useMemo(() => {
    if (!cityName) return [];
    return orders.filter(o =>
      (o.delivery_city && o.delivery_city.trim().toLowerCase() === cityName) ||
      (o.city && o.city.trim().toLowerCase() === cityName) ||
      (o.kitchen && cityVendorIds.has(o.kitchen)) ||
      (o.kitchen && cityVendorIds.has(String(o.kitchen))) ||
      (o.vendor_id && cityVendorIds.has(o.vendor_id)) ||
      (o.vendor_id && cityVendorIds.has(String(o.vendor_id))) ||
      (o.vendor && cityVendorIds.has(o.vendor)) ||
      (o.vendor && cityVendorIds.has(String(o.vendor))) ||
      (o.delivery_address && o.delivery_address.toLowerCase().includes(cityName))
    );
  }, [orders, cityName, cityVendorIds]);

  const cityItems = useMemo(() => {
    if (!cityName) return [];
    return items.filter(i =>
      (i.vendor_id && cityVendorIds.has(i.vendor_id)) ||
      (i.vendor_id && cityVendorIds.has(String(i.vendor_id))) ||
      (i.vendor && cityVendorIds.has(i.vendor)) ||
      (i.vendor && cityVendorIds.has(String(i.vendor))) ||
      (i.vendor && typeof i.vendor === 'object' && cityVendorIds.has(i.vendor.id)) ||
      (i.city && i.city.trim().toLowerCase() === cityName)
    );
  }, [items, cityName, cityVendorIds]);

  const cityAddressRequests = useMemo(() => {
    if (!cityName) return [];
    return addressRequests.filter(r =>
      (r.vendor_id && cityVendorIds.has(r.vendor_id)) ||
      (r.vendor_id && cityVendorIds.has(String(r.vendor_id))) ||
      (r.city && r.city.trim().toLowerCase() === cityName) ||
      (r.requested_city && r.requested_city.trim().toLowerCase() === cityName)
    );
  }, [addressRequests, cityName, cityVendorIds]);

  const cityVendorDocuments = useMemo(() => {
    if (!cityName) return [];
    return vendorDocuments.filter(d =>
      (d.vendor_id && cityVendorIds.has(d.vendor_id)) ||
      (d.vendor_id && cityVendorIds.has(String(d.vendor_id))) ||
      (d.city && d.city.trim().toLowerCase() === cityName)
    );
  }, [vendorDocuments, cityName, cityVendorIds]);

  const citySubscriptions = useMemo(() => {
    if (!cityName) return [];
    return subscriptions.filter(s =>
      (s.kitchen_id && cityVendorIds.has(s.kitchen_id)) ||
      (s.kitchen_id && cityVendorIds.has(String(s.kitchen_id))) ||
      (s.vendor_id && cityVendorIds.has(s.vendor_id)) ||
      (s.vendor_id && cityVendorIds.has(String(s.vendor_id))) ||
      (s.delivery_city && s.delivery_city.trim().toLowerCase() === cityName)
    );
  }, [subscriptions, cityName, cityVendorIds]);

  // Identify customers who belong to this city or have ordered from this city's kitchens
  const cityCustomerUserIds = useMemo(() => {
    const ids = new Set();
    cityOrders.forEach(o => {
      if (o.user) { ids.add(o.user); ids.add(String(o.user)); }
      if (o.user_id) { ids.add(o.user_id); ids.add(String(o.user_id)); }
    });
    citySubscriptions.forEach(s => {
      if (s.user_id) { ids.add(s.user_id); ids.add(String(s.user_id)); }
    });
    return ids;
  }, [cityOrders, citySubscriptions]);

  const cityCustomers = useMemo(() => {
    if (!cityName) return [];
    return customers
      .filter(c =>
        cityCustomerUserIds.has(c.id) ||
        cityCustomerUserIds.has(String(c.id)) ||
        (c.city && c.city.trim().toLowerCase() === cityName) ||
        (c.delivery_city && c.delivery_city.trim().toLowerCase() === cityName) ||
        (c.address && c.address.toLowerCase().includes(cityName))
      )
      .map(c => {
        const userOrders = cityOrders.filter(o => o.user === c.id || o.user_id === c.id || String(o.user) === String(c.id));
        const userSubs = citySubscriptions.filter(s => s.user_id === c.id || String(s.user_id) === String(c.id));
        const citySpent = userOrders.reduce((sum, o) => sum + (parseFloat(o.total_amount) || 0), 0);
        return {
          ...c,
          city: currentCityAdmin?.city_name || c.city,
          total_spent: citySpent > 0 ? citySpent : (c.total_spent || 0),
          orders_count: userOrders.length > 0 ? userOrders.length : (c.orders_count || 0),
          subscriptions_count: userSubs.length > 0 ? userSubs.length : (c.subscriptions_count || 0)
        };
      });
  }, [customers, cityName, cityCustomerUserIds, cityOrders, citySubscriptions, currentCityAdmin]);

  // Calculate City Specific Stats (including Vendors, Consumers, Riders & 13% Portal Commission)
  const cityStats = useMemo(() => computePlatformStats({
    customers: cityCustomers,
    vendors: cityVendors,
    orders: cityOrders,
    items: cityItems,
    subscriptions: citySubscriptions,
    dailyDeliverySummary,
  }), [cityCustomers, cityVendors, cityOrders, cityItems, citySubscriptions, dailyDeliverySummary]);

  // Permission Check Helper
  const checkAuthority = (permId, actionName) => {
    if (!currentCityAdmin?.permissions?.includes(permId)) {
      showToast(`Unauthorized: Your City Admin account lacks "${actionName}" permission. Contact Super Admin.`, 'error');
      return false;
    }
    return true;
  };

  // Action Handlers
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    if (!checkAuthority('can_manage_orders', 'Manage Orders')) return;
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
    if (!checkAuthority('can_manage_vendors', 'Manage Kitchens')) return;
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
        showToast(`Kitchen ${!currentActive ? 'Activated' : 'Deactivated'}`);
      } else {
        showToast('Failed to update vendor status', 'error');
      }
    } catch (_err) {
      showToast('Network error updating vendor status', 'error');
    }
  };

  const handleToggleVendorVerification = async (vendorId, currentVerified) => {
    if (!checkAuthority('can_verify_vendors', 'Verify Kitchens')) return;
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
        showToast(`Kitchen Verification ${!currentVerified ? 'Enabled' : 'Disabled'}`);
      } else {
        showToast('Failed to update verification', 'error');
      }
    } catch (_err) {
      showToast('Network error updating verification', 'error');
    }
  };

  const handleToggleItemVerification = async (itemId, currentVerified) => {
    if (!checkAuthority('can_manage_menu', 'Menu Item Verification')) return;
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
        showToast(`Dish Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
      } else {
        showToast('Failed to update item verification', 'error');
      }
    } catch (_err) {
      showToast('Network error updating item verification', 'error');
    }
  };

  const handleAddressRequestAction = async (requestId, action) => {
    if (!checkAuthority('can_manage_address_requests', 'Address Requests')) return;
    try {
      const response = await apiFetch(`/vendors/address-change-requests/${requestId}/action/`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (response.ok && data.status === 'success') {
        showToast(`Address request ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
        fetchCityData(true);
      } else {
        showToast(data.message || 'Action failed', 'error');
      }
    } catch (err) {
      console.error(`Failed to ${action} address request:`, err);
      showToast('Error performing request action', 'error');
    }
  };

  const handleToggleDocumentVerification = async (docId, currentVerified) => {
    if (!checkAuthority('can_manage_documents', 'Document KYC Verification')) return;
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

  const cityAccountDeletionRequests = useMemo(() => {
    if (!cityName) return accountDeletionRequests;
    return accountDeletionRequests.filter(r => (r.city || '').toLowerCase() === cityName);
  }, [accountDeletionRequests, cityName]);

  const pendingAccountDeletionCount = useMemo(() => {
    return cityAccountDeletionRequests.filter(r => r.status === 'pending').length;
  }, [cityAccountDeletionRequests]);

  const handleAccountDeletionAction = async (requestId, action, reason = '') => {
    try {
      const body = {
        action,
        admin_notes: reason,
        admin_id: currentCityAdmin?.id
      };
      const response = await apiFetch('/admin/deletion-requests/' + requestId + '/action/', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      const resData = await response.json();
      if (response.ok && resData.success) {
        showToast(
          action === 'approve'
            ? 'Account deletion approved. Account deactivated.'
            : 'Account deletion request rejected.'
        );
        fetchCityData(true);
      } else {
        showToast(resData.error || 'Failed to process account deletion.', 'error');
      }
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const handleItemDeletionAction = async (itemId, action, reason = '') => {
    if (!checkAuthority('can_manage_item_deletions', 'Item Deletion Requests')) return;
    try {
      const body = { action };
      if (action === 'reject' && reason) body.reason = reason;
      const response = await apiFetch(`/kitchen/item/${itemId}/deletion-action/`, {
        method: "POST",
        body: JSON.stringify(body)
      });
      if (response.ok) {
        showToast(action === "approve" ? "Dish permanently deleted." : "Deletion request rejected. Dish restored to menu.");
        fetchCityData(true);
      } else {
        showToast("Failed to process item deletion action.");
      }
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleLogout = () => {
    clearPortalCache(cacheKey);
    cityAdminService.setCurrentCityAdminSession(null);
    setCurrentCityAdmin(null);
    setShowLogoutConfirm(false);
    showToast('Logged out of City Admin Portal');
  };

  // If not logged in, render City Admin Auth
  if (!currentCityAdmin) {
    if (authView === 'register') {
      return (
        <CityAdminRegister
          onBackToLogin={() => setAuthView('login')}
          onRequestSubmitted={() => showToast('Application sent to Super Admin!')}
        />
      );
    }

    return (
      <CityAdminLogin
        onLoginSuccess={(adminData) => {
          setCurrentCityAdmin(adminData);
          showToast(`Welcome to ${adminData.city_name} City Admin Portal!`);
        }}
        onGoToRegister={() => setAuthView('register')}
      />
    );
  }

  return (
    <div className="app-container">
      {/* City Admin Sidebar */}
      <CityAdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setSearchQuery={setSearchQuery}
        currentCityAdmin={currentCityAdmin}
        pendingAddressCount={cityAddressRequests.filter(r => r.status === 'pending').length}
        pendingDocCount={cityVendorDocuments.filter(d => !d.is_verified).length}
        pendingItemDeletionCount={cityItems.filter(i => i.deletion_requested === true).length}
        pendingAccountDeletionCount={pendingAccountDeletionCount}
        helpSupportBadgeCount={
          (helpDeskData?.summary?.payment_helpdesk_count || 0) +
          (helpDeskData?.summary?.open_bug_reports_count || 0)
        }
        setShowLogoutConfirm={setShowLogoutConfirm}
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      {/* Main City Admin Viewport */}
      <main className={`main-content ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <CityAdminHeader
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenHelpDeskWebsite={onSwitchToHelpDeskWebsite}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          currentCityAdmin={currentCityAdmin}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
        />

        <div className="page-container">
          {/* Pull to refresh bar */}
          {isRefreshing && (
            <div className="pull-refresh-bar animate-fade">
              <RefreshCw className="spinner" size={16} />
              <span>Fetching latest {currentCityAdmin.city_name} logs...</span>
            </div>
          )}

          {isInitialLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
              <RefreshCw className="spinner" size={40} color="#ea580c" />
              <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Loading {currentCityAdmin.city_name} City Dashboard...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <CityAdminDashboard
                  currentCityAdmin={currentCityAdmin}
                  stats={cityStats}
                  orders={cityOrders}
                  vendors={cityVendors}
                  customers={cityCustomers}
                  addressRequests={cityAddressRequests}
                  onRefresh={() => fetchCityData(true)}
                  setActiveTab={setActiveTab}
                  handleAddressRequestAction={handleAddressRequestAction}
                />
              )}

              {activeTab === 'user_analytics' && (
                <UserAnalyticsView
                  stats={cityStats}
                  customers={cityCustomers}
                  vendors={cityVendors}
                  orders={cityOrders}
                  subscriptions={citySubscriptions}
                  dailyDeliverySummary={dailyDeliverySummary}
                  onRefresh={() => fetchCityData(true)}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  orders={cityOrders}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleUpdateOrderStatus={handleUpdateOrderStatus}
                  setSelectedOrder={setSelectedOrder}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'vendors' && (
                <VendorsView
                  vendors={cityVendors}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  setSelectedVendor={setSelectedVendor}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'menu' && (
                <MenuManagementView
                  items={cityItems}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleToggleItemVerification={handleToggleItemVerification}
                  setSelectedItem={setSelectedItem}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'customers' && (
                <CustomersView
                  customers={cityCustomers}
                  orders={cityOrders}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'subscriptions' && (
                <SubscriptionsView
                  subscriptions={citySubscriptions}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  setSelectedSubscription={setSelectedSubscription}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'address_requests' && (
                <AddressRequestsView
                  addressRequests={cityAddressRequests}
                  pendingAddressCount={cityAddressRequests.filter(r => r.status === 'pending').length}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleAddressRequestAction={handleAddressRequestAction}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'doc_requests' && (
                <DocumentRequestsView
                  vendorDocuments={cityVendorDocuments}
                  pendingDocCount={cityVendorDocuments.filter(d => !d.is_verified).length}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleToggleDocumentVerification={handleToggleDocumentVerification}
                  cityScope={currentCityAdmin.city_name}
                />
              )}

              {activeTab === 'item_deletions' && (
                <ItemDeletionRequestsView
                  items={cityItems}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleItemDeletionAction={handleItemDeletionAction}
                  cityScope={currentCityAdmin.city_name}
                />
              )}
              {activeTab === 'account_deletions' && (
                <AccountDeletionRequestsView
                  requests={cityAccountDeletionRequests}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleAccountDeletionAction={handleAccountDeletionAction}
                  cityScope={currentCityAdmin.city_name}
                  isRefreshing={isRefreshing}
                />
              )}

              {activeTab === 'help_support' && (
                <HelpSupportView
                  cityScope={currentCityAdmin?.city_name || null}
                  initialSummary={helpDeskData}
                  onSummaryChange={(summary) =>
                    setHelpDeskData((prev) => ({ ...(prev || {}), summary }))
                  }
                  onOpenStandaloneHelpDesk={
                    onSwitchToHelpDeskWebsite ||
                    (() => setActiveTab('help_support'))
                  }
                />
              )}

              {activeTab === 'settings' && <SettingsView />}
            </>
          )}
        </div>
      </main>

      {/* Modals */}
      <VendorDetailModal
        selectedVendor={selectedVendor}
        setSelectedVendor={setSelectedVendor}
        handleToggleVendorStatus={handleToggleVendorStatus}
        handleToggleVendorVerification={handleToggleVendorVerification}
        vendorDocuments={cityVendorDocuments}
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

      <LogoutModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
      />

      <Toast toast={toast} />
    </div>
  );
}
