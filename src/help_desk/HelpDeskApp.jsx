import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Headphones,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import HelpSupportView, {
  HELP_DESK_RANGES,
  buildHelpDeskNavGroups,
} from '../pages/HelpSupportView';

/**
 * Standalone Swinzy Help & Support Desk Website (/help-desk).
 * Uses a dedicated left sidebar listing every support queue, funnel drop-off stage,
 * and bug category/app section, with a fast return path back to the Main Admin Panel.
 */
export default function HelpDeskApp({
  adminUser = null,
  cityScope = null,
  onBackToAdmin = null,
  onLogout = null,
}) {
  const [selectedNavId, setSelectedNavId] = useState('overview');
  const [navTick, setNavTick] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState('7d');
  const [selectedCity, setSelectedCity] = useState(cityScope || 'all');
  const [liveData, setLiveData] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const navGroups = useMemo(() => buildHelpDeskNavGroups(liveData), [liveData]);

  const cityOptions = useMemo(() => {
    if (cityScope) return [cityScope];
    const set = new Set();
    [
      ...(liveData?.payment_helpdesk || []),
      ...(liveData?.cart_no_checkout || []),
      ...(liveData?.bug_reports || []),
    ].forEach((r) => {
      if (r.city) set.add(r.city);
    });
    return Array.from(set).sort();
  }, [cityScope, liveData]);

  const handleSelectNav = (id) => {
    setSelectedNavId(id);
    setNavTick((t) => t + 1);
    setIsMobileSidebarOpen(false);
  };

  return (
    <div className="app-container">
      {isMobileSidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Left Help Desk Website Sidebar */}
      <aside
        className={`sidebar ${isCollapsedClass(isSidebarCollapsed)} ${
          isMobileSidebarOpen ? 'sidebar-open' : ''
        }`}
      >
        <div className="sidebar-logo">
          <img
            src="/swinzy-logo.svg"
            alt="Swinzy Logo"
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(220, 38, 38, 0.35)',
            }}
          />
          {!isSidebarCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="logo-text">SWINZY</span>
              <span
                style={{
                  fontSize: '0.64rem',
                  color: '#fca5a5',
                  fontWeight: '800',
                  letterSpacing: '0.8px',
                }}
              >
                HELP &amp; SUPPORT DESK
              </span>
            </div>
          )}

          {!isMobileSidebarOpen && (
            <button
              className="sidebar-collapse-btn"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isSidebarCollapsed ? (
                <ChevronRight size={16} />
              ) : (
                <ChevronLeft size={16} />
              )}
            </button>
          )}

          {isMobileSidebarOpen && (
            <button
              className="sidebar-close-btn"
              onClick={() => setIsMobileSidebarOpen(false)}
              aria-label="Close menu"
              style={{ color: '#cbd5e1' }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="sidebar-menu">
          {onBackToAdmin && (
            <div style={{ marginBottom: 10, paddingBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <button
                type="button"
                className="menu-item"
                onClick={onBackToAdmin}
                title={isSidebarCollapsed ? 'Back to Main Admin Panel' : undefined}
                style={{
                  background: 'rgba(99, 102, 241, 0.16)',
                  color: '#e0e7ff',
                }}
              >
                <ArrowLeft size={17} />
                {!isSidebarCollapsed && <span>Main Admin Panel</span>}
              </button>
            </div>
          )}

          {navGroups.map((group) => (
            <div key={group.title}>
              {!isSidebarCollapsed && (
                <div className="sidebar-section-label">{group.title}</div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = selectedNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`menu-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectNav(item.id)}
                    data-title={item.label}
                    title={isSidebarCollapsed ? item.label : undefined}
                    style={{ position: 'relative' }}
                  >
                    <Icon size={17} />
                    {!isSidebarCollapsed && <span>{item.label}</span>}

                    {item.badge !== undefined && item.badge !== '' && item.badge !== 0 && (
                      <span
                        style={{
                          marginLeft: isSidebarCollapsed ? '0' : 'auto',
                          position: isSidebarCollapsed ? 'absolute' : 'static',
                          top: isSidebarCollapsed ? '4px' : undefined,
                          right: isSidebarCollapsed ? '4px' : undefined,
                          backgroundColor: item.highlightBadge
                            ? '#ef4444'
                            : 'rgba(255,255,255,0.16)',
                          color: '#ffffff',
                          borderRadius: '10px',
                          padding: '2px 7px',
                          fontSize: '0.68rem',
                          fontWeight: '800',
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

          {!liveData && !isSidebarCollapsed && (
            <div style={{ padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="shimmer-dark" style={{ height: 10, width: '55%' }} />
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="shimmer-dark" style={{ height: 30, width: '100%' }} />
              ))}
            </div>
          )}

          {onLogout && (
            <div
              style={{
                marginTop: 18,
                paddingTop: 12,
                borderTop: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <button
                type="button"
                className="menu-item"
                onClick={onLogout}
                title={isSidebarCollapsed ? 'Sign Out' : undefined}
                style={{ color: '#fca5a5' }}
              >
                <LogOut size={17} />
                {!isSidebarCollapsed && <span>Sign Out</span>}
              </button>
            </div>
          )}
        </nav>
      </aside>

      {/* Main Help Desk Viewport */}
      <main
        className={`main-content ${
          isSidebarCollapsed ? 'sidebar-collapsed' : ''
        }`}
      >
        <header className="header">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flex: 1,
              minWidth: 0,
            }}
          >
            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setIsMobileSidebarOpen((v) => !v)}
              aria-label="Open Help Desk menu"
            >
              <Menu size={22} />
            </button>

            <button
              type="button"
              className="desktop-collapse-toggle"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                background:
                  'linear-gradient(135deg, rgba(220, 38, 38, 0.1), rgba(249, 115, 22, 0.12))',
                border: '1px solid rgba(220, 38, 38, 0.25)',
                borderRadius: '10px',
                padding: '5px 12px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <Headphones size={15} color="#dc2626" />
              <span
                style={{
                  fontSize: '0.76rem',
                  fontWeight: '800',
                  color: '#b91c1c',
                  letterSpacing: '0.2px',
                }}
              >
                {cityScope ? `${cityScope} Help Desk` : 'Swinzy Help Desk Portal'}
              </span>
            </div>

            <div className="search-bar">
              <Search
                size={17}
                color="var(--text-muted)"
                style={{ flexShrink: 0 }}
              />
              <input
                type="text"
                placeholder="Search consumer phone, item, kitchen, or bug..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="header-actions" style={{ gap: '10px', flexShrink: 0 }}>
            {!cityScope && (
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                style={{
                  padding: '7px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--border-color)',
                  background: '#fff',
                  color: 'var(--text-main)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                }}
              >
                <option value="all">All Cities</option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: 10,
                border: '1px solid var(--border-color)',
                background: '#fff',
                color: 'var(--text-main)',
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
            >
              {HELP_DESK_RANGES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {onBackToAdmin && (
              <button
                type="button"
                onClick={onBackToAdmin}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  background: '#ffffff',
                  color: 'var(--text-main)',
                  fontSize: '0.79rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <ArrowLeft size={14} />
                <span>Admin Panel</span>
              </button>
            )}

            <div
              className="user-avatar"
              title={adminUser?.name || 'Help Desk Admin'}
              style={{
                background: 'linear-gradient(135deg, #dc2626, #f97316)',
                color: '#ffffff',
              }}
            >
              {adminUser?.name
                ? adminUser.name.substring(0, 2).toUpperCase()
                : 'HD'}
            </div>
          </div>
        </header>

        <div className="page-container">
          <HelpSupportView
            cityScope={cityScope}
            selectedNavId={selectedNavId}
            navResetNonce={navTick}
            onSelectNavId={setSelectedNavId}
            externalSearchQuery={searchQuery}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            selectedCity={selectedCity}
            onSelectedCityChange={setSelectedCity}
            onDataLoaded={setLiveData}
            hideLeftRail
            hideToolbar
          />
        </div>
      </main>
    </div>
  );
}

function isCollapsedClass(collapsed) {
  return collapsed ? 'collapsed' : '';
}
