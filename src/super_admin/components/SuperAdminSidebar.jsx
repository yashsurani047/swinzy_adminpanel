import React from 'react';
import {
  LayoutDashboard,
  UserCheck,
  Building2,
  ShoppingBag,
  Store,
  Utensils,
  Layers,
  Users,
  Calendar,
  Star,
  MapPin,
  FileCheck,
  Settings,
  LogOut,
  X,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Compass,
  Activity,
  UserX,
  Clapperboard
} from 'lucide-react';

export default function SuperAdminSidebar({
  activeTab,
  setActiveTab,
  setSearchQuery,
  pendingRequestsCount = 0,
  pendingAddressCount = 0,
  pendingDocCount = 0,
  pendingItemDeletionCount = 0,
  pendingAccountDeletionCount = 0,
  setShowLogoutConfirm,
  isOpen = false,
  onClose,
  isCollapsed = false,
  setIsCollapsed
}) {
  const handleNavClick = (tab) => {
    setActiveTab(tab);
    setSearchQuery('');
    if (onClose) onClose();
  };

  const navItems = [
    { id: 'dashboard', label: 'Super Dashboard', icon: LayoutDashboard },
    // NEW: Dedicated Tab for Requests to City Admin with pending badge!
    { 
      id: 'city_admin_requests', 
      label: 'Requests to City Admin', 
      icon: UserCheck, 
      badge: pendingRequestsCount, 
      highlightBadge: true 
    },
    // Dedicated Tab for Approved City Admins Table
    { 
      id: 'city_admins_table', 
      label: 'City Admins Table', 
      icon: Building2 
    },
    { id: 'orders', label: 'All Orders', icon: ShoppingBag },
    { id: 'vendors', label: 'All Kitchens', icon: Store },
    { id: 'menu', label: 'Menu Items', icon: Utensils },
    { id: 'master_extras', label: 'Add Extras Items', icon: Layers },
    { id: 'hero_banners', label: 'Home Hero Media', icon: Clapperboard },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'user_analytics', label: 'User Analytics', icon: Activity },
    { id: 'subscriptions', label: 'Subscriptions', icon: Calendar },
    { id: 'cities', label: 'Cities & Regions', icon: MapPin },
    { id: 'area_surveys', label: 'Area Demand Surveys', icon: Compass },
    { id: 'address_requests', label: 'Address Requests', icon: MapPin, badge: pendingAddressCount },
    { id: 'doc_requests', label: 'Document KYC Requests', icon: FileCheck, badge: pendingDocCount },
    { id: 'item_deletions', label: 'Item Deletions', icon: Trash2, badge: pendingItemDeletionCount },
    { id: 'account_deletions', label: 'Account Deletions', icon: UserX, badge: pendingAccountDeletionCount },
    { id: 'reviews', label: 'Reviews & Ratings', icon: Star },
    { id: 'settings', label: 'Platform Settings', icon: Settings },
  ];

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon-bg" style={{ background: 'linear-gradient(135deg, #6200ee, #3700b3)' }}>
            <ShieldCheck size={20} color="#fff" />
          </div>
          {!isCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="logo-text">TIFFINZY</span>
              <span style={{ fontSize: '0.65rem', color: 'var(--primary-color)', fontWeight: '800', letterSpacing: '0.6px' }}>
                SUPER ADMIN PORTAL
              </span>
            </div>
          )}

          {setIsCollapsed && !isOpen && (
            <button
              className="sidebar-collapse-btn"
              onClick={() => setIsCollapsed(!isCollapsed)}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          )}

          {isOpen && (
            <button className="sidebar-close-btn" onClick={onClose} aria-label="Close menu">
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="sidebar-menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`menu-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNavClick(item.id)}
                data-title={item.label}
                title={isCollapsed ? item.label : undefined}
                style={{ position: 'relative' }}
              >
                <Icon size={19} />
                {!isCollapsed && <span>{item.label}</span>}
                
                {item.badge > 0 && (
                  <span
                    style={{
                      marginLeft: isCollapsed ? '0' : 'auto',
                      position: isCollapsed ? 'absolute' : 'static',
                      top: isCollapsed ? '4px' : undefined,
                      right: isCollapsed ? '4px' : undefined,
                      backgroundColor: item.highlightBadge ? '#f59e0b' : '#ef4444',
                      color: '#ffffff',
                      borderRadius: '10px',
                      padding: '2px 7px',
                      fontSize: '0.7rem',
                      fontWeight: '800',
                      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)'
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <button className="menu-item menu-item-logout" title={isCollapsed ? 'Logout' : undefined} onClick={() => { setShowLogoutConfirm(true); if (onClose) onClose(); }}>
            <LogOut size={19} />
            {!isCollapsed && <span>Super Admin Logout</span>}
          </button>
        </nav>
      </aside>
    </>
  );
}
