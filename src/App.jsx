import React, { useState, useEffect } from 'react';
import SuperAdminApp from './super_admin/SuperAdminApp';
import SuperAdminLogin from './super_admin/SuperAdminLogin';
import CityAdminApp from './city_admin/CityAdminApp';

export default function App() {
  // Determine active portal purely based on the URL path:
  // URL: http://localhost:5175/city-admin  --> City Admin Portal
  // URL: http://localhost:5175/super-admin (or /) --> Super Admin Headquarters
  const getPortalFromLocation = () => {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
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
    if (currentPortal === 'city_admin') {
      document.title = 'Tiffinzy - City Admin Portal';
    } else {
      document.title = 'Tiffinzy - Super Admin Headquarters';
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

  // -------------------------------------------------------------
  // WEBSITE 1: CITY ADMIN CHILD WEBSITE (URL: /city-admin)
  // -------------------------------------------------------------
  if (currentPortal === 'city_admin') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%' }}>
        <CityAdminApp onSwitchToSuperAdmin={handleSwitchToSuperAdmin} />
      </div>
    );
  }

  // -------------------------------------------------------------
  // WEBSITE 2: SUPER ADMIN HEADQUARTERS WEBSITE (URL: /super-admin or /)
  // -------------------------------------------------------------
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%' }}>
      {isSuperAdminLoggedIn ? (
        <SuperAdminApp
          adminUser={superAdminUser}
          onLogout={handleSuperAdminLogout}
          onSwitchToCityAdminWebsite={handleSwitchToCityAdmin}
        />
      ) : (
        <SuperAdminLogin
          onLoginSuccess={handleSuperAdminLoginSuccess}
          onSwitchToCityAdmin={handleSwitchToCityAdmin}
        />
      )}
    </div>
  );
}
