import React from 'react';
import { Search, Bell, Menu, PanelLeftClose, PanelLeftOpen, ShieldCheck, Activity, Headphones } from 'lucide-react';

export default function SuperAdminHeader({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  adminUser,
  totalPendingCount = 0,
  onOpenHelpDeskWebsite,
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
          gap: '7px',
          background: 'linear-gradient(135deg, rgba(91, 33, 182, 0.08), rgba(99, 102, 241, 0.12))',
          border: '1px solid rgba(99, 102, 241, 0.22)',
          borderRadius: '10px',
          padding: '5px 12px',
          whiteSpace: 'nowrap',
          flexShrink: 0
        }}>
          <ShieldCheck size={15} color="var(--primary-color)" />
          <span style={{ fontSize: '0.76rem', fontWeight: '800', color: 'var(--primary-color)', letterSpacing: '0.2px' }}>
            Super Admin Control Center
          </span>
        </div>

        <div className="search-bar">
          <Search size={17} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            placeholder={`Search ${activeTab ? activeTab.replace(/_/g, ' ') : 'super admin'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="header-actions" style={{ gap: '12px', flexShrink: 0 }}>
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
            fontSize: '0.8rem',
            fontWeight: '800',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <Headphones size={15} color="#dc2626" />
          <span>Help Desk ↗</span>
        </button>

        {setActiveTab && activeTab !== 'user_analytics' && (
          <button
            type="button"
            onClick={() => setActiveTab('user_analytics')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: '#ffffff',
              color: 'var(--text-main)',
              fontSize: '0.8rem',
              fontWeight: '700',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Activity size={15} color="#6366f1" />
            <span>Analytics</span>
          </button>
        )}

        <button
          className="action-btn"
          aria-label="Pending Approvals"
          title={totalPendingCount > 0 ? `${totalPendingCount} pending approvals` : 'All caught up'}
          onClick={() => setActiveTab && setActiveTab('address_requests')}
          style={{
            background: '#f8fafc',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '8px'
          }}
        >
          <Bell size={18} />
          {totalPendingCount > 0 && <span className="notification-dot"></span>}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            className="user-avatar"
            title={adminUser?.name || 'Master Super Admin'}
            style={{ background: 'linear-gradient(135deg, #5b21b6, #6366f1)', color: '#ffffff' }}
          >
            {adminUser?.name ? adminUser.name.substring(0, 2).toUpperCase() : 'SA'}
          </div>
        </div>
      </div>
    </header>
  );
}
