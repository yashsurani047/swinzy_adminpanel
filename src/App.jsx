import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Store,
  Utensils,
  Users,
  Star,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronRight,
  RefreshCw,
  Plus,
  Check,
  X,
  Lock,
  Mail,
  Calendar,
  Info,
  DollarSign,
  TrendingUp,
  MapPin,
  Phone,
  Eye,
  ShieldCheck,
  UserCheck,
  LayoutGrid,
  List
} from 'lucide-react';

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://127.0.0.1:8000/api'
  : 'https://api.tiffinzy.shop/api';

export default function App() {
  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(
    () => localStorage.getItem('admin_isLoggedIn') === 'true' && !!localStorage.getItem('admin_token')
  );
  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('admin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [adminToken, setAdminToken] = useState(() => {
    return localStorage.getItem('admin_token') || null;
  });

  const apiFetch = useCallback(async (url, options = {}) => {
    const token = localStorage.getItem('admin_token');
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, {
      ...options,
      headers,
    });
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // App State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  // Data State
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
  const [subStatusFilter, setSubStatusFilter] = useState('all');
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [citiesList, setCitiesList] = useState([]);
  const [isAddCityOpen, setIsAddCityOpen] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [newCityDistrict, setNewCityDistrict] = useState('');
  const [newCityState, setNewCityState] = useState('Gujarat');
  const [isEditCityOpen, setIsEditCityOpen] = useState(false);
  const [editingCity, setEditingCity] = useState(null);
  const [editCityName, setEditCityName] = useState('');
  const [editCityDistrict, setEditCityDistrict] = useState('');
  const [editCityState, setEditCityState] = useState('');

  // Loading & Error States
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Detail Modal States
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Location Filter States
  const [selectedState, setSelectedState] = useState('All');
  const [selectedDistrict, setSelectedDistrict] = useState('All');
  const [selectedTaluka, setSelectedTaluka] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedOrderCity, setSelectedOrderCity] = useState('All');

  // Toast Helper
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // 🔐 Authentication Handlers
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError('Please fill in all fields');
      return;
    }
    setIsLoggingIn(true);
    setAuthError('');
    try {
      const response = await fetch(`${API_BASE}/admin/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem('admin_isLoggedIn', 'true');
        localStorage.setItem('admin_user', JSON.stringify(data.data));
        localStorage.setItem('admin_token', data.access_token);
        setIsLoggedIn(true);
        setAdminUser(data.data);
        setAdminToken(data.access_token);
        showToast('Login successful!', 'success');
      } else {
        setAuthError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setAuthError('Connection error to server: ' + err.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_isLoggedIn');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_token');
    setIsLoggedIn(false);
    setAdminUser(null);
    setAdminToken(null);
    setShowLogoutConfirm(false);
    showToast('Logged out successfully');
  };

  // 🔄 Fetch Data Handlers
  const fetchAllData = useCallback(async (showPullIndicator = false) => {
    if (showPullIndicator) setIsRefreshing(true);
    else setIsInitialLoading(true);

    try {
      // 1. Fetch Users List
      const usersRes = await apiFetch(`${API_BASE}/users/list/`);
      const usersData = await usersRes.json();
      const usersList = usersData.data || [];
      setCustomers(usersList);

      // 2. Fetch Orders List
      const ordersRes = await apiFetch(`${API_BASE}/orders/my-orders/`);
      const ordersData = await ordersRes.json();
      const ordersList = ordersData.data || [];
      setOrders(ordersList);

      // 3. Fetch Items List
      const itemsRes = await apiFetch(`${API_BASE}/kitchen/all-items/`);
      const itemsData = await itemsRes.json();
      const itemsList = itemsData.data || [];
      setItems(itemsList);

      // 4. Fetch Vendors List
      const vendorsRes = await apiFetch(`${API_BASE}/vendors/`);
      const vendorsData = await vendorsRes.json();
      const vendorsList = vendorsData.data || [];
      setVendors(vendorsList);

      // 5. Fetch Cities List
      try {
        const citiesRes = await apiFetch(`${API_BASE}/vendors/cities/`);
        const citiesData = await citiesRes.json();
        const citiesResult = citiesData.data || [];
        setCitiesList(citiesResult);
      } catch (cErr) {
        console.error('Failed to fetch cities:', cErr);
      }

      // 6. Fetch Subscriptions List
      try {
        const subsRes = await apiFetch(`${API_BASE}/orders/subscriptions/all/`);
        const subsData = await subsRes.json();
        const subsResult = subsData.data || [];
        setSubscriptions(subsResult);
      } catch (sErr) {
        console.error('Failed to fetch subscriptions:', sErr);
      }

      // Calculate Stats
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
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      fetchAllData();
    }
  }, [isLoggedIn, fetchAllData]);

  // Cascading Location Resets
  useEffect(() => {
    setSelectedDistrict('All');
    setSelectedTaluka('All');
    setSelectedCity('All');
  }, [selectedState]);

  useEffect(() => {
    setSelectedTaluka('All');
    setSelectedCity('All');
  }, [selectedDistrict]);

  useEffect(() => {
    setSelectedCity('All');
  }, [selectedTaluka]);

  // 🔘 Action Handlers for Status Updates
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await apiFetch(`${API_BASE}/orders/update-status/${orderId}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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
      const response = await apiFetch(`${API_BASE}/vendors/${vendorId}/status/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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
      const response = await apiFetch(`${API_BASE}/vendors/${vendorId}/verify/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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
      const response = await apiFetch(`${API_BASE}/kitchen/verify-item/${itemId}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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

  const handleAddCity = async (e) => {
    e.preventDefault();
    if (!newCityName || !newCityDistrict) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    try {
      const response = await apiFetch(`${API_BASE}/vendors/cities/add/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCityName,
          district: newCityDistrict,
          state: newCityState
        }),
      });
      const resData = await response.json();
      if (response.ok) {
        showToast('City added successfully');
        setCitiesList(prev => [resData.data, ...prev]);
        setNewCityName('');
        setNewCityDistrict('');
        setNewCityState('Gujarat');
        setIsAddCityOpen(false);
      } else {
        showToast(resData.error || 'Failed to add city', 'error');
      }
    } catch (err) {
      showToast('Network error adding city', 'error');
    }
  };

  const handleDeleteCity = async (cityId) => {
    if (!window.confirm('Are you sure you want to delete this city?')) return;
    try {
      const response = await apiFetch(`${API_BASE}/vendors/cities/delete/${cityId}/`, {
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

  const handleEditCity = async (e) => {
    e.preventDefault();
    if (!editCityName || !editCityDistrict) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    try {
      const response = await apiFetch(`${API_BASE}/vendors/cities/edit/${editingCity.id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editCityName,
          district: editCityDistrict,
          state: editCityState
        }),
      });
      const resData = await response.json();
      if (response.ok) {
        showToast('City updated successfully');
        setCitiesList(prev => prev.map(c => c.id === editingCity.id ? resData.data : c));
        setEditingCity(null);
        setEditCityName('');
        setEditCityDistrict('');
        setEditCityState('');
        setIsEditCityOpen(false);
      } else {
        showToast(resData.error || 'Failed to update city', 'error');
      }
    } catch (err) {
      showToast('Network error updating city', 'error');
    }
  };

  // Filter lists based on Search
  const uniqueOrderCities = [...new Set(orders.map(o => o.delivery_city).filter(Boolean))].sort();

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.id.toString().includes(searchQuery) ||
      (o.user_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.order_status || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCity = selectedOrderCity === 'All' || o.delivery_city === selectedOrderCity;

    return matchesSearch && matchesCity;
  });

  // Unique values for dependent location filters
  const uniqueStates = [...new Set(vendors.map(v => v.state).filter(Boolean))].sort();

  const uniqueDistricts = [...new Set(vendors
    .filter(v => selectedState === 'All' || v.state === selectedState)
    .map(v => v.district)
    .filter(Boolean)
  )].sort();

  const uniqueTalukas = [...new Set(vendors
    .filter(v => (selectedState === 'All' || v.state === selectedState) &&
      (selectedDistrict === 'All' || v.district === selectedDistrict))
    .map(v => v.taluka)
    .filter(Boolean)
  )].sort();

  const uniqueCities = [...new Set(vendors
    .filter(v => (selectedState === 'All' || v.state === selectedState) &&
      (selectedDistrict === 'All' || v.district === selectedDistrict) &&
      (selectedTaluka === 'All' || v.taluka === selectedTaluka))
    .map(v => v.city)
    .filter(Boolean)
  )].sort();

  const filteredVendors = vendors.filter(v => {
    const matchesSearch = (v.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.kitchen_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.email || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesState = selectedState === 'All' || v.state === selectedState;
    const matchesDistrict = selectedDistrict === 'All' || v.district === selectedDistrict;
    const matchesTaluka = selectedTaluka === 'All' || v.taluka === selectedTaluka;
    const matchesCity = selectedCity === 'All' || v.city === selectedCity;

    return matchesSearch && matchesState && matchesDistrict && matchesTaluka && matchesCity;
  });

  const filteredItems = items.filter(item => {
    const itemName = item.item_name || item.name || '';
    const itemCategory = item.category || (Array.isArray(item.dietary_categories) ? item.dietary_categories.join(', ') : item.meal_type) || '';
    const kitchenName = item.restaurant_name || item.kitchen_name || '';
    const query = searchQuery.toLowerCase();
    return itemName.toLowerCase().includes(query) ||
      itemCategory.toLowerCase().includes(query) ||
      kitchenName.toLowerCase().includes(query);
  });

  const filteredCustomers = customers.filter(c =>
    (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.phone || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSubscriptions = subscriptions.filter(sub => {
    const matchesStatus = subStatusFilter === 'all' || (sub.status || '').toLowerCase() === subStatusFilter.toLowerCase();
    const query = searchQuery.toLowerCase();
    const matchesSearch = !query ||
      (sub.user_name || '').toLowerCase().includes(query) ||
      (sub.user_phone || '').toLowerCase().includes(query) ||
      (sub.kitchen_name || '').toLowerCase().includes(query) ||
      (sub.item_name || '').toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const filteredCities = citiesList.filter(c =>
    (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.district || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.state || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // 🔑 Auth Render (if not logged in)
  if (!isLoggedIn) {
    return (
      <div className="auth-container">
        <div className="auth-panel-left">
          <h1>Tiffinzy</h1>
          <p>The Premium Homemade Food Delivery Admin Platform. Manage Orders, Kitchens, and Customers in real-time.</p>
        </div>
        <div className="auth-panel-right">
          <div className="auth-card">
            <h2>Welcome Back</h2>
            <p>Enter your system administrator credentials to access dashboard panel</p>
            {authError && (
              <div style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontWeight: '500', fontSize: '0.9rem' }}>
                {authError}
              </div>
            )}
            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label>Email Address</label>
                <div className="input-wrapper">
                  <Mail className="input-icon" size={20} />
                  <input
                    type="email"
                    placeholder="admin@tiffinzy.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Password</label>
                <div className="input-wrapper">
                  <Lock className="input-icon" size={20} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <Eye size={18} />
                  </button>
                </div>
              </div>
              <button type="submit" className="btn-primary" disabled={isLoggingIn}>
                {isLoggingIn ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* 📑 Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon-bg">
            <Utensils size={20} />
          </div>
          <span className="logo-text">TIFFINZY</span>
        </div>

        <nav className="sidebar-menu">
          <button
            className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => { setActiveTab('dashboard'); setSearchQuery(''); }}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => { setActiveTab('orders'); setSearchQuery(''); }}
          >
            <ShoppingBag size={20} />
            <span>Orders</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'vendors' ? 'active' : ''}`}
            onClick={() => { setActiveTab('vendors'); setSearchQuery(''); }}
          >
            <Store size={20} />
            <span>Vendors</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'menu' ? 'active' : ''}`}
            onClick={() => { setActiveTab('menu'); setSearchQuery(''); }}
          >
            <Utensils size={20} />
            <span>Menu Items</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={() => { setActiveTab('customers'); setSearchQuery(''); }}
          >
            <Users size={20} />
            <span>Customers</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'subscriptions' ? 'active' : ''}`}
            onClick={() => { setActiveTab('subscriptions'); setSearchQuery(''); }}
          >
            <Calendar size={20} />
            <span>Subscriptions</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => { setActiveTab('reviews'); setSearchQuery(''); }}
          >
            <Star size={20} />
            <span>Reviews</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'cities' ? 'active' : ''}`}
            onClick={() => { setActiveTab('cities'); setSearchQuery(''); }}
          >
            <MapPin size={20} />
            <span>Cities</span>
          </button>

          <button
            className={`menu-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => { setActiveTab('settings'); setSearchQuery(''); }}
          >
            <Settings size={20} />
            <span>Settings</span>
          </button>

          <button className="menu-item menu-item-logout" onClick={() => setShowLogoutConfirm(true)}>
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      {/* 🖥️ Main Viewport */}
      <main className="main-content">
        {/* getHeader */}
        <header className="header">
          <div className="search-bar">
            <Search size={18} color="var(--text-muted)" />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="header-actions">
            <button className="action-btn">
              <Bell size={20} />
              <span className="badge"></span>
            </button>
            <div className="user-avatar">
              {adminUser?.name ? adminUser.name.substring(0, 2).toUpperCase() : 'AD'}
            </div>
          </div>
        </header>

        {/* 📄 Content View wrapper */}
        <div className="page-container">

          {/* Pull to refresh status bar */}
          {isRefreshing && (
            <div className="pull-refresh-bar animate-fade">
              <RefreshCw className="spinner" size={16} />
              <span>Fetching latest platform logs...</span>
            </div>
          )}

          {isInitialLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
              <RefreshCw className="spinner" size={40} color="var(--primary-color)" />
              <p style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Initialising admin database...</p>
            </div>
          ) : (
            <>
              {/* RENDER ACTIVE TAB VIEW */}
              {activeTab === 'dashboard' && (
                <div>
                  <div className="page-header">
                    <div className="page-title">
                      <h2>Overview Dashboard</h2>
                      <p>Welcome back, {adminUser?.name || 'Admin'}! Here's what's happening today.</p>
                    </div>
                    <button className="btn-refresh" onClick={() => fetchAllData(true)}>
                      <RefreshCw size={16} />
                      <span>Refresh Data</span>
                    </button>
                  </div>

                  {/* Stats Cards */}
                  <div className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success)' }}>
                        <DollarSign size={24} />
                      </div>
                      <div className="stat-info">
                        <span className="stat-title">Total Revenue</span>
                        <span className="stat-value">₹{stats.totalRevenue.toFixed(2)}</span>
                        <span className="stat-change up"><TrendingUp size={14} /> +12.5%</span>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--info)' }}>
                        <ShoppingBag size={24} />
                      </div>
                      <div className="stat-info">
                        <span className="stat-title">Total Orders</span>
                        <span className="stat-value">{stats.totalOrders}</span>
                        <span className="stat-change up"><TrendingUp size={14} /> +8.2%</span>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
                        <Utensils size={24} />
                      </div>
                      <div className="stat-info">
                        <span className="stat-title">Total Food Items</span>
                        <span className="stat-value">{stats.totalItems}</span>
                        <span className="stat-change up"><TrendingUp size={14} /> +4.1%</span>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' }}>
                        <Store size={24} />
                      </div>
                      <div className="stat-info">
                        <span className="stat-title">Active Kitchens</span>
                        <span className="stat-value">{stats.activeVendors}</span>
                        <span className="stat-change up"><TrendingUp size={14} /> +10.0%</span>
                      </div>
                    </div>
                  </div>

                  {/* Dashboard Split Grid */}
                  <div className="dashboard-grid">
                    <div className="card-section">
                      <div className="section-title">
                        <span>Recent Orders</span>
                        <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => setActiveTab('orders')}>View All</button>
                      </div>
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Order ID</th>
                              <th>Customer</th>
                              <th>Payment</th>
                              <th>Status</th>
                              <th>Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {orders.slice(0, 5).map(order => (
                              <tr key={order.id}>
                                <td style={{ fontWeight: 'bold' }}>#{order.id}</td>
                                <td>{order.user_name || 'System User'}</td>
                                <td>{order.payment_method || 'Online'}</td>
                                <td>
                                  <span className={`status-badge ${order.order_status || 'pending'}`}>
                                    {order.order_status || 'Pending'}
                                  </span>
                                </td>
                                <td>₹{order.total_amount}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="card-section">
                      <div className="section-title">
                        <span>Kitchen Partners</span>
                        <button className="btn-secondary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => setActiveTab('vendors')}>View All</button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {vendors.slice(0, 4).map(vendor => (
                          <div key={vendor.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div className="card-avatar" style={{ width: '38px', height: '38px', fontSize: '0.9rem' }}>
                                {vendor.name ? vendor.name[0].toUpperCase() : 'K'}
                              </div>
                              <div>
                                <h4 style={{ fontSize: '0.95rem', fontWeight: '600' }}>{vendor.kitchen_name || vendor.name}</h4>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{vendor.email}</p>
                              </div>
                            </div>
                            <span className={`status-badge ${vendor.is_active ? 'active' : 'inactive'}`} style={{ transform: 'scale(0.85)' }}>
                              {vendor.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'orders' && (
                <div>
                  <div className="page-header">
                    <div className="page-title">
                      <h2>All Platform Orders</h2>
                      <p>View, update order logs, and manage dispatch/delivery workflow.</p>
                    </div>
                    <button className="btn-refresh" onClick={() => fetchAllData(true)}>
                      <RefreshCw size={16} />
                      <span>Sync Orders</span>
                    </button>
                  </div>

                  <div className="filters-container">
                    <div className="filter-group" style={{ maxWidth: '250px' }}>
                      <label>City Wise Filter</label>
                      <select value={selectedOrderCity} onChange={e => setSelectedOrderCity(e.target.value)}>
                        <option value="All">All Cities</option>
                        {uniqueOrderCities.map(city => (
                          <option key={city} value={city}>{city}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="card-section">
                    <div className="table-responsive">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Customer Name</th>
                            <th>Dispatch Location</th>
                            <th>City</th>
                            <th>Method</th>
                            <th>Status Badge</th>
                            <th>Gross Total</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredOrders.map(order => (
                            <tr key={order.id}>
                              <td style={{ fontWeight: 'bold' }}>#{order.id}</td>
                              <td>{order.user_name || 'Platform Customer'}</td>
                              <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={order.delivery_address || ''}>
                                {order.delivery_address || 'Delivering to Customer Address'}
                              </td>
                              <td>{order.delivery_city || 'N/A'}</td>
                              <td>{order.payment_method || 'Online'}</td>
                              <td>
                                <span className={`status-badge ${order.order_status || 'pending'}`}>
                                  {order.order_status || 'Pending'}
                                </span>
                              </td>
                              <td style={{ fontWeight: '600' }}>₹{order.total_amount}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <select
                                    className="select-status"
                                    value={order.order_status || 'pending'}
                                    onChange={e => handleUpdateOrderStatus(order.id, e.target.value)}
                                    style={{ margin: 0 }}
                                  >
                                    <option value="pending">Pending</option>
                                    <option value="processing">Processing</option>
                                    <option value="out_for_delivery">Out for Delivery</option>
                                    <option value="delivered">Delivered</option>
                                    <option value="cancelled">Cancelled</option>
                                  </select>
                                  <button
                                    className="btn-secondary"
                                    style={{
                                      padding: '6px 12px',
                                      fontSize: '0.8rem',
                                      color: 'var(--primary-color)',
                                      borderColor: 'var(--primary-color)'
                                    }}
                                    onClick={() => setSelectedOrder(order)}
                                  >
                                    View
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'vendors' && (
                <div>
                  <div className="page-header">
                    <div className="page-title">
                      <h2>Vendors Management</h2>
                      <p>Verify kitchen profiles, track lifetime earnings, and control live status of kitchen partners.</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'grid' ? '#ffffff' : 'transparent',
                            color: viewMode === 'grid' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'grid' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('grid')}
                        >
                          <LayoutGrid size={16} />
                          <span>Grid View</span>
                        </button>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'list' ? '#ffffff' : 'transparent',
                            color: viewMode === 'list' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('list')}
                        >
                          <List size={16} />
                          <span>List View</span>
                        </button>
                      </div>
                      <button className="btn-refresh" onClick={() => fetchAllData(true)}>
                        <RefreshCw size={16} />
                        <span>Refresh Partners</span>
                      </button>
                    </div>
                  </div>

                  <div className="filters-container">
                    <div className="filter-group">
                      <label>State</label>
                      <select value={selectedState} onChange={e => setSelectedState(e.target.value)}>
                        <option value="All">All States</option>
                        {uniqueStates.map(state => <option key={state} value={state}>{state}</option>)}
                      </select>
                    </div>
                    <div className="filter-group">
                      <label>District</label>
                      <select value={selectedDistrict} onChange={e => setSelectedDistrict(e.target.value)}>
                        <option value="All">All Districts</option>
                        {uniqueDistricts.map(dist => <option key={dist} value={dist}>{dist}</option>)}
                      </select>
                    </div>
                    <div className="filter-group">
                      <label>Taluka</label>
                      <select value={selectedTaluka} onChange={e => setSelectedTaluka(e.target.value)}>
                        <option value="All">All Talukas</option>
                        {uniqueTalukas.map(taluka => <option key={taluka} value={taluka}>{taluka}</option>)}
                      </select>
                    </div>
                    <div className="filter-group">
                      <label>City</label>
                      <select value={selectedCity} onChange={e => setSelectedCity(e.target.value)}>
                        <option value="All">All Cities</option>
                        {uniqueCities.map(city => <option key={city} value={city}>{city}</option>)}
                      </select>
                    </div>
                  </div>

                  {viewMode === 'list' ? (
                    <div className="card-section">
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Photo</th>
                              <th>Kitchen & Vendor Name</th>
                              <th>Contact</th>
                              <th>Address</th>
                              <th>Total Earnings</th>
                              <th>Orders / Subs</th>
                              <th>Status</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredVendors.length === 0 ? (
                              <tr>
                                <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                                  No vendor partners found.
                                </td>
                              </tr>
                            ) : (
                              filteredVendors.map(vendor => (
                                <tr key={vendor.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedVendor(vendor)}>
                                  <td>
                                    {vendor.profile_image ? (
                                      <img
                                        src={vendor.profile_image}
                                        alt={vendor.name}
                                        style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary-light)' }}
                                      />
                                    ) : (
                                      <div className="card-avatar" style={{ width: '42px', height: '42px', fontSize: '1.1rem' }}>
                                        {vendor.name ? vendor.name[0].toUpperCase() : 'V'}
                                      </div>
                                    )}
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                      <span style={{ fontWeight: '800', color: 'var(--primary-color)', fontSize: '1rem', background: 'var(--primary-light)', padding: '3px 8px', borderRadius: '6px', width: 'fit-content' }}>
                                        🍳 {vendor.kitchen_name || 'Kitchen Partner'}
                                      </span>
                                      <span style={{ fontSize: '0.85rem', color: 'var(--text-main)', fontWeight: '700', marginLeft: '4px' }}>
                                        Owner: {vendor.name}
                                      </span>
                                    </div>
                                  </td>
                                  <td>
                                    <div style={{ fontSize: '0.85rem' }}>
                                      <div style={{ fontWeight: '600' }}>{vendor.email}</div>
                                      <div style={{ color: 'var(--text-muted)' }}>📞 {vendor.phone || 'N/A'}</div>
                                    </div>
                                  </td>
                                  <td style={{ fontSize: '0.85rem' }}>
                                    {vendor.city ? `${vendor.city}, ${vendor.state || ''}` : 'Address not listed'}
                                  </td>
                                  <td>
                                    <span style={{
                                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                      color: '#ffffff',
                                      padding: '6px 14px',
                                      borderRadius: '20px',
                                      fontWeight: '800',
                                      fontSize: '0.95rem',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      boxShadow: '0 2px 5px rgba(16, 185, 129, 0.25)'
                                    }}>
                                      ₹{vendor.total_earnings?.toLocaleString('en-IN') || 0}
                                    </span>
                                  </td>
                                  <td style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                                    {vendor.total_orders || 0} / {vendor.active_subscriptions_count || 0}
                                  </td>
                                  <td>
                                    <span className={`status-badge ${vendor.is_active ? 'active' : 'inactive'}`}>
                                      {vendor.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                  </td>
                                  <td onClick={e => e.stopPropagation()}>
                                    <button
                                      className="btn-secondary"
                                      style={{ padding: '6px 12px', fontSize: '0.8rem', color: 'var(--primary-color)', borderColor: 'var(--primary-color)' }}
                                      onClick={() => setSelectedVendor(vendor)}
                                    >
                                      Profile
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="card-grid">
                      {filteredVendors.map(vendor => (
                        <div
                          key={vendor.id}
                          className="vendor-card"
                          onClick={() => setSelectedVendor(vendor)}
                          style={{ borderTop: '4px solid var(--primary-color)' }}
                        >
                          <div className="card-header-main">
                            {vendor.profile_image ? (
                              <img
                                src={vendor.profile_image}
                                alt={vendor.name}
                                style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary-light)' }}
                              />
                            ) : (
                              <div className="card-avatar" style={{ width: '56px', height: '56px', fontSize: '1.4rem' }}>
                                {vendor.name ? vendor.name[0].toUpperCase() : 'V'}
                              </div>
                            )}
                            <div className="card-title-info">
                              <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--primary-color)', background: 'var(--primary-light)', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginBottom: '4px' }}>
                                Kitchen Partner
                              </span>
                              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-main)' }}>
                                {vendor.kitchen_name || 'Kitchen Partner'}
                              </h3>
                              <p style={{ fontWeight: '600', color: 'var(--text-muted)' }}>👤 {vendor.name}</p>
                            </div>
                          </div>

                          <div className="card-details">
                            <div className="detail-row">
                              <Mail size={16} />
                              <span>{vendor.email}</span>
                            </div>
                            <div className="detail-row">
                              <Phone size={16} />
                              <span>{vendor.phone || 'N/A'}</span>
                            </div>
                            <div className="detail-row">
                              <MapPin size={16} />
                              <span>{vendor.address || 'Address not listed'}</span>
                            </div>
                          </div>

                          {/* Highlighted Vendor Earnings Banner */}
                          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#ffffff', padding: '8px 12px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)' }}>
                              <span style={{ fontSize: '0.65rem', opacity: 0.9, fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Total Earnings</span>
                              <span style={{ fontSize: '1.1rem', fontWeight: '900' }}>₹{vendor.total_earnings?.toLocaleString('en-IN') || 0}</span>
                            </div>
                            <div style={{ background: '#f1f5f9', padding: '8px 12px', borderRadius: '8px' }}>
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Orders / Subs</span>
                              <span style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--text-main)' }}>{vendor.total_orders || 0} / {vendor.active_subscriptions_count || 0}</span>
                            </div>
                          </div>

                          <div className="card-actions" onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status</span>
                              <span className={`status-badge ${vendor.is_active ? 'active' : 'inactive'}`}>
                                {vendor.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Verification</span>
                              <span className={`status-badge ${vendor.is_verified ? 'true' : 'false'}`}>
                                {vendor.is_verified ? 'Verified' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'menu' && (
                <div>
                  <div className="page-header">
                    <div className="page-title">
                      <h2>Menu Items Catalog</h2>
                      <p>Verify menu listings, edit ingredients, and approve kitchen items.</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'grid' ? '#ffffff' : 'transparent',
                            color: viewMode === 'grid' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'grid' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('grid')}
                        >
                          <LayoutGrid size={16} />
                          <span>Grid</span>
                        </button>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'list' ? '#ffffff' : 'transparent',
                            color: viewMode === 'list' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('list')}
                        >
                          <List size={16} />
                          <span>List</span>
                        </button>
                      </div>
                      <button className="btn-refresh" onClick={() => fetchAllData(true)}>
                        <RefreshCw size={16} />
                        <span>Reload Catalog</span>
                      </button>
                    </div>
                  </div>

                  {viewMode === 'list' ? (
                    <div className="card-section">
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Photo</th>
                              <th>Item Name & Kitchen</th>
                              <th>Category & Meal</th>
                              <th>Price & Discount</th>
                              <th>Services & Window</th>
                              <th>Verified Badge</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredItems.map(item => {
                              const title = item.item_name || item.name || 'Unnamed Item';
                              const cats = item.category || (Array.isArray(item.dietary_categories) && item.dietary_categories.length > 0 ? item.dietary_categories.join(', ') : item.meal_type || 'General');
                              return (
                                <tr key={item.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedItem(item)}>
                                  <td>
                                    {item.photos && item.photos.length > 0 ? (
                                      <img
                                        src={item.photos[0]}
                                        alt={title}
                                        style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border-color)' }}
                                      />
                                    ) : (
                                      <div className="card-avatar" style={{ width: '48px', height: '48px', fontSize: '1.2rem', borderRadius: '8px' }}>
                                        🍱
                                      </div>
                                    )}
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                      <span style={{ fontWeight: '800', color: 'var(--text-main)', fontSize: '1rem' }}>
                                        {title}
                                      </span>
                                      <span style={{ fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: '700' }}>
                                        🍳 {item.restaurant_name || 'Kitchen Partner'}
                                      </span>
                                    </div>
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      <span style={{ background: 'var(--primary-light)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700', width: 'fit-content', textTransform: 'capitalize' }}>
                                        {item.meal_type || 'Meal'}
                                      </span>
                                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                                        {cats}
                                      </span>
                                    </div>
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                      <span style={{ fontWeight: '800', color: 'var(--primary-color)', fontSize: '1rem' }}>
                                        ₹{item.price}
                                      </span>
                                      {item.discount_price && (
                                        <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: '700' }}>
                                          ₹{item.discount_price} ({item.discount_percentage || 0}% OFF)
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.75rem' }}>
                                      <div style={{ display: 'flex', gap: '4px' }}>
                                        {item.is_delivery && <span style={{ background: '#eff6ff', color: '#2563eb', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>Delivery</span>}
                                        {item.is_pickup && <span style={{ background: '#fefbeb', color: '#d97706', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>Pickup</span>}
                                        {item.is_subscribable && <span style={{ background: '#f0fdf4', color: '#16a34a', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>Subscribable</span>}
                                      </div>
                                      {(item.booking_opens_at || item.booking_closes_at) && (
                                        <span style={{ color: 'var(--text-muted)' }}>
                                          ⏰ {item.booking_opens_at || ''} - {item.booking_closes_at || ''}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td>
                                    <span className={`status-badge ${item.is_verified ? 'true' : 'false'}`}>
                                      {item.is_verified ? 'Approved' : 'Pending'}
                                    </span>
                                  </td>
                                  <td onClick={e => e.stopPropagation()}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <input
                                        type="checkbox"
                                        checked={item.is_verified || false}
                                        onChange={() => handleToggleItemVerification(item.id, item.is_verified)}
                                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                      />
                                      <button
                                        className="btn-secondary"
                                        style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                                        onClick={() => setSelectedItem(item)}
                                      >
                                        Details
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="card-grid">
                      {filteredItems.map(item => {
                        const title = item.item_name || item.name || 'Unnamed Item';
                        const cats = item.category || (Array.isArray(item.dietary_categories) && item.dietary_categories.length > 0 ? item.dietary_categories.join(', ') : item.meal_type || 'General');
                        return (
                          <div
                            key={item.id}
                            className="menu-card"
                            onClick={() => setSelectedItem(item)}
                          >
                            <div className="menu-image-container">
                              {item.photos && item.photos.length > 0 ? (
                                <img
                                  src={item.photos[0]}
                                  alt={title}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              ) : (
                                <div className="menu-image-placeholder">
                                  <Utensils size={32} color="var(--text-muted)" />
                                  <span>Image not uploaded</span>
                                </div>
                              )}
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: '800' }}>{title}</h3>
                                <span style={{ fontSize: '0.75rem', background: 'var(--primary-light)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700', textTransform: 'capitalize' }}>
                                  {item.meal_type || 'Meal'}
                                </span>
                              </div>
                              <p style={{ fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: '700', marginBottom: '2px' }}>
                                🍳 {item.restaurant_name || 'Kitchen Partner'}
                              </p>
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                Categories: {cats}
                              </p>
                            </div>

                            <div className="card-actions" onClick={e => e.stopPropagation()}>
                              <div>
                                <span className="menu-price">₹{item.price}</span>
                                {item.discount_price && (
                                  <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: '700', marginLeft: '6px' }}>
                                    (₹{item.discount_price})
                                  </span>
                                )}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Approved</span>
                                <input
                                  type="checkbox"
                                  checked={item.is_verified || false}
                                  onChange={() => handleToggleItemVerification(item.id, item.is_verified)}
                                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'customers' && (
                <div>
                  <div className="page-header">
                    <div className="page-title">
                      <h2>Customer Management</h2>
                      <p>View registered clients, customer photos, contact channels, and spending analytics.</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'grid' ? '#ffffff' : 'transparent',
                            color: viewMode === 'grid' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'grid' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('grid')}
                        >
                          <LayoutGrid size={16} />
                          <span>Grid</span>
                        </button>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'list' ? '#ffffff' : 'transparent',
                            color: viewMode === 'list' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('list')}
                        >
                          <List size={16} />
                          <span>List</span>
                        </button>
                      </div>
                      <button className="btn-refresh" onClick={() => fetchAllData(true)}>
                        <RefreshCw size={16} />
                        <span>Sync Clients</span>
                      </button>
                    </div>
                  </div>

                  {viewMode === 'list' ? (
                    <div className="card-section">
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Photo</th>
                              <th>Customer Name</th>
                              <th>Phone Number</th>
                              <th>Email Address</th>
                              <th>Total Spent</th>
                              <th>Total Orders</th>
                              <th>Active Subscriptions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredCustomers.length === 0 ? (
                              <tr>
                                <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                                  No customers found.
                                </td>
                              </tr>
                            ) : (
                              filteredCustomers.map(customer => (
                                <tr key={customer.id}>
                                  <td>
                                    {customer.profile_image ? (
                                      <img
                                        src={customer.profile_image}
                                        alt={customer.name}
                                        style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #bbf7d0' }}
                                      />
                                    ) : (
                                      <div className="card-avatar" style={{ width: '42px', height: '42px', fontSize: '1.1rem' }}>
                                        {customer.name ? customer.name[0].toUpperCase() : 'C'}
                                      </div>
                                    )}
                                  </td>
                                  <td style={{ fontWeight: '700', fontSize: '0.95rem' }}>{customer.name || 'Anonymous User'}</td>
                                  <td style={{ fontWeight: '600' }}>📞 {customer.phone || 'N/A'}</td>
                                  <td>{customer.email || 'No email registered'}</td>
                                  <td>
                                    <span style={{
                                      background: '#f0fdf4',
                                      color: '#15803d',
                                      border: '1px solid #bbf7d0',
                                      padding: '4px 12px',
                                      borderRadius: '20px',
                                      fontWeight: '800',
                                      fontSize: '0.9rem',
                                      display: 'inline-block'
                                    }}>
                                      ₹{customer.total_spent?.toLocaleString('en-IN') || 0}
                                    </span>
                                  </td>
                                  <td style={{ fontWeight: '700' }}>{customer.orders_count || 0}</td>
                                  <td style={{ fontWeight: '700' }}>{customer.subscriptions_count || 0}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="card-grid">
                      {filteredCustomers.map(customer => (
                        <div key={customer.id} className="customer-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <div className="card-header-main" style={{ marginBottom: '0' }}>
                            {customer.profile_image ? (
                              <img
                                src={customer.profile_image}
                                alt={customer.name}
                                style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #bbf7d0' }}
                              />
                            ) : (
                              <div className="card-avatar">
                                {customer.name ? customer.name[0].toUpperCase() : 'C'}
                              </div>
                            )}
                            <div className="card-title-info">
                              <h3>{customer.name || 'Anonymous User'}</h3>
                              <p>{customer.email || 'No email registered'}</p>
                            </div>
                          </div>
                          <div className="card-details" style={{ fontSize: '0.85rem' }}>
                            <div className="detail-row">
                              <Phone size={14} />
                              <span>{customer.phone || 'N/A'}</span>
                            </div>
                          </div>
                          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '8px 10px', borderRadius: '8px' }}>
                              <span style={{ fontSize: '0.65rem', color: '#166534', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Total Spent</span>
                              <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#15803d' }}>₹{customer.total_spent?.toLocaleString('en-IN') || 0}</span>
                            </div>
                            <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '8px 10px', borderRadius: '8px' }}>
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Orders</span>
                              <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-main)' }}>{customer.orders_count || 0}</span>
                            </div>
                            <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '8px 10px', borderRadius: '8px' }}>
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Active Subs</span>
                              <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-main)' }}>{customer.subscriptions_count || 0}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'subscriptions' && (
                <div>
                  <div className="page-header">
                    <div className="page-title">
                      <h2>Consumer Subscriptions</h2>
                      <p>View all consumer meal plans, consumer & kitchen photos, duration, and subscription earnings.</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'grid' ? '#ffffff' : 'transparent',
                            color: viewMode === 'grid' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'grid' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('grid')}
                        >
                          <LayoutGrid size={16} />
                          <span>Grid</span>
                        </button>
                        <button
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: viewMode === 'list' ? '#ffffff' : 'transparent',
                            color: viewMode === 'list' ? 'var(--primary-color)' : 'var(--text-muted)',
                            boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onClick={() => setViewMode('list')}
                        >
                          <List size={16} />
                          <span>List</span>
                        </button>
                      </div>
                      <button className="btn-refresh" onClick={() => fetchAllData(true)}>
                        <RefreshCw size={16} />
                        <span>Sync Subscriptions</span>
                      </button>
                    </div>
                  </div>

                  {/* Top Stats Cards for Subscriptions */}
                  <div className="stats-grid" style={{ marginBottom: '24px' }}>
                    <div className="stat-card">
                      <div className="stat-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary-color)' }}>
                        <Calendar size={24} />
                      </div>
                      <div className="stat-info">
                        <span className="stat-label">Total Subscriptions</span>
                        <span className="stat-value">{subscriptions.length}</span>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                        <UserCheck size={24} />
                      </div>
                      <div className="stat-info">
                        <span className="stat-label">Active Consumers</span>
                        <span className="stat-value">
                          {subscriptions.filter(s => s.status === 'active').length}
                        </span>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                        <DollarSign size={24} />
                      </div>
                      <div className="stat-info">
                        <span className="stat-label">Subscription Revenue</span>
                        <span className="stat-value">
                          ₹{subscriptions.reduce((acc, s) => acc + (parseFloat(s.total_amount) || 0), 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                    {['all', 'active', 'paused', 'completed', 'cancelled'].map(status => (
                      <button
                        key={status}
                        onClick={() => setSubStatusFilter(status)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '20px',
                          border: 'none',
                          fontSize: '0.85rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          textTransform: 'capitalize',
                          background: subStatusFilter === status ? 'var(--primary-color)' : '#e2e8f0',
                          color: subStatusFilter === status ? '#ffffff' : 'var(--text-main)',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {status === 'all' ? 'All Subscriptions' : status}
                      </button>
                    ))}
                  </div>

                  {filteredSubscriptions.length === 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '40vh', gap: '12px' }}>
                      <Calendar size={48} color="var(--text-muted)" style={{ opacity: 0.5 }} />
                      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', fontWeight: '700' }}>No Subscriptions Found</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No consumer subscriptions match the current filter or search query.</p>
                    </div>
                  ) : viewMode === 'list' ? (
                    <div className="card-section">
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Plan ID</th>
                              <th>Consumer</th>
                              <th>Kitchen Partner</th>
                              <th>Menu Item</th>
                              <th>Duration & Dates</th>
                              <th>Total Amount</th>
                              <th>Payment Status</th>
                              <th>Status</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredSubscriptions.map(sub => (
                              <tr key={sub.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedSubscription(sub)}>
                                <td style={{ fontWeight: 'bold' }}>#{sub.id}</td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    {sub.user_profile_image ? (
                                      <img
                                        src={sub.user_profile_image}
                                        alt={sub.user_name}
                                        style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #bbf7d0' }}
                                      />
                                    ) : (
                                      <div className="card-avatar" style={{ width: '36px', height: '36px', fontSize: '0.9rem' }}>
                                        {sub.user_name ? sub.user_name[0].toUpperCase() : 'U'}
                                      </div>
                                    )}
                                    <div style={{ fontSize: '0.85rem' }}>
                                      <div style={{ fontWeight: '700' }}>{sub.user_name}</div>
                                      <div style={{ color: 'var(--text-muted)' }}>{sub.user_phone || 'N/A'}</div>
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    {sub.kitchen_profile_image ? (
                                      <img
                                        src={sub.kitchen_profile_image}
                                        alt={sub.kitchen_name}
                                        style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--primary-light)' }}
                                      />
                                    ) : (
                                      <div className="card-avatar" style={{ width: '36px', height: '36px', fontSize: '0.9rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary-color)' }}>
                                        🍳
                                      </div>
                                    )}
                                    <div style={{ fontSize: '0.85rem' }}>
                                      <div style={{ fontWeight: '700', color: 'var(--primary-color)' }}>{sub.kitchen_name}</div>
                                      <div style={{ color: 'var(--text-muted)' }}>{sub.vendor_name || 'Partner'}</div>
                                    </div>
                                  </div>
                                </td>
                                <td style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                                  {sub.item_name}
                                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>
                                    Meal: {sub.meal_type}
                                  </span>
                                </td>
                                <td style={{ fontSize: '0.85rem' }}>
                                  <div style={{ fontWeight: '600' }}>{sub.total_days || sub.total_meals} Days</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub.start_date || 'N/A'} - {sub.end_date || 'N/A'}</div>
                                </td>
                                <td>
                                  <span style={{ fontWeight: '800', color: 'var(--primary-color)', fontSize: '0.95rem' }}>
                                    ₹{sub.total_amount?.toLocaleString('en-IN')}
                                  </span>
                                </td>
                                <td>
                                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: sub.payment_status === 'paid' ? '#16a34a' : '#d97706', background: sub.payment_status === 'paid' ? '#f0fdf4' : '#fefbeb', padding: '4px 8px', borderRadius: '6px' }}>
                                    {sub.payment_status?.toUpperCase()}
                                  </span>
                                </td>
                                <td>
                                  <span className={`status-badge ${sub.status === 'active' ? 'active' : sub.status === 'completed' ? 'true' : 'inactive'}`}>
                                    {sub.status}
                                  </span>
                                </td>
                                <td onClick={e => e.stopPropagation()}>
                                  <button
                                    className="btn-secondary"
                                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                                    onClick={() => setSelectedSubscription(sub)}
                                  >
                                    Details
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="card-grid">
                      {filteredSubscriptions.map(sub => (
                        <div
                          key={sub.id}
                          className="menu-card"
                          style={{ cursor: 'pointer', position: 'relative' }}
                          onClick={() => setSelectedSubscription(sub)}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                            <div>
                              <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--primary-color)', letterSpacing: '0.5px' }}>
                                Plan #{sub.id} • {sub.meal_type || 'Lunch'}
                              </span>
                              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: '700', marginTop: '2px' }}>
                                {sub.item_name}
                              </h3>
                            </div>
                            <span className={`status-badge ${sub.status === 'active' ? 'active' : sub.status === 'completed' ? 'true' : 'inactive'}`}>
                              {sub.status}
                            </span>
                          </div>

                          <div style={{ borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', padding: '12px 0', margin: '8px 0', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                            <div className="detail-row" style={{ alignItems: 'center' }}>
                              {sub.user_profile_image ? (
                                <img
                                  src={sub.user_profile_image}
                                  alt={sub.user_name}
                                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
                                />
                              ) : (
                                <Users size={16} color="var(--primary-color)" />
                              )}
                              <span style={{ fontWeight: '600' }}>Consumer:</span>
                              <span>{sub.user_name} ({sub.user_phone || 'No Phone'})</span>
                            </div>
                            <div className="detail-row" style={{ alignItems: 'center' }}>
                              {sub.kitchen_profile_image ? (
                                <img
                                  src={sub.kitchen_profile_image}
                                  alt={sub.kitchen_name}
                                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
                                />
                              ) : (
                                <Store size={16} color="var(--primary-color)" />
                              )}
                              <span style={{ fontWeight: '600' }}>Kitchen:</span>
                              <span style={{ fontWeight: '700', color: 'var(--primary-color)' }}>{sub.kitchen_name}</span>
                            </div>
                            <div className="detail-row">
                              <Calendar size={16} color="var(--text-muted)" />
                              <span style={{ fontWeight: '600' }}>Duration:</span>
                              <span>{sub.total_days || sub.total_meals} Days ({sub.start_date || 'N/A'} to {sub.end_date || 'N/A'})</span>
                            </div>
                          </div>

                          <div className="card-actions" style={{ paddingTop: '8px' }}>
                            <span className="menu-price">₹{sub.total_amount?.toLocaleString('en-IN')}</span>
                            <span style={{ fontSize: '0.75rem', fontWeight: '600', color: sub.payment_status === 'paid' ? '#16a34a' : '#d97706', background: sub.payment_status === 'paid' ? '#f0fdf4' : '#fefbeb', padding: '4px 8px', borderRadius: '6px' }}>
                              Payment: {sub.payment_status?.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'reviews' && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh', gap: '16px' }}>
                  <Star size={64} color="var(--text-muted)" style={{ opacity: 0.5 }} />
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '700' }}>Reviews Screen is under development</h3>
                  <p style={{ color: 'var(--text-muted)' }}>Moderation logs and user feedback metrics will appear here.</p>
                </div>
              )}

              {activeTab === 'cities' && (
                <div>
                  <div className="page-header">
                    <div className="page-title">
                      <h2>Serviceable Cities</h2>
                      <p>Manage cities, districts, and states where Tiffinzy services are active.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button className="btn-primary" onClick={() => setIsAddCityOpen(true)}>
                        <Plus size={16} />
                        <span>Add New City</span>
                      </button>
                      <button className="btn-refresh" onClick={() => fetchAllData(true)}>
                        <RefreshCw size={16} />
                        <span>Sync Cities</span>
                      </button>
                    </div>
                  </div>

                  <div className="card-section">
                    <div className="table-responsive">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>City Name</th>
                            <th>District</th>
                            <th>State</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredCities.length === 0 ? (
                            <tr>
                              <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                                No cities found matching your search.
                              </td>
                            </tr>
                          ) : (
                            filteredCities.map(city => (
                              <tr key={city.id}>
                                <td style={{ fontWeight: 'bold' }}>#{city.id}</td>
                                <td style={{ fontWeight: '600' }}>{city.name}</td>
                                <td>{city.district}</td>
                                <td>{city.state}</td>
                                <td>
                                  <span className={`status-badge active`} style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                                    Active
                                  </span>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                      className="btn-secondary"
                                      style={{
                                        padding: '6px 12px',
                                        fontSize: '0.8rem',
                                        color: 'var(--primary-color)',
                                        borderColor: 'var(--primary-color)',
                                        opacity: '0.9'
                                      }}
                                      onClick={() => {
                                        setEditingCity(city);
                                        setEditCityName(city.name || '');
                                        setEditCityDistrict(city.district || '');
                                        setEditCityState(city.state || '');
                                        setIsEditCityOpen(true);
                                      }}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      className="btn-secondary"
                                      style={{
                                        padding: '6px 12px',
                                        fontSize: '0.8rem',
                                        color: '#ef4444',
                                        borderColor: 'rgba(239, 68, 68, 0.2)',
                                        backgroundColor: 'rgba(239, 68, 68, 0.05)'
                                      }}
                                      onClick={() => handleDeleteCity(city.id)}
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh', gap: '16px' }}>
                  <Settings size={64} color="var(--text-muted)" style={{ opacity: 0.5 }} />
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: '700' }}>Settings Screen is under development</h3>
                  <p style={{ color: 'var(--text-muted)' }}>Configure email templates, rates, and API keys here.</p>
                </div>
              )}
            </>
          )}

        </div>
      </main>

      {/* 📦 Detail Vendor Modal */}
      {selectedVendor && (
        <div className="modal-overlay" onClick={() => setSelectedVendor(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <h3>Kitchen Profile: {selectedVendor.kitchen_name || 'Partner Details'}</h3>
              </div>
              <button className="modal-close" onClick={() => setSelectedVendor(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-details-grid">
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '10px' }}>
                  {selectedVendor.profile_image ? (
                    <img
                      src={selectedVendor.profile_image}
                      alt={selectedVendor.name}
                      style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="card-avatar" style={{ width: '64px', height: '64px', fontSize: '1.5rem' }}>
                      {selectedVendor.name ? selectedVendor.name[0].toUpperCase() : 'V'}
                    </div>
                  )}
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '700' }}>{selectedVendor.name}</h2>
                    <p style={{ color: 'var(--text-muted)' }}>Vendor ID: #{selectedVendor.id}</p>
                  </div>
                </div>

                <div>
                  <h4 className="detail-section-title">Earning & Performance Summary</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', padding: '12px 0' }}>
                    <div style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff', padding: '14px', borderRadius: '10px', boxShadow: 'var(--shadow-sm)' }}>
                      <span style={{ fontSize: '0.75rem', opacity: 0.9, fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Total Earnings</span>
                      <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginTop: '4px' }}>₹{selectedVendor.total_earnings?.toLocaleString('en-IN') || 0}</h3>
                    </div>
                    <div style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', color: '#fff', padding: '14px', borderRadius: '10px', boxShadow: 'var(--shadow-sm)' }}>
                      <span style={{ fontSize: '0.75rem', opacity: 0.9, fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Wallet Balance</span>
                      <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginTop: '4px' }}>₹{selectedVendor.wallet_balance?.toLocaleString('en-IN') || 0}</h3>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Total Orders</span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '700', marginTop: '4px', color: 'var(--text-main)' }}>{selectedVendor.total_orders || 0}</h3>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '10px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', display: 'block' }}>Active Subscriptions</span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '700', marginTop: '4px', color: 'var(--text-main)' }}>{selectedVendor.active_subscriptions_count || 0}</h3>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="detail-section-title">Contact Channels</h4>
                  <div style={{ padding: '12px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="detail-row">
                      <Mail size={16} />
                      <span style={{ fontWeight: '600' }}>Email:</span>
                      <span>{selectedVendor.email}</span>
                    </div>
                    <div className="detail-row">
                      <Phone size={16} />
                      <span style={{ fontWeight: '600' }}>Phone:</span>
                      <span>{selectedVendor.phone || 'Not listed'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="detail-section-title">Operation Details</h4>
                  <div style={{ padding: '12px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="detail-row">
                      <MapPin size={16} />
                      <span style={{ fontWeight: '600' }}>Full Address:</span>
                      <span>{selectedVendor.address || 'Not listed'}</span>
                    </div>
                    {selectedVendor.building_name && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>Building:</span>
                        <span>{selectedVendor.building_name}</span>
                      </div>
                    )}
                    {selectedVendor.street && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>Street:</span>
                        <span>{selectedVendor.street}</span>
                      </div>
                    )}
                    {selectedVendor.landmark && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>Landmark:</span>
                        <span>{selectedVendor.landmark}</span>
                      </div>
                    )}
                    {selectedVendor.area && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>Area:</span>
                        <span>{selectedVendor.area}</span>
                      </div>
                    )}
                    {selectedVendor.taluka && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>Taluka:</span>
                        <span>{selectedVendor.taluka}</span>
                      </div>
                    )}
                    {selectedVendor.district && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>District (Dist):</span>
                        <span>{selectedVendor.district}</span>
                      </div>
                    )}
                    {selectedVendor.city && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>City:</span>
                        <span>{selectedVendor.city}</span>
                      </div>
                    )}
                    {selectedVendor.state && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>State:</span>
                        <span>{selectedVendor.state}</span>
                      </div>
                    )}
                    {selectedVendor.pincode && (
                      <div className="detail-row">
                        <span style={{ width: '16px' }}></span>
                        <span style={{ fontWeight: '600' }}>Pincode:</span>
                        <span>{selectedVendor.pincode}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="detail-section-title">Administrative Actions</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px' }}>
                    <div className="toggle-switch-wrapper">
                      <span className="switch-label">Live App Status (Is Active)</span>
                      <label className="switch">
                        <input
                          type="checkbox"
                          checked={selectedVendor.is_active || false}
                          onChange={() => handleToggleVendorStatus(selectedVendor.id, selectedVendor.is_active)}
                        />
                        <span className="slider"></span>
                      </label>
                    </div>

                    <div className="toggle-switch-wrapper">
                      <span className="switch-label">Verified Partner Badge (Is Verified)</span>
                      <label className="switch">
                        <input
                          type="checkbox"
                          checked={selectedVendor.is_verified || false}
                          onChange={() => handleToggleVendorVerification(selectedVendor.id, selectedVendor.is_verified)}
                        />
                        <span className="slider"></span>
                      </label>
                    </div>
                  </div>
                </div>

              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedVendor(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* 📦 Detail Item Modal */}
      {selectedItem && (
        <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
          <div className="modal-content" style={{ maxWidth: '650px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <h3>Food Item Profile & Catalog Specifications</h3>
              </div>
              <button className="modal-close" onClick={() => setSelectedItem(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-details-grid" style={{ gap: '16px' }}>
                <div className="menu-image-container" style={{ height: '220px', borderRadius: '12px', overflow: 'hidden' }}>
                  {selectedItem.photos && selectedItem.photos.length > 0 ? (
                    <img
                      src={selectedItem.photos[0]}
                      alt={selectedItem.item_name || selectedItem.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="menu-image-placeholder">
                      <Utensils size={40} color="var(--text-muted)" />
                      <span>Food Image not uploaded</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '800', margin: 0 }}>
                      {selectedItem.item_name || selectedItem.name || 'Unnamed Item'}
                    </h2>
                    <p style={{ color: 'var(--primary-color)', fontWeight: '700', fontSize: '0.95rem', marginTop: '4px' }}>
                      🍳 {selectedItem.restaurant_name || selectedItem.kitchen_name || 'Kitchen Partner'}
                      {selectedItem.vendor_phone && <span style={{ color: 'var(--text-muted)', fontWeight: 'normal', fontSize: '0.85rem' }}> ({selectedItem.vendor_phone})</span>}
                    </p>
                  </div>
                  <span className={`status-badge ${selectedItem.is_verified ? 'true' : 'false'}`}>
                    {selectedItem.is_verified ? 'Approved' : 'Pending Verification'}
                  </span>
                </div>

                {/* Price & Discount Card */}
                <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Base Price</span>
                    <span style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--primary-color)' }}>₹{selectedItem.price}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Discount Price</span>
                    <span style={{ fontSize: '1.4rem', fontWeight: '800', color: selectedItem.discount_price ? '#16a34a' : 'var(--text-muted)' }}>
                      {selectedItem.discount_price ? `₹${selectedItem.discount_price}` : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Discount %</span>
                    <span style={{ fontSize: '1.4rem', fontWeight: '800', color: selectedItem.discount_percentage ? '#16a34a' : 'var(--text-muted)' }}>
                      {selectedItem.discount_percentage ? `${selectedItem.discount_percentage}%` : '0%'}
                    </span>
                  </div>
                </div>

                {/* Meal & Dietary Badges */}
                <div>
                  <h4 className="detail-section-title">Meal & Dietary Categories</h4>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '6px' }}>
                    <span style={{ background: 'var(--primary-light)', color: 'var(--primary-color)', padding: '6px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '0.85rem' }}>
                      Meal: {selectedItem.meal_type || 'General'}
                    </span>
                    {Array.isArray(selectedItem.dietary_categories) && selectedItem.dietary_categories.length > 0 ? (
                      selectedItem.dietary_categories.map((cat, idx) => (
                        <span key={idx} style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', padding: '6px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '0.85rem' }}>
                          🌱 {cat}
                        </span>
                      ))
                    ) : selectedItem.category ? (
                      <span style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', padding: '6px 12px', borderRadius: '20px', fontWeight: '700', fontSize: '0.85rem' }}>
                        🌱 {selectedItem.category}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Fulfillment & Booking Window */}
                <div>
                  <h4 className="detail-section-title">Fulfillment & Booking Specifications</h4>
                  <div className="card-details" style={{ fontSize: '0.85rem', marginTop: '6px' }}>
                    <div className="detail-row">
                      <span style={{ fontWeight: '700' }}>Service Options:</span>
                      <span>
                        {selectedItem.is_pickup ? '✅ Pickup Allowed ' : '❌ No Pickup '} | {selectedItem.is_delivery ? '✅ Delivery Allowed ' : '❌ No Delivery '} | {selectedItem.is_subscribable ? '✅ Subscribable Plan' : '❌ Single Orders Only'}
                      </span>
                    </div>
                    <div className="detail-row">
                      <span style={{ fontWeight: '700' }}>Booking Window:</span>
                      <span>⏰ {selectedItem.booking_opens_at || '00:00'} to {selectedItem.booking_closes_at || '23:59'}</span>
                    </div>
                    <div className="detail-row">
                      <span style={{ fontWeight: '700' }}>Daily Capacity:</span>
                      <span>📦 Max {selectedItem.max_quantity || 50} Portions / Day</span>
                    </div>
                    {Array.isArray(selectedItem.available_days) && selectedItem.available_days.length > 0 && (
                      <div className="detail-row">
                        <span style={{ fontWeight: '700' }}>Available Days:</span>
                        <span>🗓️ {selectedItem.available_days.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ingredients */}
                {selectedItem.ingredients && (
                  <div>
                    <h4 className="detail-section-title">Ingredients</h4>
                    <p style={{ color: 'var(--text-main)', fontSize: '0.9rem', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', marginTop: '4px' }}>
                      {selectedItem.ingredients}
                    </p>
                  </div>
                )}

                {/* Description */}
                <div>
                  <h4 className="detail-section-title">Item Description</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
                    {selectedItem.description || 'No description provided by kitchen partner.'}
                  </p>
                </div>

                {/* Admin Approval Switch */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontWeight: '700', fontSize: '0.95rem', display: 'block' }}>Listing Approval Status</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Approve or reject this item for live client mobile apps</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={selectedItem.is_verified || false}
                      onChange={() => {
                        handleToggleItemVerification(selectedItem.id, selectedItem.is_verified);
                        setSelectedItem({ ...selectedItem, is_verified: !selectedItem.is_verified });
                      }}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* 📦 Add City Modal */}
      {isAddCityOpen && (
        <div className="modal-overlay" onClick={() => setIsAddCityOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Add Serviceable City</h3>
              <button className="btn-icon" onClick={() => setIsAddCityOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-main)' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddCity} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>City Name</label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
                  placeholder="e.g. Ahmedabad"
                  value={newCityName}
                  onChange={e => setNewCityName(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>District</label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
                  placeholder="e.g. Ahmedabad"
                  value={newCityDistrict}
                  onChange={e => setNewCityDistrict(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>State</label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
                  placeholder="e.g. Gujarat"
                  value={newCityState}
                  onChange={e => setNewCityState(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn-secondary" onClick={() => setIsAddCityOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Add City</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 📦 Edit City Modal */}
      {isEditCityOpen && (
        <div className="modal-overlay" onClick={() => setIsEditCityOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Edit Serviceable City</h3>
              <button className="btn-icon" onClick={() => setIsEditCityOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-main)' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditCity} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>City Name</label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
                  placeholder="e.g. Ahmedabad"
                  value={editCityName}
                  onChange={e => setEditCityName(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>District</label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
                  placeholder="e.g. Ahmedabad"
                  value={editCityDistrict}
                  onChange={e => setEditCityDistrict(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted)' }}>State</label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-color)', color: 'var(--text-main)', outline: 'none' }}
                  placeholder="e.g. Gujarat"
                  value={editCityState}
                  onChange={e => setEditCityState(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn-secondary" onClick={() => setIsEditCityOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 📦 Detail Order Modal */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <div className="modal-title">
                <h3>Order Details: #{selectedOrder.id}</h3>
              </div>
              <button className="modal-close" onClick={() => setSelectedOrder(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxHeight: '75vh', overflowY: 'auto', padding: '24px' }}>

              {/* Order Status & Info */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                <div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ordered On</p>
                  <h4 style={{ fontSize: '1rem', fontWeight: '600' }}>{selectedOrder.order_date || 'N/A'}</h4>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status</p>
                  <span className={`status-badge ${selectedOrder.order_status || 'pending'}`} style={{ fontSize: '0.85rem', padding: '6px 12px' }}>
                    {selectedOrder.order_status ? selectedOrder.order_status.replace('_', ' ').toUpperCase() : 'PENDING'}
                  </span>
                </div>
              </div>

              {/* Customer details */}
              <div>
                <h4 className="detail-section-title">Customer Information</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <Users size={16} color="var(--text-muted)" />
                    <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Name:</span>
                    <span style={{ fontSize: '0.9rem' }}>{selectedOrder.user_name || 'Platform Customer'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <Phone size={16} color="var(--text-muted)" />
                    <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Phone:</span>
                    <span style={{ fontSize: '0.9rem' }}>{selectedOrder.user_phone || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <MapPin size={16} color="var(--text-muted)" style={{ marginTop: '2px' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Delivery Address:</span>
                      <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        {selectedOrder.delivery_address || 'N/A'}, {selectedOrder.delivery_city || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Menu details */}
              <div>
                <h4 className="detail-section-title">Menu Item Ordered</h4>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center', paddingTop: '10px' }}>
                  {selectedOrder.item_image ? (
                    <img
                      src={selectedOrder.item_image}
                      alt={selectedOrder.item_name}
                      style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="card-avatar" style={{ width: '80px', height: '80px', borderRadius: '12px', fontSize: '1.8rem' }}>
                      {selectedOrder.item_name ? selectedOrder.item_name[0].toUpperCase() : 'I'}
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>{selectedOrder.item_name}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Meal Type: {selectedOrder.meal_type || 'N/A'}</p>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Quantity: {selectedOrder.quantity || 1} x ₹{selectedOrder.item_price || '0.00'}</p>
                  </div>
                </div>
              </div>

              {/* Subscription details */}
              {selectedOrder.is_subscription && (
                <div style={{ backgroundColor: 'rgba(var(--primary-rgb), 0.05)', padding: '16px', borderRadius: '12px', border: '1px dashed var(--primary-color)' }}>
                  <h4 style={{ color: 'var(--primary-color)', fontSize: '0.95rem', fontWeight: '700', marginBottom: '8px' }}>Subscription Plan Details</h4>
                  <p style={{ fontSize: '0.85rem' }}><strong>Duration:</strong> {selectedOrder.subscription_days ? `${selectedOrder.subscription_days} Days` : 'N/A'}</p>
                  <p style={{ fontSize: '0.85rem', marginTop: '4px' }}><strong>Details:</strong> {selectedOrder.delivery_instructions}</p>
                </div>
              )}

              {/* Pricing breakdown */}
              <div>
                <h4 className="detail-section-title">Pricing Breakdown</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Base Total ({selectedOrder.quantity} x ₹{selectedOrder.item_price})</span>
                    <span>₹{(parseFloat(selectedOrder.item_price || 0) * (selectedOrder.quantity || 1)).toFixed(2)}</span>
                  </div>
                  {parseFloat(selectedOrder.discount_amount || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#10b981' }}>
                      <span>Discount</span>
                      <span>-₹{selectedOrder.discount_amount}</span>
                    </div>
                  )}
                  {parseFloat(selectedOrder.handling_fee || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Handling Fee</span>
                      <span>₹{selectedOrder.handling_fee}</span>
                    </div>
                  )}
                  {parseFloat(selectedOrder.platform_fee || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Platform Fee</span>
                      <span>₹{selectedOrder.platform_fee}</span>
                    </div>
                  )}
                  {parseFloat(selectedOrder.gst_amount || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>GST Tax</span>
                      <span>₹{selectedOrder.gst_amount}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '12px', fontWeight: '700', fontSize: '1.05rem' }}>
                    <span>Gross Total</span>
                    <span style={{ color: 'var(--primary-color)' }}>₹{selectedOrder.total_amount}</span>
                  </div>
                </div>
              </div>

              {/* Payment details */}
              <div>
                <h4 className="detail-section-title">Payment Info</h4>
                <div style={{ display: 'flex', gap: '24px', paddingTop: '8px' }}>
                  <div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Method</p>
                    <span style={{ fontWeight: '600', fontSize: '0.9rem', textTransform: 'uppercase' }}>{selectedOrder.payment_method || 'Online'}</span>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Payment Status</p>
                    <span className={`status-badge ${selectedOrder.payment_status || 'pending'}`} style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                      {selectedOrder.payment_status || 'Pending'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Instructions */}
              {(selectedOrder.cooking_instructions || selectedOrder.delivery_instructions) && (
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                  <h4 className="detail-section-title">Instructions</h4>
                  {selectedOrder.cooking_instructions && (
                    <div style={{ marginTop: '8px' }}>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Cooking Instructions</p>
                      <p style={{ fontSize: '0.9rem', fontStyle: 'italic' }}>"{selectedOrder.cooking_instructions}"</p>
                    </div>
                  )}
                  {selectedOrder.delivery_instructions && !selectedOrder.is_subscription && (
                    <div style={{ marginTop: '8px' }}>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Delivery Instructions</p>
                      <p style={{ fontSize: '0.9rem', fontStyle: 'italic' }}>"{selectedOrder.delivery_instructions}"</p>
                    </div>
                  )}
                </div>
              )}

            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedOrder(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* 📅 Subscription Detail Modal */}
      {selectedSubscription && (
        <div className="modal-overlay" onClick={() => setSelectedSubscription(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <h3>Subscription Details #{selectedSubscription.id}</h3>
              </div>
              <button className="modal-close" onClick={() => setSelectedSubscription(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-details-grid">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: '700' }}>{selectedSubscription.item_name}</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Meal Type: {selectedSubscription.meal_type}</p>
                  </div>
                  <span className={`status-badge ${selectedSubscription.status === 'active' ? 'active' : 'inactive'}`} style={{ fontSize: '0.9rem', padding: '6px 12px' }}>
                    {selectedSubscription.status}
                  </span>
                </div>

                <div>
                  <h4 className="detail-section-title">Consumer Information</h4>
                  <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="detail-row">
                      <Users size={16} />
                      <span style={{ fontWeight: '600' }}>Name:</span>
                      <span>{selectedSubscription.user_name}</span>
                    </div>
                    <div className="detail-row">
                      <Phone size={16} />
                      <span style={{ fontWeight: '600' }}>Phone:</span>
                      <span>{selectedSubscription.user_phone || 'N/A'}</span>
                    </div>
                    <div className="detail-row">
                      <Mail size={16} />
                      <span style={{ fontWeight: '600' }}>Email:</span>
                      <span>{selectedSubscription.user_email || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="detail-section-title">Kitchen & Vendor Information</h4>
                  <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="detail-row">
                      <Store size={16} />
                      <span style={{ fontWeight: '600' }}>Kitchen Name:</span>
                      <span>{selectedSubscription.kitchen_name}</span>
                    </div>
                    {selectedSubscription.vendor_name && (
                      <div className="detail-row">
                        <UserCheck size={16} />
                        <span style={{ fontWeight: '600' }}>Vendor Name:</span>
                        <span>{selectedSubscription.vendor_name}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="detail-section-title">Subscription Plan Details</h4>
                  <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="detail-row">
                      <Calendar size={16} />
                      <span style={{ fontWeight: '600' }}>Duration:</span>
                      <span>{selectedSubscription.total_days || selectedSubscription.total_meals} Days</span>
                    </div>
                    <div className="detail-row">
                      <Info size={16} />
                      <span style={{ fontWeight: '600' }}>Start Date:</span>
                      <span>{selectedSubscription.start_date || 'N/A'}</span>
                    </div>
                    <div className="detail-row">
                      <Info size={16} />
                      <span style={{ fontWeight: '600' }}>End Date:</span>
                      <span>{selectedSubscription.end_date || 'N/A'}</span>
                    </div>
                    <div className="detail-row">
                      <DollarSign size={16} />
                      <span style={{ fontWeight: '600' }}>Total Amount:</span>
                      <span style={{ fontWeight: '700', color: 'var(--primary-color)' }}>₹{selectedSubscription.total_amount?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="detail-row">
                      <ShieldCheck size={16} />
                      <span style={{ fontWeight: '600' }}>Payment Status:</span>
                      <span style={{ textTransform: 'uppercase', fontWeight: '700', color: selectedSubscription.payment_status === 'paid' ? '#16a34a' : '#d97706' }}>
                        {selectedSubscription.payment_status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedSubscription(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* 📦 Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="modal-overlay" onClick={() => setShowLogoutConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <div className="modal-title">
                <h3>Confirm Logout</h3>
              </div>
              <button className="modal-close" onClick={() => setShowLogoutConfirm(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Are you sure you want to log out of the Tiffinzy Admin Dashboard?
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
              <button className="btn-danger" onClick={handleLogout}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* 📲 Toast Notification banner */}
      {toast && (
        <div className={`toast-notification ${toast.type}`}>
          {toast.type === 'success' ? <Check size={18} color="var(--success)" /> : <X size={18} color="var(--danger)" />}
          <span>{toast.message}</span>
        </div>
      )}

    </div>
  );
}
