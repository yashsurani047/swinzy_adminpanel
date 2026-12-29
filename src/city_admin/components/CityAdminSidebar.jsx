import React from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Store,
  Utensils,
  Users,
  Calendar,
  MapPin,
  FileCheck,
  Trash2,
  Settings,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  Building2,
  UserX,
  Activity,
  Headphones
} from 'lucide-react';

export default function CityAdminSidebar({
  activeTab,
  setActiveTab,
  setSearchQuery,
  currentCityAdmin,
  pendingAddressCount = 0,
  pendingDocCount = 0,
  pendingItemDeletionCount = 0,
  pendingAccountDeletionCount = 0,
  helpSupportBadgeCount = 0,
  onOpenHelpDesk = null,
  setShowLogoutConfirm,
  isOpen = false,
  onClose,
  isCollapsed = false,
  setIsCollapsed
}) {
  const handleNavClick = (tab) => {
    if (tab === 'help_support') {
      if (onClose) onClose();
      if (onOpenHelpDesk) {
        onOpenHelpDesk();
      } else {
        const city = currentCityAdmin?.city_name
          ? `?city=${encodeURIComponent(currentCityAdmin.city_name)}`
          : '';
        window.location.assign(`https://swinzy-admin.vercel.app/help-desk${city}`);
      }
      return;
    }
    setActiveTab(tab);
    setSearchQuery('');
    if (onClose) onClose();
  };

  const navItems = [
    { id: 'dashboard', label: 'City Dashboard', icon: LayoutDashboard },
    { id: 'user_analytics', label: 'City Analytics & Data', icon: Activity },
    { id: 'help_support', label: 'Help & Support Desk', icon: Headphones, badge: helpSupportBadgeCount },
    { id: 'orders', label: 'City Orders', icon: ShoppingBag, permission: 'can_manage_orders' },
    { id: 'vendors', label: 'City Kitchens', icon: Store, permission: 'can_manage_vendors' },
    { id: 'menu', label: 'Menu Dishes', icon: Utensils, permission: 'can_manage_menu' },
    { id: 'customers', label: 'City Customers', icon: Users, permission: 'can_view_customers' },
    { id: 'subscriptions', label: 'Meal Subscriptions', icon: Calendar, permission: 'can_manage_subscriptions' },
    { id: 'address_requests', label: 'Address Requests', icon: MapPin, badge: pendingAddressCount, permission: 'can_manage_address_requests' },
    { id: 'doc_requests', label: 'Document KYC', icon: FileCheck, badge: pendingDocCount, permission: 'can_manage_documents' },
    { id: 'item_deletions', label: 'Item Deletions', icon: Trash2, badge: pendingItemDeletionCount, permission: 'can_manage_item_deletions' },
    { id: 'account_deletions', label: 'Account Deletions', icon: UserX, badge: pendingAccountDeletionCount },
    { id: 'settings', label: 'My City Profile', icon: Settings },
  ];

  // Filter based on granted permissions
  const filteredNavItems = navItems.filter(item => {
    if (!item.permission) return true;
    if (!currentCityAdmin?.permissions) return true;
    return currentCityAdmin.permissions.includes(item.permission);
  });

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo">
          <img
            src="/swinzy-logo.svg"
            alt="Swinzy Logo"
            style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0, boxShadow: '0 4px 12px rgba(200, 6, 30, 0.35)' }}
          />
          {!isCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="logo-text">SWINZY</span>
              <span style={{ fontSize: '0.68rem', color: '#fb923c', fontWeight: '800', letterSpacing: '0.5px' }}>
                {currentCityAdmin?.city_name?.toUpperCase() || 'CITY'} ADMIN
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

        {/* City Scope Tag */}
        {!isCollapsed && currentCityAdmin && (
          <div style={{
            margin: '8px 12px 14px',
            padding: '10px 12px',
            background: 'rgba(234, 88, 12, 0.08)',
            border: '1px solid rgba(234, 88, 12, 0.2)',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Building2 size={16} color="#ea580c" />
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: '800', color: '#ea580c', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                📍 {currentCityAdmin.city_name} Region
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                {currentCityAdmin.role_title || 'Authorized City Admin'}
              </div>
            </div>
          </div>
        )}

        <nav className="sidebar-menu">
          {filteredNavItems.map((item) => {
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
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                      borderRadius: '10px',
                      padding: '2px 7px',
                      fontSize: '0.7rem',
                      fontWeight: '800'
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
            {!isCollapsed && <span>Logout</span>}
          </button>
        </nav>
      </aside>
    </>
  );
}
