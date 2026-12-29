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
  Compass,
  Activity,
  UserX,
  Clapperboard,
  Headphones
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
        window.location.assign('/help-desk');
      }
      return;
    }
    setActiveTab(tab);
    setSearchQuery('');
    if (onClose) onClose();
  };

  const navGroups = [
    {
      title: 'Overview & Insights',
      items: [
        { id: 'dashboard', label: 'Super Dashboard', icon: LayoutDashboard },
        { id: 'user_analytics', label: 'Platform Analytics', icon: Activity },
        {
          id: 'help_support',
          label: 'Help & Support Desk',
          icon: Headphones,
          badge: helpSupportBadgeCount,
          highlightBadge: helpSupportBadgeCount > 0
        },
      ]
    },
    {
      title: 'Commerce & Partners',
      items: [
        { id: 'orders', label: 'All Orders', icon: ShoppingBag },
        { id: 'vendors', label: 'All Kitchens', icon: Store },
        { id: 'customers', label: 'Customers', icon: Users },
        { id: 'subscriptions', label: 'Subscriptions', icon: Calendar },
        { id: 'menu', label: 'Menu Items', icon: Utensils },
        { id: 'master_extras', label: 'Add Extras Items', icon: Layers },
        { id: 'hero_banners', label: 'Home Hero Media', icon: Clapperboard },
      ]
    },
    {
      title: 'Governance & Cities',
      items: [
        {
          id: 'city_admin_requests',
          label: 'Requests to City Admin',
          icon: UserCheck,
          badge: pendingRequestsCount,
          highlightBadge: true
        },
        { id: 'city_admins_table', label: 'City Admins Table', icon: Building2 },
        { id: 'cities', label: 'Cities & Regions', icon: MapPin },
        { id: 'area_surveys', label: 'Area Demand Surveys', icon: Compass },
      ]
    },
    {
      title: 'Approvals & System',
      items: [
        { id: 'address_requests', label: 'Address Requests', icon: MapPin, badge: pendingAddressCount },
        { id: 'doc_requests', label: 'Document KYC Requests', icon: FileCheck, badge: pendingDocCount },
        { id: 'item_deletions', label: 'Item Deletions', icon: Trash2, badge: pendingItemDeletionCount },
        { id: 'account_deletions', label: 'Account Deletions', icon: UserX, badge: pendingAccountDeletionCount },
        { id: 'reviews', label: 'Reviews & Ratings', icon: Star },
        { id: 'settings', label: 'Platform Settings', icon: Settings },
      ]
    }
  ];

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
              <span style={{ fontSize: '0.64rem', color: '#a5b4fc', fontWeight: '800', letterSpacing: '0.8px' }}>
                SUPER ADMIN HQ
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
            <button className="sidebar-close-btn" onClick={onClose} aria-label="Close menu" style={{ color: '#cbd5e1' }}>
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="sidebar-menu">
          {navGroups.map((group) => (
            <div key={group.title}>
              {!isCollapsed && <div className="sidebar-section-label">{group.title}</div>}
              {group.items.map((item) => {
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
                    <Icon size={18} />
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
                          fontSize: '0.68rem',
                          fontWeight: '800',
                          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25)'
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          <button className="menu-item menu-item-logout" title={isCollapsed ? 'Logout' : undefined} onClick={() => { setShowLogoutConfirm(true); if (onClose) onClose(); }}>
            <LogOut size={18} />
            {!isCollapsed && <span>Super Admin Logout</span>}
          </button>
        </nav>
      </aside>
    </>
  );
}
