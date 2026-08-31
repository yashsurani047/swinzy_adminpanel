import React from 'react';
import { Search, Bell, Menu, PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react';

export default function SuperAdminHeader({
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
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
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
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        )}

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: 'rgba(98, 0, 238, 0.08)',
          border: '1px solid rgba(98, 0, 238, 0.2)',
          borderRadius: '8px',
          padding: '4px 10px',
          whiteSpace: 'nowrap'
        }}>
          <ShieldCheck size={16} color="var(--primary-color)" />
          <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--primary-color)' }}>
            Super Admin Control Center
          </span>
        </div>

        <div className="search-bar" style={{ minWidth: '180px', flex: 1 }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder={`Search ${activeTab ? activeTab.replace('_', ' ') : 'super admin'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="header-actions">
        <button className="action-btn" aria-label="Notifications" title="System Notifications">
          <Bell size={20} />
          <span className="notification-dot"></span>
        </button>

        <div
          className="user-avatar"
          title={adminUser?.name || 'Master Super Admin'}
          style={{ background: 'linear-gradient(135deg, #6200ee, #3700b3)' }}
        >
          {adminUser?.name ? adminUser.name.substring(0, 2).toUpperCase() : 'SA'}
        </div>
      </div>
    </header>
  );
}
