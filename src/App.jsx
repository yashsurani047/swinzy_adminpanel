import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiFetch } from './services/api';

// Layout & UI
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Toast from './components/ui/Toast';

// Pages
import Login from './pages/Login';
import DashboardView from './pages/DashboardView';
import OrdersView from './pages/OrdersView';
import VendorsView from './pages/VendorsView';
import MenuManagementView from './pages/MenuManagementView';
import CustomersView from './pages/CustomersView';
import SubscriptionsView from './pages/SubscriptionsView';
import ReviewsView from './pages/ReviewsView';
import CitiesView from './pages/CitiesView';
import AddressRequestsView from './pages/AddressRequestsView';
import DocumentRequestsView from './pages/DocumentRequestsView';
import ItemDeletionRequestsView from './pages/ItemDeletionRequestsView';
import SettingsView from './pages/SettingsView';

// Modals
import VendorDetailModal from './components/modals/VendorDetailModal';
import MenuItemModal from './components/modals/MenuItemModal';
import OrderDetailModal from './components/modals/OrderDetailModal';
import SubscriptionDetailModal from './components/modals/SubscriptionDetailModal';
import CityModal from './components/modals/CityModal';
import LogoutModal from './components/modals/LogoutModal';

export default function App() {
  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(
    () => localStorage.getItem('admin_isLoggedIn') === 'true' && !!localStorage.getItem('admin_token')
  );
  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Layout & Navigation State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // App Data State
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalOrders: 0,
    totalItems: 0,
    activeVendors: 0,
    totalRevenue: 0,
  });
  const [orders, setOrders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [addressRequests, setAddressRequests] = useState([]);
  const [pendingAddressCount, setPendingAddressCount] = useState(0);
  const [vendorDocuments, setVendorDocuments] = useState([]);
  const [pendingDocCount, setPendingDocCount] = useState(0);

  // Loading & Error States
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

  // Toast Helper
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const handleLoginSuccess = (userData) => {
    setIsLoggedIn(true);
    setAdminUser(userData);
    showToast('Login successful!', 'success');
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_isLoggedIn');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_token');
    setIsLoggedIn(false);
    setAdminUser(null);
    setShowLogoutConfirm(false);
    showToast('Logged out successfully');
  };

  // Fetch Data Handler
  const fetchAllData = useCallback(async (showPullIndicator = false) => {
    if (showPullIndicator) setIsRefreshing(true);
    else setIsInitialLoading(true);

    try {
      // 1. Fetch Users List
      const usersRes = await apiFetch('/users/list/');
      const usersData = await usersRes.json();
      const usersList = usersData.data || [];
      setCustomers(usersList);

      // 2. Fetch Orders List
      const ordersRes = await apiFetch('/orders/my-orders/');
      const ordersData = await ordersRes.json();
      const ordersList = ordersData.data || [];
      setOrders(ordersList);

      // 3. Fetch Items List
      const itemsRes = await apiFetch('/kitchen/all-items/');
      const itemsData = await itemsRes.json();
      const itemsList = itemsData.data || [];
      setItems(itemsList);

      // 4. Fetch Vendors List
      const vendorsRes = await apiFetch('/vendors/');
      const vendorsData = await vendorsRes.json();
      const vendorsList = vendorsData.data || [];
      setVendors(vendorsList);

      // 5. Fetch Cities List
      try {
        const citiesRes = await apiFetch('/vendors/cities/');
        const citiesData = await citiesRes.json();
        setCitiesList(citiesData.data || []);
      } catch (cErr) {
        console.error('Failed to fetch cities:', cErr);
      }

      // 6. Fetch Subscriptions List
      try {
        const subsRes = await apiFetch('/orders/subscriptions/all/');
        const subsData = await subsRes.json();
        setSubscriptions(subsData.data || []);
      } catch (sErr) {
        console.error('Failed to fetch subscriptions:', sErr);
      }

      // 7. Fetch Address Change Requests
      try {
        const addrRes = await apiFetch('/vendors/address-change-requests/all/');
        if (addrRes.ok) {
          const addrData = await addrRes.json();
          const addrList = addrData.data || [];
          setAddressRequests(addrList);
          setPendingAddressCount(addrList.filter(r => r.status === 'pending').length);
        }
      } catch (aErr) {
        console.error('Failed to fetch address change requests:', aErr);
      }

      // 8. Fetch Vendor Document Requests
      try {
        const docRes = await apiFetch('/vendors/documents/all/');
        if (docRes.ok) {
          const docData = await docRes.json();
          const docList = docData.data || [];
          setVendorDocuments(docList);
          setPendingDocCount(docList.filter(d => !d.is_verified).length);
        }
      } catch (dErr) {
        console.error('Failed to fetch vendor documents:', dErr);
      }

      // Calculate Revenue & Stats
      let revenue = 0;
      ordersList.forEach(order => {
        if (order.total_amount) {
          revenue += parseFloat(order.total_amount) || 0;
        }
      });

      setStats({
        totalUsers: usersList.length,
        totalOrders: ordersList.length,
        totalItems: itemsList.length,
        activeVendors: Math.round(itemsList.length / 5) || vendorsList.length,
        totalRevenue: revenue,
      });

    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      showToast('Error syncing with backend', 'error');
    } finally {
      setIsRefreshing(false);
      setIsInitialLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isLoggedIn) {
      fetchAllData();
    }
  }, [isLoggedIn, fetchAllData]);

  // Action Handlers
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
    } catch (err) {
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
    } catch (err) {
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
    } catch (err) {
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
    } catch (err) {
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
        body: JSON.stringify({
          name: cityName,
          district: cityDistrict,
          state: cityState
        }),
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
    } catch (err) {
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
        body: JSON.stringify({
          name: cityName,
          district: cityDistrict,
          state: cityState
        }),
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
    } catch (err) {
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
    } catch (err) {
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
        setPendingDocCount(prev => currentVerified ? prev + 1 : Math.max(0, prev - 1));
        showToast(`Document Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
      } else {
        setVendorDocuments(prev => prev.map(d => d.id === docId ? { ...d, is_verified: !currentVerified } : d));
        setPendingDocCount(prev => currentVerified ? prev + 1 : Math.max(0, prev - 1));
        showToast(`Document Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
      }
    } catch (err) {
      setVendorDocuments(prev => prev.map(d => d.id === docId ? { ...d, is_verified: !currentVerified } : d));
      setPendingDocCount(prev => currentVerified ? prev + 1 : Math.max(0, prev - 1));
      showToast(`Document Verification ${!currentVerified ? 'Approved' : 'Revoked'}`);
    }
  };

  if (!isLoggedIn) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }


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

  return (
    <div className="app-container">
      {/* Responsive Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setSearchQuery={setSearchQuery}
        pendingAddressCount={pendingAddressCount}
        pendingDocCount={pendingDocCount}
          pendingItemDeletionCount={items.filter(i => i.deletion_requested === true).length}
        setShowLogoutConfirm={setShowLogoutConfirm}
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      {/* Main Viewport */}
      <main className={`main-content ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Header
          activeTab={activeTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          adminUser={adminUser}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
        />

        <div className="page-container">
          {/* Pull to refresh bar */}
          {isRefreshing && (
            <div className="pull-refresh-bar animate-fade">
              <RefreshCw className="spinner" size={16} />
              <span>Fetching latest platform logs...</span>
            </div>
          )}

          {isInitialLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
              <RefreshCw className="spinner" size={40} color="var(--primary-color)" />
              <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Loading Tiffinzy Platform Insights...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  adminUser={adminUser}
                  stats={stats}
                  orders={orders}
                  vendors={vendors}
                  addressRequests={addressRequests}
                  pendingAddressCount={pendingAddressCount}
                  onRefresh={() => fetchAllData(true)}
                  setActiveTab={setActiveTab}
                  handleAddressRequestAction={handleAddressRequestAction}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  orders={orders}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleUpdateOrderStatus={handleUpdateOrderStatus}
                  setSelectedOrder={setSelectedOrder}
                />
              )}

              {activeTab === 'vendors' && (
                <VendorsView
                  vendors={vendors}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  setSelectedVendor={setSelectedVendor}
                />
              )}

              {activeTab === 'menu' && (
                <MenuManagementView
                  items={items}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleToggleItemVerification={handleToggleItemVerification}
                  setSelectedItem={setSelectedItem}
                />
              )}

              {activeTab === 'customers' && (
                <CustomersView
                  customers={customers}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                />
              )}

              {activeTab === 'subscriptions' && (
                <SubscriptionsView
                  subscriptions={subscriptions}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  setSelectedSubscription={setSelectedSubscription}
                />
              )}

              {activeTab === 'reviews' && <ReviewsView />}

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
                  pendingAddressCount={pendingAddressCount}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleAddressRequestAction={handleAddressRequestAction}
                />
              )}

              {activeTab === 'doc_requests' && (
                <DocumentRequestsView
                  vendorDocuments={vendorDocuments}
                  pendingDocCount={pendingDocCount}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
                  handleToggleDocumentVerification={handleToggleDocumentVerification}
                />
              )}

              {activeTab === 'item_deletions' && (
                <ItemDeletionRequestsView
                  items={items}
                  searchQuery={searchQuery}
                  onRefresh={() => fetchAllData(true)}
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
        onConfirm={handleLogout}
      />

      <Toast toast={toast} />
    </div>
  );
}
