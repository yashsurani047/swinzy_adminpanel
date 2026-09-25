import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  Search, 
  Building2, 
  Mail, 
  Phone, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  BarChart3, 
  Briefcase, 
  Truck, 
  ArrowRight
} from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import { getAllAvailableCities } from '../../utils/cityUtils';

export default function CityAdminRequestsView({
  requests = [],
  vendors = [],
  orders = [],
  citiesList = [],
  onAnalyzeRequest,
  onRefresh: _onRefresh
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCityFilter, setSelectedCityFilter] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const uniqueCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [requests]);
  }, [citiesList, requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const matchesSearch = !searchQuery ||
        (r.name && r.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.email && r.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.city_name && r.city_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.request_id && r.request_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.phone && r.phone.includes(searchQuery));

      const matchesCity = selectedCityFilter === 'All' || (r.city_name && r.city_name.toLowerCase() === selectedCityFilter.toLowerCase());
      const matchesStatus = selectedStatusFilter === 'All' || 
        (selectedStatusFilter === 'pending' && !r.is_approved && r.status !== 'rejected') ||
        (selectedStatusFilter === 'approved' && r.is_approved) ||
        (selectedStatusFilter === 'rejected' && r.status === 'rejected');

      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [requests, searchQuery, selectedCityFilter, selectedStatusFilter]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCityFilter, selectedStatusFilter, pageSize]);

  const totalPages = Math.ceil(filteredRequests.length / pageSize) || 1;
  const paginatedRequests = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRequests.slice(start, start + pageSize);
  }, [filteredRequests, currentPage, pageSize]);

  const pendingCount = requests.filter(r => !r.is_approved && r.status !== 'rejected').length;
  const approvedCount = requests.filter(r => r.is_approved).length;
  const rejectedCount = requests.filter(r => r.status === 'rejected').length;

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="badge-primary">
              <ShieldCheck size={14} /> Super Admin Ingestion
            </span>
          </div>
          <h2>Requests to City Admin</h2>
          <p>
            Review prospective city partner responsibility applications, analyze local city market demand, and approve city administration authorization.
          </p>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '16px', 
        marginBottom: '20px' 
      }}>
        <div className="stats-card" style={{ padding: '16px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>PENDING REVIEW & ANALYSIS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#f59e0b', marginTop: '4px' }}>{pendingCount}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Awaiting Super Admin decision</div>
        </div>

        <div className="stats-card" style={{ padding: '16px', borderLeft: '4px solid #16a34a' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>APPROVED CITY ADMINS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#16a34a', marginTop: '4px' }}>{approvedCount}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Active in City Admin table</div>
        </div>

        <div className="stats-card" style={{ padding: '16px', borderLeft: '4px solid #dc2626' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>DECLINED REQUESTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#dc2626', marginTop: '4px' }}>{rejectedCount}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Did not meet city criteria</div>
        </div>

        <div className="stats-card" style={{ padding: '16px', borderLeft: '4px solid var(--primary-color)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700' }}>TOTAL APPLICATIONS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--primary-color)', marginTop: '4px' }}>{requests.length}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Across {uniqueCities.length} Gujarat Cities</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filters-container" style={{ marginBottom: '20px' }}>
        <div className="filter-group" style={{ flex: 1, minWidth: '220px' }}>
          <label>Search Applicant Requests</label>
          <div className="input-wrapper">
            <Search className="input-icon" size={16} />
            <input
              type="text"
              placeholder="Search by name, email, city, request ID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-group" style={{ minWidth: '180px' }}>
          <label>City Filter</label>
          <select value={selectedCityFilter} onChange={e => setSelectedCityFilter(e.target.value)}>
            <option value="All">All Cities ({requests.length})</option>
            {uniqueCities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>

        <div className="filter-group" style={{ minWidth: '180px' }}>
          <label>Approval Status</label>
          <select value={selectedStatusFilter} onChange={e => setSelectedStatusFilter(e.target.value)}>
            <option value="All">All Requests</option>
            <option value="pending">Pending Review Only ({pendingCount})</option>
            <option value="approved">Approved City Admins ({approvedCount})</option>
            <option value="rejected">Declined Only ({rejectedCount})</option>
          </select>
        </div>
      </div>

      {/* Requests Grid / Table */}
      {paginatedRequests.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'var(--bg-card)',
          borderRadius: '16px',
          border: '1px dashed var(--border-color)'
        }}>
          <Building2 size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
          <h3 style={{ margin: '0 0 8px', color: 'var(--text-main)' }}>No City Admin Requests Found</h3>
          <p style={{ margin: '0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No applicant records matched your filters.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
          {paginatedRequests.map(req => {
            const cityVendors = vendors.filter(v => v.city && v.city.toLowerCase() === req.city_name?.toLowerCase());

            return (
              <div
                key={req.id}
                style={{
                  background: 'var(--bg-card)',
                  borderRadius: '14px',
                  border: `1px solid ${req.is_approved ? '#86efac' : (req.status === 'rejected' ? '#fca5a5' : 'var(--border-color)')}`,
                  boxShadow: 'var(--shadow-sm)',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                {/* Header Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '12px',
                      background: req.is_approved ? 'rgba(22, 163, 74, 0.12)' : (req.status === 'rejected' ? 'rgba(220, 38, 38, 0.12)' : 'rgba(245, 158, 11, 0.15)'),
                      color: req.is_approved ? '#16a34a' : (req.status === 'rejected' ? '#dc2626' : '#d97706'),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '800',
                      fontSize: '1rem'
                    }}>
                      {req.city_name ? req.city_name.substring(0, 2).toUpperCase() : 'CA'}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-main)' }}>
                          {req.name}
                        </h3>
                        <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>
                          {req.request_id}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Target City: <strong style={{ color: 'var(--primary-color)' }}>📍 {req.city_name}</strong> • Applied: {new Date(req.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '0.78rem',
                    fontWeight: '800',
                    background: req.is_approved ? '#dcfce7' : (req.status === 'rejected' ? '#fee2e2' : '#fef3c7'),
                    color: req.is_approved ? '#15803d' : (req.status === 'rejected' ? '#b91c1c' : '#b45309'),
                    border: `1px solid ${req.is_approved ? '#bbf7d0' : (req.status === 'rejected' ? '#fecaca' : '#fde68a')}`
                  }}>
                    {req.is_approved ? <CheckCircle2 size={14} /> : (req.status === 'rejected' ? <XCircle size={14} /> : <Clock size={14} />)}
                    <span>{req.is_approved ? 'APPROVED CITY ADMIN' : (req.status === 'rejected' ? 'DECLINED' : 'PENDING SUPER ADMIN REVIEW')}</span>
                  </span>
                </div>

                {/* Candidate Capacity & Experience Summary */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                  background: 'var(--bg-card-alt, #f8fafc)',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.84rem'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '2px' }}>
                      <Briefcase size={14} /> Operations Experience
                    </div>
                    <div style={{ color: 'var(--text-main)' }}>{req.experience || 'Not specified'}</div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '2px' }}>
                      <Truck size={14} /> Office & Fleet Capacity
                    </div>
                    <div style={{ color: 'var(--text-main)' }}>{req.capacity || 'Not specified'}</div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '2px' }}>
                      <BarChart3 size={14} /> Current City Kitchens
                    </div>
                    <div style={{ color: 'var(--text-main)', fontWeight: '700' }}>
                      {cityVendors.length} Registered Kitchens
                    </div>
                  </div>
                </div>

                {/* Notes if available */}
                {req.analysis_notes && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: '#eff6ff', padding: '8px 12px', borderRadius: '6px', border: '1px solid #bfdbfe' }}>
                    <strong>Super Admin Review Notes:</strong> {req.analysis_notes}
                  </div>
                )}

                {/* Action Bar */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '12px',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <span><Mail size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />{req.email}</span>
                    {req.phone && <span><Phone size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />{req.phone}</span>}
                  </div>

                  <button
                    className="btn-primary"
                    onClick={() => onAnalyzeRequest(req)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.82rem',
                      padding: '7px 16px',
                      fontWeight: '800'
                    }}
                  >
                    <BarChart3 size={15} />
                    <span>{req.is_approved ? 'View Analysis & Permissions' : 'Analyze & Approve Request'}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {filteredRequests.length > pageSize && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          totalItems={filteredRequests.length}
        />
      )}
    </div>
  );
}
