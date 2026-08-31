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
  XCircle
} from 'lucide-react';
import { CITY_ADMIN_PERMISSIONS } from '../../services/cityAdminService';
import Pagination from '../../components/ui/Pagination';

export default function CityAdminsTableView({
  cityAdmins = [],
  onToggleActive,
  onLaunchCityAdminPortal,
  onOpenAddModal: _onOpenAddModal
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCityFilter, setSelectedCityFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const approvedAdmins = useMemo(() => {
    return cityAdmins.filter(a => a.is_approved && a.status === 'approved');
  }, [cityAdmins]);

  const uniqueCities = useMemo(() => {
    return Array.from(new Set(approvedAdmins.map(a => a.city_name).filter(Boolean)));
  }, [approvedAdmins]);

  const filteredAdmins = useMemo(() => {
    return approvedAdmins.filter(a => {
      const matchesSearch = !searchQuery ||
        (a.name && a.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (a.email && a.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (a.city_name && a.city_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (a.phone && a.phone.includes(searchQuery));

      const matchesCity = selectedCityFilter === 'All' || a.city_name === selectedCityFilter;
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
      <div className="page-header">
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
      </div>

      {/* Filter Bar */}
      <div className="filters-container" style={{ marginBottom: '20px' }}>
        <div className="filter-group" style={{ flex: 1, minWidth: '220px' }}>
          <label>Search City Admins Table</label>
          <div className="input-wrapper">
            <Search className="input-icon" size={16} />
            <input
              type="text"
              placeholder="Search by admin name, email, city..."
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
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Approve applicants in the "Requests to City Admin" tab to populate this table.
          </p>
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
                    <span style={{ fontWeight: '700', color: 'var(--primary-color)' }}>
                      📍 {admin.city_name} Jurisdiction
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      Approved: {new Date(admin.approved_at || admin.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.82rem', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                      <Mail size={14} /> <span style={{ color: 'var(--text-main)' }}>{admin.email}</span>
                    </div>
                    {admin.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                        <Phone size={14} /> <span>{admin.phone}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                      <KeyRound size={14} /> <span>Password: <code style={{ background: '#f1f5f9', padding: '1px 5px', borderRadius: '4px' }}>{admin.password}</code></span>
                    </div>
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
                  marginTop: '6px'
                }}>
                  <button
                    className="btn-secondary"
                    onClick={() => onLaunchCityAdminPortal(admin)}
                    disabled={!admin.is_active}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.78rem',
                      padding: '5px 10px',
                      fontWeight: '700'
                    }}
                  >
                    <LogIn size={14} />
                    <span>Launch Portal</span>
                  </button>

                  <button
                    onClick={() => onToggleActive(admin.id)}
                    style={{
                      padding: '5px 10px',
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
                  >
                    {admin.is_active ? <Lock size={13} /> : <Unlock size={13} />}
                    <span>{admin.is_active ? 'Suspend' : 'Reactivate'}</span>
                  </button>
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
