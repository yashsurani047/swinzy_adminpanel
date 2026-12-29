import React from 'react';
import { Search, Bell, Menu, PanelLeftClose, PanelLeftOpen, Building2, Headphones } from 'lucide-react';

export default function CityAdminHeader({
  activeTab,
  setActiveTab,
  onOpenHelpDeskWebsite,
  searchQuery,
  setSearchQuery,
  currentCityAdmin,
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

        {/* City Admin Badge */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'linear-gradient(135deg, rgba(255, 107, 0, 0.12), rgba(255, 140, 0, 0.08))',
          border: '1px solid rgba(255, 107, 0, 0.3)',
          borderRadius: '10px',
          padding: '5px 12px',
          whiteSpace: 'nowrap'
        }}>
          <Building2 size={18} color="#ea580c" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: '800', color: '#ea580c', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
              📍 {currentCityAdmin?.city_name || 'City'} Admin Portal
            </span>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
              {currentCityAdmin?.name} • Scoped strictly to {currentCityAdmin?.city_name}
            </span>
          </div>
        </div>

        <div className="search-bar" style={{ minWidth: '160px', flex: 1 }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder={`Search ${currentCityAdmin?.city_name || ''} ${activeTab ? activeTab.replace('_', ' ') : 'records'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          onClick={() => (onOpenHelpDeskWebsite ? onOpenHelpDeskWebsite() : setActiveTab && setActiveTab('help_support'))}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 12px',
            borderRadius: '10px',
            border: '1px solid rgba(220,38,38,0.28)',
            background: 'rgba(220,38,38,0.08)',
            color: '#b91c1c',
            fontSize: '0.78rem',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <Headphones size={14} color="#dc2626" />
          <span>Help Desk ↗</span>
        </button>

        <button className="action-btn" aria-label="Notifications" title="City Notifications">
          <Bell size={20} />
          <span className="notification-dot" style={{ background: '#ea580c' }}></span>
        </button>

        <div
          className="user-avatar"
          title={`${currentCityAdmin?.name} (${currentCityAdmin?.city_name} Admin)`}
          style={{ background: 'linear-gradient(135deg, #ea580c, #f97316)' }}
        >
          {currentCityAdmin?.city_name ? currentCityAdmin.city_name.substring(0, 2).toUpperCase() : 'CA'}
        </div>
      </div>
    </header>
  );
}
