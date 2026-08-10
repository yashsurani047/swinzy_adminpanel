import React from 'react';
import { Search, Bell, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

export default function Header({
  activeTab,
  searchQuery,
  setSearchQuery,
  adminUser,
  onToggleMobileSidebar,
  isCollapsed = false,
  setIsCollapsed
}) {
  return (
    <header className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
        <button
          className="mobile-menu-toggle"
          onClick={onToggleMobileSidebar}
          aria-label="Open sidebar"
        >
          <Menu size={22} />
        </button>

        {setIsCollapsed && (
          <button
            className="desktop-collapse-toggle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? "Expand Sidebar (Shift layout)" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        )}

        <div className="search-bar">
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder={`Search ${activeTab ? activeTab.replace('_', ' ') : 'dashboard'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="header-actions">
        <button className="action-btn" aria-label="Notifications">
          <Bell size={20} />
          <span className="notification-dot"></span>
        </button>
        <div className="user-avatar" title={adminUser?.name || 'Admin'}>
          {adminUser?.name ? adminUser.name.substring(0, 2).toUpperCase() : 'AD'}
        </div>
      </div>
    </header>
  );
}
