import React from 'react';
import { 
  Search, 
  Bell, 
  Menu, 
  PanelLeftClose, 
  PanelLeftOpen, 
  Building2, 
  ShieldCheck, 
  ArrowLeftRight
} from 'lucide-react';

export default function Header({
  activeTab,
  searchQuery,
  setSearchQuery,
  adminUser,
  currentPartner = null,
  onSwitchToSuperAdmin,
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
            title={isCollapsed ? "Expand Sidebar (Shift layout)" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        )}

        {/* City Partner Portal Badge in Header */}
        {currentPartner ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'linear-gradient(135deg, rgba(255, 107, 0, 0.12), rgba(255, 140, 0, 0.08))',
            border: '1px solid rgba(255, 107, 0, 0.3)',
            borderRadius: '10px',
            padding: '6px 12px',
            whiteSpace: 'nowrap'
          }}>
            <Building2 size={16} color="var(--primary-color)" />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--primary-color)', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                📍 {currentPartner.city} City Partner
              </span>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                {currentPartner.name} • {currentPartner.permissions?.length || 0} Authorities Active
              </span>
            </div>
            {onSwitchToSuperAdmin && (
              <button
                onClick={onSwitchToSuperAdmin}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  marginLeft: '6px',
                  padding: '3px 8px',
                  background: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '0.7rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
                title="Switch back to Master Super Admin view"
              >
                <ArrowLeftRight size={12} />
                <span>Super Admin</span>
              </button>
            )}
          </div>
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(15, 23, 42, 0.04)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '4px 10px',
            whiteSpace: 'nowrap'
          }}>
            <ShieldCheck size={16} color="#0284c7" />
            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-main)' }}>
              Master Super Admin
            </span>
          </div>
        )}

        <div className="search-bar" style={{ minWidth: '180px', flex: 1 }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder={`Search ${activeTab ? activeTab.replace('_', ' ') : 'platform'}...`}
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
          title={currentPartner ? `${currentPartner.name} (${currentPartner.city} Partner)` : (adminUser?.name || 'Super Admin')}
          style={{
            background: currentPartner ? 'linear-gradient(135deg, #ff6b00, #ff8c33)' : 'var(--primary-gradient)'
          }}
        >
          {currentPartner 
            ? (currentPartner.city ? currentPartner.city.substring(0, 2).toUpperCase() : 'CP')
            : (adminUser?.name ? adminUser.name.substring(0, 2).toUpperCase() : 'SA')}
        </div>
      </div>
    </header>
  );
}
