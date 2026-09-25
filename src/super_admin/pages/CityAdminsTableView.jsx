import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Search,
  Mail,
  Phone,
  KeyRound,
  Lock,
  Unlock,
  LogIn,
  CheckCircle2,
  XCircle,
  UserPlus,
  Edit2,
  Trash2,
  User,
  Eye,
  EyeOff
} from 'lucide-react';
import { CITY_ADMIN_PERMISSIONS } from '../../services/cityAdminService';
import Pagination from '../../components/ui/Pagination';
import { getAllAvailableCities } from '../../utils/cityUtils';

export default function CityAdminsTableView({
  cityAdmins = [],
  citiesList = [],
  onToggleActive,
  onLaunchCityAdminPortal,
  onOpenAddModal,
  onEditAdmin,
  onDeleteAdmin
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCityFilter, setSelectedCityFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [revealedPasswords, setRevealedPasswords] = useState({});

  const togglePasswordVisibility = (adminId) => {
    setRevealedPasswords(prev => ({
      ...prev,
      [adminId]: !prev[adminId]
    }));
  };

  const approvedAdmins = useMemo(() => {
    return cityAdmins.filter(a => a.is_approved && a.status === 'approved');
  }, [cityAdmins]);

  const uniqueCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [approvedAdmins]);
  }, [citiesList, approvedAdmins]);

  const filteredAdmins = useMemo(() => {
    return approvedAdmins.filter(a => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery ||
        (a.name && a.name.toLowerCase().includes(q)) ||
        (a.username && a.username.toLowerCase().includes(q)) ||
        (a.email && a.email.toLowerCase().includes(q)) ||
        (a.city_name && a.city_name.toLowerCase().includes(q)) ||
        (a.phone && a.phone.includes(searchQuery));

      const matchesCity = selectedCityFilter === 'All' || (a.city_name && a.city_name.toLowerCase() === selectedCityFilter.toLowerCase());
      return matchesSearch && matchesCity;
    });
  }, [approvedAdmins, searchQuery, selectedCityFilter]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCityFilter, pageSize]);

  const totalPages = Math.ceil(filteredAdmins.length / pageSize) || 1;
  const paginatedAdmins = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAdmins.slice(start, start + pageSize);
  }, [filteredAdmins, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div className="page-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="badge-primary">
              <ShieldCheck size={14} /> Database Table: city_admin
            </span>
          </div>
          <h2>City Admins Table & Credentials</h2>
          <p>
            Master list of all authorized City Admins with designated city jurisdictions, system credentials, and active permissions.
          </p>
        </div>

        <button
          className="btn-primary"
          onClick={onOpenAddModal}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            fontSize: '0.88rem',
            fontWeight: '700',
            boxShadow: '0 4px 12px rgba(98, 0, 238, 0.25)'
          }}
        >
          <UserPlus size={16} />
          <span>Assign City Admin</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="filters-container" style={{ marginBottom: '20px' }}>
        <div className="filter-group" style={{ flex: 1, minWidth: '220px' }}>
          <label>Search City Admins Table</label>
          <div className="input-wrapper">
            <Search className="input-icon" size={16} />
            <input
              type="text"
              placeholder="Search by username, admin name, city, email..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-group" style={{ minWidth: '180px' }}>
          <label>City Scope</label>
          <select value={selectedCityFilter} onChange={e => setSelectedCityFilter(e.target.value)}>
            <option value="All">All Cities ({approvedAdmins.length})</option>
            {uniqueCities.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Cards Grid */}
      {paginatedAdmins.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '50px 20px', background: 'var(--bg-card)', borderRadius: '14px', border: '1px dashed var(--border-color)' }}>
          <ShieldCheck size={44} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ margin: 0, color: 'var(--text-main)' }}>No Approved City Admins</h3>
          <p style={{ margin: '4px 0 16px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Assign City Admins directly from Super Admin using the button below.
          </p>
          <button className="btn-primary" onClick={onOpenAddModal} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <UserPlus size={16} />
            <span>Assign First City Admin</span>
          </button>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
          gap: '18px',
          marginBottom: '24px'
        }}>
          {paginatedAdmins.map(admin => {
            const grantedCount = admin.permissions ? admin.permissions.length : 0;

            return (
              <div
                key={admin.id}
                style={{
                  background: 'var(--bg-card)',
                  borderRadius: '14px',
                  border: `1px solid ${admin.is_active ? 'var(--border-color)' : '#fca5a5'}`,
                  boxShadow: 'var(--shadow-sm)',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '10px',
                        background: 'rgba(98, 0, 238, 0.1)',
                        color: 'var(--primary-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '800',
                        fontSize: '1rem'
                      }}>
                        {admin.city_name ? admin.city_name.substring(0, 2).toUpperCase() : 'CA'}
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700' }}>{admin.name}</h3>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{admin.role_title}</div>
                      </div>
                    </div>

                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '3px 8px',
                      borderRadius: '12px',
                      fontSize: '0.72rem',
                      fontWeight: '700',
                      background: admin.is_active ? '#dcfce7' : '#fee2e2',
                      color: admin.is_active ? '#15803d' : '#b91c1c'
                    }}>
                      {admin.is_active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {admin.is_active ? 'ACTIVE' : 'SUSPENDED'}
                    </span>
                  </div>

                  <div style={{
                    background: 'var(--bg-card-alt, #f8fafc)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    marginBottom: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    border: '1px solid var(--border-color)'
                  }}>
                    <span style={{ fontWeight: '800', color: 'var(--primary-color)' }}>
                      📍 {admin.city_name} Jurisdiction
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      Approved: {new Date(admin.approved_at || admin.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Credentials Box */}
                  <div style={{
                    background: 'rgba(98, 0, 238, 0.04)',
                    border: '1px dashed rgba(98, 0, 238, 0.25)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    marginBottom: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: '0.82rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <User size={14} color="var(--primary-color)" />
                      <span style={{ color: 'var(--text-muted)' }}>Username:</span>
                      <strong style={{ color: 'var(--primary-color)' }}>
                        @{admin.username || (admin.email ? admin.email.split('@')[0] : 'admin')}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <KeyRound size={14} color="var(--primary-color)" />
                        <span style={{ color: 'var(--text-muted)' }}>Password:</span>
                        <code style={{
                          background: '#ffffff',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          border: '1px solid var(--border-color)',
                          fontWeight: '700',
                          letterSpacing: revealedPasswords[admin.id] ? 'normal' : '2px',
                          fontSize: '0.85rem'
                        }}>
                          {revealedPasswords[admin.id] ? (admin.password || '••••••••') : '••••••••'}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility(admin.id)}
                        title={revealedPasswords[admin.id] ? "Hide password" : "Reveal password"}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '2px 4px',
                          borderRadius: '4px'
                        }}
                      >
                        {revealedPasswords[admin.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8rem', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                      <Mail size={13} /> <span style={{ color: 'var(--text-main)' }}>{admin.email}</span>
                    </div>
                    {admin.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                        <Phone size={13} /> <span>{admin.phone}</span>
                      </div>
                    )}
                  </div>

                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '4px' }}>
                      <span>AUTHORITIES GRANTED</span>
                      <span style={{ color: 'var(--primary-color)' }}>{grantedCount} / {CITY_ADMIN_PERMISSIONS.length}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {CITY_ADMIN_PERMISSIONS.slice(0, 3).map(perm => {
                        const has = admin.permissions && admin.permissions.includes(perm.id);
                        return (
                          <span
                            key={perm.id}
                            style={{
                              fontSize: '0.68rem',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              background: has ? '#e0f2fe' : '#f1f5f9',
                              color: has ? '#0369a1' : '#94a3b8',
                              fontWeight: '600'
                            }}
                          >
                            {perm.label}
                          </span>
                        );
                      })}
                      {grantedCount > 3 && (
                        <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(98, 0, 238, 0.1)', color: 'var(--primary-color)', fontWeight: '700' }}>
                          +{grantedCount - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '12px',
                  marginTop: '6px',
                  gap: '6px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      className="btn-secondary"
                      onClick={() => onLaunchCityAdminPortal(admin)}
                      disabled={!admin.is_active}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '0.76rem',
                        padding: '5px 9px',
                        fontWeight: '700'
                      }}
                      title="Launch City Admin Child Portal"
                    >
                      <LogIn size={13} />
                      <span>Launch Portal</span>
                    </button>

                    {onEditAdmin && (
                      <button
                        onClick={() => onEditAdmin(admin)}
                        style={{
                          padding: '5px 8px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card)',
                          color: 'var(--text-main)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.75rem',
                          fontWeight: '600'
                        }}
                        title="Edit Credentials & Jurisdiction"
                      >
                        <Edit2 size={12} />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button
                      onClick={() => onToggleActive(admin.id)}
                      style={{
                        padding: '5px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-card)',
                        color: admin.is_active ? '#dc2626' : '#16a34a',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}
                      title={admin.is_active ? 'Suspend City Admin Access' : 'Reactivate Access'}
                    >
                      {admin.is_active ? <Lock size={12} /> : <Unlock size={12} />}
                      <span>{admin.is_active ? 'Suspend' : 'Activate'}</span>
                    </button>

                    {onDeleteAdmin && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to remove ${admin.name} (${admin.city_name})?`)) {
                            onDeleteAdmin(admin.id);
                          }
                        }}
                        style={{
                          padding: '5px 7px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card)',
                          color: '#dc2626',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                        title="Delete City Admin"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {filteredAdmins.length > pageSize && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          totalItems={filteredAdmins.length}
        />
      )}
    </div>
  );
}
