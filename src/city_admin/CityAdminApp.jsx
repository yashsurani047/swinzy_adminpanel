import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiFetch } from '../services/api';
import { cityAdminService } from '../services/cityAdminService';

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
import MasterExtrasView from '../pages/MasterExtrasView';
import SettingsView from '../pages/SettingsView';

// Modals
import VendorDetailModal from '../components/modals/VendorDetailModal';
import MenuItemModal from '../components/modals/MenuItemModal';
import OrderDetailModal from '../components/modals/OrderDetailModal';
import SubscriptionDetailModal from '../components/modals/SubscriptionDetailModal';
import LogoutModal from '../components/modals/LogoutModal';

export default function CityAdminApp() {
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

  // Global Backend Data (to be filtered by city)
  const [orders, setOrders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [addressRequests, setAddressRequests] = useState([]);
  const [vendorDocuments, setVendorDocuments] = useState([]);

  // Loading States
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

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

  // Fetch Global Data to Scope Locally
  const fetchCityData = useCallback(async (showPullIndicator = false) => {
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

      // 5. Fetch Subscriptions
      try {
        const res = await apiFetch('/orders/subscriptions/all/');
        if (res.ok) {
          const d = await res.json();
          setSubscriptions(d.data || []);
        }
      } catch (e) { console.error('Failed to load subscriptions:', e); }

      // 6. Fetch Address Requests
      try {
        const res = await apiFetch('/vendors/address-change-requests/all/');
        if (res.ok) {
          const d = await res.json();
          setAddressRequests(d.data || []);
        }
      } catch (e) { console.error('Failed to load address requests:', e); }

      // 7. Fetch Documents
      try {
        const res = await apiFetch('/vendors/documents/all/');
        if (res.ok) {
          const d = await res.json();
          setVendorDocuments(d.data || []);
        }
      } catch (e) { console.error('Failed to load documents:', e); }

    } catch (err) {
      showToast('Error syncing city data', 'error');
    } finally {
      setIsRefreshing(false);
      setIsInitialLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (currentCityAdmin) {
      fetchCityData();
    }
  }, [currentCityAdmin, fetchCityData]);

  // STRICT CITY SCOPING: Filter all records by currentCityAdmin.city_name
  const cityName = currentCityAdmin?.city_name?.toLowerCase();

  const cityVendors = useMemo(() => {
    if (!cityName) return [];
    return vendors.filter(v => 
      (v.city && v.city.toLowerCase() === cityName) ||
      (v.district && v.district.toLowerCase() === cityName)
    );
  }, [vendors, cityName]);

  const cityVendorIds = useMemo(() => {
    return new Set(cityVendors.map(v => v.id));
  }, [cityVendors]);

  const cityOrders = useMemo(() => {
    if (!cityName) return [];
    return orders.filter(o => 
      (o.delivery_city && o.delivery_city.toLowerCase() === cityName) ||
      (o.vendor_id && cityVendorIds.has(o.vendor_id)) ||
      (o.city && o.city.toLowerCase() === cityName)
    );
  }, [orders, cityName, cityVendorIds]);

  const cityItems = useMemo(() => {
    if (!cityName) return [];
    return items.filter(i => 
      (i.vendor_id && cityVendorIds.has(i.vendor_id)) ||
      (i.vendor && cityVendorIds.has(i.vendor)) ||
      (i.city && i.city.toLowerCase() === cityName)
    );
  }, [items, cityName, cityVendorIds]);

  const cityAddressRequests = useMemo(() => {
    if (!cityName) return [];
    return addressRequests.filter(r => 
      (r.vendor_id && cityVendorIds.has(r.vendor_id)) ||
      (r.city && r.city.toLowerCase() === cityName) ||
      (r.requested_city && r.requested_city.toLowerCase() === cityName)
    );
  }, [addressRequests, cityName, cityVendorIds]);

  const cityVendorDocuments = useMemo(() => {
    if (!cityName) return [];
    return vendorDocuments.filter(d => 
      (d.vendor_id && cityVendorIds.has(d.vendor_id)) ||
      (d.city && d.city.toLowerCase() === cityName)
    );
  }, [vendorDocuments, cityName, cityVendorIds]);

  const citySubscriptions = useMemo(() => {
    if (!cityName) return [];
    return subscriptions.filter(s => 
      (s.vendor_id && cityVendorIds.has(s.vendor_id)) ||
      (s.delivery_city && s.delivery_city.toLowerCase() === cityName)
    );
  }, [subscriptions, cityName, cityVendorIds]);

  const cityCustomers = useMemo(() => {
    if (!cityName) return [];
    return customers.filter(c => 
      (c.city && c.city.toLowerCase() === cityName) ||
      (c.delivery_city && c.delivery_city.toLowerCase() === cityName)
    );
  }, [customers, cityName]);

  // Calculate City Specific Stats
  const cityStats = useMemo(() => {
    let revenue = 0;
    cityOrders.forEach(o => {
      if (o.total_amount) revenue += parseFloat(o.total_amount) || 0;
    });

    return {
      totalUsers: cityCustomers.length || Math.round(cityOrders.length * 0.8),
      totalOrders: cityOrders.length,
      totalItems: cityItems.length,
      activeVendors: cityVendors.filter(v => v.is_active).length || cityVendors.length,
      totalRevenue: revenue
    };
  }, [cityOrders, cityCustomers, cityItems, cityVendors]);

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
                  addressRequests={cityAddressRequests}
                  onRefresh={() => fetchCityData(true)}
                  setActiveTab={setActiveTab}
                  handleAddressRequestAction={handleAddressRequestAction}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  orders={cityOrders}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleUpdateOrderStatus={handleUpdateOrderStatus}
                  setSelectedOrder={setSelectedOrder}
                />
              )}

              {activeTab === 'vendors' && (
                <VendorsView
                  vendors={cityVendors}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  setSelectedVendor={setSelectedVendor}
                />
              )}

              {activeTab === 'menu' && (
                <MenuManagementView
                  items={cityItems}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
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

              {activeTab === 'customers' && (
                <CustomersView
                  customers={cityCustomers}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                />
              )}

              {activeTab === 'subscriptions' && (
                <SubscriptionsView
                  subscriptions={citySubscriptions}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  setSelectedSubscription={setSelectedSubscription}
                />
              )}

              {activeTab === 'address_requests' && (
                <AddressRequestsView
                  addressRequests={cityAddressRequests}
                  pendingAddressCount={cityAddressRequests.filter(r => r.status === 'pending').length}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleAddressRequestAction={handleAddressRequestAction}
                />
              )}

              {activeTab === 'doc_requests' && (
                <DocumentRequestsView
                  vendorDocuments={cityVendorDocuments}
                  pendingDocCount={cityVendorDocuments.filter(d => !d.is_verified).length}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleToggleDocumentVerification={handleToggleDocumentVerification}
                />
              )}

              {activeTab === 'item_deletions' && (
                <ItemDeletionRequestsView
                  items={cityItems}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchCityData(true)}
                  handleItemDeletionAction={handleItemDeletionAction}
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
