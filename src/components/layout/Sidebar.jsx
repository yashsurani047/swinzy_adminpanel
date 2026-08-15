import React from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Store,
  Utensils,
  Users,
  Calendar,
  Star,
  MapPin,
  FileCheck,
  Settings,
  LogOut,
  X, Trash2,
  ChevronLeft,
  ChevronRight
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
  setIsCollapsed
}) {
  const handleNavClick = (tab) => {
    setActiveTab(tab);
    setSearchQuery('');
    if (onClose) onClose();
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'vendors', label: 'Vendors', icon: Store },
    { id: 'menu', label: 'Menu Items', icon: Utensils },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'subscriptions', label: 'Subscriptions', icon: Calendar },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'cities', label: 'Cities', icon: MapPin },
    { id: 'address_requests', label: 'Address Requests', icon: MapPin, badge: pendingAddressCount },
    { id: 'doc_requests', label: 'Document Requests', icon: FileCheck, badge: pendingDocCount },
    { id: 'item_deletions', label: 'Item Deletions', icon: Trash2, badge: pendingItemDeletionCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon-bg">
            <Utensils size={20} />
          </div>
          {!isCollapsed && <span className="logo-text">TIFFINZY</span>}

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
