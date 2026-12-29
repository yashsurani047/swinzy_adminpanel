import React, { useState, useEffect } from 'react';
import SuperAdminApp from './super_admin/SuperAdminApp';
import SuperAdminLogin from './super_admin/SuperAdminLogin';
import CityAdminApp from './city_admin/CityAdminApp';
import HelpDeskApp from './help_desk/HelpDeskApp';
import { cityAdminService } from './services/cityAdminService';
import { clearPortalCache } from './services/portalCache';

export default function App() {
  // Determine active portal purely based on the URL path:
  // URL: http://localhost:5175/help-desk  --> Dedicated Help & Support Desk Portal
  // URL: http://localhost:5175/city-admin --> City Admin Portal
  // URL: http://localhost:5175/super-admin (or /) --> Super Admin Headquarters
  const getPortalFromLocation = () => {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    if (path.includes('/help-desk') || path.includes('/helpdesk') || hash.includes('help-desk')) {
      return 'help_desk';
    }
    if (path.includes('/city') || hash.includes('/city') || hash.includes('#city')) {
      return 'city_admin';
    }
    return 'super_admin';
  };

  const [currentPortal, setCurrentPortal] = useState(getPortalFromLocation);

  // Listen to browser URL navigation (back/forward or pushState)
  useEffect(() => {
    const handleLocationChange = () => {
      const portal = getPortalFromLocation();
      setCurrentPortal(portal);
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  // Update Page Title based on the active website
  useEffect(() => {
    if (currentPortal === 'help_desk') {
      document.title = 'Swinzy - Help & Support Desk';
    } else if (currentPortal === 'city_admin') {
      document.title = 'Swinzy - City Admin Portal';
    } else {
      document.title = 'Swinzy - Super Admin Headquarters';
    }
  }, [currentPortal]);

  // Super Admin Auth State
  const [isSuperAdminLoggedIn, setIsSuperAdminLoggedIn] = useState(() => {
    return localStorage.getItem('admin_isLoggedIn') === 'true' && !!localStorage.getItem('admin_token');
  });

  const [superAdminUser, setSuperAdminUser] = useState(() => {
    const saved = localStorage.getItem('admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleSuperAdminLoginSuccess = (userData) => {
    setIsSuperAdminLoggedIn(true);
    setSuperAdminUser(userData);
  };

  const handleSuperAdminLogout = () => {
    clearPortalCache('super_admin');
    localStorage.removeItem('admin_isLoggedIn');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_token');
    setIsSuperAdminLoggedIn(false);
    setSuperAdminUser(null);
  };

  const handleSwitchToCityAdmin = () => {
    window.history.pushState({}, '', '/city-admin');
    setCurrentPortal('city_admin');
  };

  const handleSwitchToSuperAdmin = () => {
    window.history.pushState({}, '', '/super-admin');
    setCurrentPortal('super_admin');
  };

  const handleSwitchToHelpDesk = (cityParam = null) => {
    const nextUrl = cityParam
      ? `/help-desk?city=${encodeURIComponent(cityParam)}`
      : '/help-desk';
    window.history.pushState({}, '', nextUrl);
    setCurrentPortal('help_desk');
  };

  // -------------------------------------------------------------
  // WEBSITE 1: HELP & SUPPORT DESK WEBSITE (URL: /help-desk)
  // -------------------------------------------------------------
  if (currentPortal === 'help_desk') {
    const params = new URLSearchParams(window.location.search);
    const urlCity = params.get('city');
    const cityAdminSession = cityAdminService.getCurrentCityAdminSession();
    const effectiveUser = superAdminUser || cityAdminSession;
    const isAuthorized = isSuperAdminLoggedIn || Boolean(cityAdminSession);
    const isCityOrigin = Boolean(urlCity) || (!isSuperAdminLoggedIn && Boolean(cityAdminSession));

    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%' }}>
        {isAuthorized ? (
          <HelpDeskApp
            adminUser={effectiveUser}
            cityScope={urlCity || (!isSuperAdminLoggedIn ? cityAdminSession?.city_name : null) || null}
            onBackToAdmin={isCityOrigin ? handleSwitchToCityAdmin : handleSwitchToSuperAdmin}
            onLogout={isSuperAdminLoggedIn ? handleSuperAdminLogout : null}
          />
        ) : (
          <SuperAdminLogin onLoginSuccess={handleSuperAdminLoginSuccess} />
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // WEBSITE 2: CITY ADMIN CHILD WEBSITE (URL: /city-admin)
  // -------------------------------------------------------------
  if (currentPortal === 'city_admin') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%' }}>
        <CityAdminApp
          onSwitchToHelpDeskWebsite={() => {
            const session = cityAdminService.getCurrentCityAdminSession();
            handleSwitchToHelpDesk(session?.city_name || null);
          }}
        />
      </div>
    );
  }

  // -------------------------------------------------------------
  // WEBSITE 3: SUPER ADMIN HEADQUARTERS WEBSITE (URL: /super-admin or /)
  // -------------------------------------------------------------
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%' }}>
      {isSuperAdminLoggedIn ? (
        <SuperAdminApp
          adminUser={superAdminUser}
          onLogout={handleSuperAdminLogout}
          onSwitchToCityAdminWebsite={handleSwitchToCityAdmin}
          onSwitchToHelpDeskWebsite={() => handleSwitchToHelpDesk(null)}
        />
      ) : (
        <SuperAdminLogin
          onLoginSuccess={handleSuperAdminLoginSuccess}
        />
      )}
    </div>
  );
}
