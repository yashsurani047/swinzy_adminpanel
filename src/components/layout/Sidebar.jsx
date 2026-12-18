import React from 'react';
import {
  LayoutDashboard,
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
  Building2
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  setActiveTab,
  setSearchQuery,
  pendingAddressCount = 0,
  pendingDocCount = 0,
  pendingItemDeletionCount = 0,
  setShowLogoutConfirm,
  isOpen = false,
  onClose,
  isCollapsed = false,
  setIsCollapsed,
  currentPartner = null,
  isSuperAdmin = true
}) {
  const handleNavClick = (tab) => {
    setActiveTab(tab);
    setSearchQuery('');
    if (onClose) onClose();
  };

  // Define master navigation list with authority requirements
  const masterNavItems = [
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      icon: LayoutDashboard,
      alwaysShow: true 
    },
    // Super Admin Exclusive Tab: City Partners Authority Management
    { 
      id: 'city_partners', 
      label: 'City Partners', 
      icon: ShieldCheck, 
      superAdminOnly: true,
      badgeText: 'SUB-ADMINS'
    },
    { 
      id: 'orders', 
      label: 'Orders', 
      icon: ShoppingBag, 
      permission: 'can_manage_orders' 
    },
    { 
      id: 'vendors', 
      label: 'Vendors', 
      icon: Store, 
      permission: ['can_manage_vendors', 'can_verify_vendors'] 
    },
    { 
      id: 'menu', 
      label: 'Menu Items', 
      icon: Utensils,
  Layers, 
      permission: 'can_manage_menu' 
    },
    { 
      id: 'customers', 
      label: 'Customers', 
      icon: Users, 
      permission: 'can_view_customers' 
    },
    { 
      id: 'subscriptions', 
      label: 'Subscriptions', 
      icon: Calendar, 
      permission: 'can_manage_subscriptions' 
    },
    { 
      id: 'address_requests', 
      label: 'Address Requests', 
      icon: MapPin, 
      badge: pendingAddressCount, 
      permission: 'can_manage_address_requests' 
    },
    { 
      id: 'doc_requests', 
      label: 'Document Requests', 
      icon: FileCheck, 
      badge: pendingDocCount, 
      permission: 'can_manage_documents' 
    },
    { 
      id: 'item_deletions', 
      label: 'Item Deletions', 
      icon: Trash2, 
      badge: pendingItemDeletionCount, 
      permission: 'can_manage_item_deletions' 
    },
    { 
      id: 'cities', 
      label: 'Cities & Regions', 
      icon: MapPin, 
      superAdminOnly: true 
    },
    { 
      id: 'reviews', 
      label: 'Reviews', 
      icon: Star,
      alwaysShow: true 
    },
    { 
      id: 'settings', 
      label: 'Settings', 
      icon: Settings,
      alwaysShow: true 
    },
  ];

  // Filter nav items based on Super Admin vs City Partner role and granted permissions
  const navItems = masterNavItems.filter(item => {
    if (isSuperAdmin && !currentPartner) {
      return true; // Super Admin sees everything
    }

    // City Partner Portal Mode
    if (item.superAdminOnly) {
      return false; // Hide Super Admin specific settings/management from City Partner
    }

    if (item.alwaysShow) {
      return true;
    }

    // Check granular permissions
    if (currentPartner && currentPartner.permissions) {
      if (Array.isArray(item.permission)) {
        return item.permission.some(perm => currentPartner.permissions.includes(perm));
      }
      return currentPartner.permissions.includes(item.permission);
    }

    return true;
  });

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo">
          <img
            src="/swinzy-logo.svg"
            alt="Swinzy Logo"
            style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0 }}
          />
          {!isCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="logo-text">SWINZY</span>
              {currentPartner ? (
                <span style={{ fontSize: '0.68rem', color: 'var(--primary-color)', fontWeight: '700', letterSpacing: '0.5px' }}>
                  {currentPartner.city.toUpperCase()} PARTNER
                </span>
              ) : (
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                  SUPER ADMIN PORTAL
                </span>
              )}
            </div>
          )}

          {/* Desktop Collapse Toggle Button */}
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

        {/* City Partner Scope Mini Card inside Sidebar */}
        {currentPartner && !isCollapsed && (
          <div style={{
            margin: '8px 12px 14px',
            padding: '10px 12px',
            background: 'rgba(255, 107, 0, 0.08)',
            border: '1px solid rgba(255, 107, 0, 0.2)',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Building2 size={18} color="var(--primary-color)" />
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--primary-color)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                📍 {currentPartner.city} Operations
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                {currentPartner.role_title || 'Authorized Partner'}
              </div>
            </div>
          </div>
        )}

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
                <Icon size={20} />
                {!isCollapsed && <span>{item.label}</span>}
                
                {/* Special highlight badge for City Partners manager */}
                {item.badgeText && !isCollapsed && (
                  <span
                    style={{
                      marginLeft: 'auto',
                      backgroundColor: 'rgba(255, 107, 0, 0.15)',
                      color: 'var(--primary-color)',
                      borderRadius: '6px',
                      padding: '2px 6px',
                      fontSize: '0.62rem',
                      fontWeight: '800',
                      letterSpacing: '0.3px'
                    }}
                  >
                    {item.badgeText}
                  </span>
                )}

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
                      padding: '2px 6px',
                      fontSize: '0.7rem',
                      fontWeight: 'bold',
                      boxShadow: '0 2px 4px rgba(239, 68, 68, 0.4)'
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <button className="menu-item menu-item-logout" title={isCollapsed ? 'Logout' : undefined} onClick={() => { setShowLogoutConfirm(true); if (onClose) onClose(); }}>
            <LogOut size={20} />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </nav>
      </aside>
    </>
  );
}
