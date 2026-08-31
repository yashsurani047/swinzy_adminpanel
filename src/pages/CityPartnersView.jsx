import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  Plus, 
  Search, 
  Building2, 
  Mail, 
  Phone, 
  KeyRound, 
  Lock, 
  Unlock, 
  Edit3, 
  Trash2, 
  LogIn, 
  CheckCircle2, 
  XCircle, 
  ShieldAlert,
  Clock,
  Calendar,
  Video,
  Award,
  ChevronRight,
  FileText,
  Truck,
  Briefcase
} from 'lucide-react';
import { ALL_PERMISSIONS, ONBOARDING_STAGES } from '../services/partnerService';
import Pagination from '../components/ui/Pagination';

export default function CityPartnersView({
  partners = [],
  citiesList: _citiesList = [],
  onRefresh: _onRefresh,
  onAddPartner,
  onEditPartner,
  onTogglePartnerStatus,
  onDeletePartner,
  onSwitchToPartner,
  onAdvanceStage,
  onGrantAuthority
}) {
  const [activeSubTab, setActiveSubTab] = useState('authorized'); // 'authorized' | 'pipeline'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCityFilter, setSelectedCityFilter] = useState('All');
  const [selectedStageFilter, setSelectedStageFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Separate authorized partners from pipeline applicants
  const authorizedPartners = useMemo(() => {
    return partners.filter(p => p.status === 'authorized' || (p.is_active && !p.status));
  }, [partners]);

  const pipelineApplicants = useMemo(() => {
    return partners.filter(p => p.status && p.status !== 'authorized');
  }, [partners]);

  const displayedList = activeSubTab === 'authorized' ? authorizedPartners : pipelineApplicants;

  const uniqueCities = useMemo(() => {
    return Array.from(new Set(partners.map(p => p.city).filter(Boolean)));
  }, [partners]);

  const filteredItems = useMemo(() => {
    return displayedList.filter(p => {
      const matchesSearch = !searchQuery ||
        (p.name && p.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.city && p.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.application_id && p.application_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.phone && p.phone.includes(searchQuery));

      const matchesCity = selectedCityFilter === 'All' || p.city === selectedCityFilter;
      const matchesStage = selectedStageFilter === 'All' || p.status === selectedStageFilter;

      return matchesSearch && matchesCity && matchesStage;
    });
  }, [displayedList, searchQuery, selectedCityFilter, selectedStageFilter]);

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCityFilter, selectedStageFilter, activeSubTab, pageSize]);

  const totalPages = Math.ceil(filteredItems.length / pageSize) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const underReviewCount = partners.filter(p => p.status === 'under_review').length;
  const interviewCount = partners.filter(p => p.status === 'interview').length;
  const meetingCount = partners.filter(p => p.status === 'meeting').length;
  const finalRoundCount = partners.filter(p => p.status === 'final_round').length;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div className="page-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={14} /> Master Authority Console
            </span>
          </div>
          <h2>City Partners & Multi-Round Onboarding Lifecycle</h2>
          <p>
            Review partner responsibility applications, advance applicants through evaluation rounds, and delegate official city administrative authorities.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-primary" onClick={onAddPartner} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={18} />
            <span>Direct Authorize Partner</span>
          </button>
        </div>
      </div>

      {/* Primary Lifecycle Navigation Sub-Tabs */}
      <div style={{
        display: 'flex',
        gap: '12px',
        borderBottom: '2px solid var(--border-color)',
        marginBottom: '20px'
      }}>
        <button
          onClick={() => setActiveSubTab('authorized')}
          style={{
            padding: '12px 20px',
            border: 'none',
            borderBottom: activeSubTab === 'authorized' ? '3px solid var(--primary-color)' : '3px solid transparent',
            background: 'none',
            fontSize: '0.95rem',
            fontWeight: '700',
            color: activeSubTab === 'authorized' ? 'var(--primary-color)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s ease',
            marginBottom: '-2px'
          }}
        >
          <ShieldCheck size={18} />
          <span>Authorized City Partners ({authorizedPartners.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('pipeline')}
          style={{
            padding: '12px 20px',
            border: 'none',
            borderBottom: activeSubTab === 'pipeline' ? '3px solid var(--primary-color)' : '3px solid transparent',
            background: 'none',
            fontSize: '0.95rem',
            fontWeight: '700',
            color: activeSubTab === 'pipeline' ? 'var(--primary-color)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s ease',
            marginBottom: '-2px'
          }}
        >
          <Clock size={18} />
          <span>Onboarding Pipeline & Applications ({pipelineApplicants.length})</span>
          {pipelineApplicants.length > 0 && (
            <span style={{
              background: '#f59e0b',
              color: '#ffffff',
              borderRadius: '10px',
              padding: '1px 7px',
              fontSize: '0.72rem',
              fontWeight: '800'
            }}>
              {pipelineApplicants.length} Pending
            </span>
          )}
        </button>
      </div>

      {/* Summary KPI Banner for Pipeline */}
      {activeSubTab === 'pipeline' && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
          gap: '14px', 
          marginBottom: '20px' 
        }}>
          <div className="stats-card" style={{ padding: '14px 18px', borderLeft: '4px solid #f59e0b' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>1. UNDER REVIEW</div>
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#f59e0b', marginTop: '2px' }}>{underReviewCount}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Initial screening</div>
          </div>

          <div className="stats-card" style={{ padding: '14px 18px', borderLeft: '4px solid #3b82f6' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>2. INTERVIEW ROUND</div>
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#3b82f6', marginTop: '2px' }}>{interviewCount}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Capability assessment</div>
          </div>

          <div className="stats-card" style={{ padding: '14px 18px', borderLeft: '4px solid #8b5cf6' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>3. STRATEGY MEETING</div>
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#8b5cf6', marginTop: '2px' }}>{meetingCount}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Commission & logistics</div>
          </div>

          <div className="stats-card" style={{ padding: '14px 18px', borderLeft: '4px solid #ec4899' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>4. FINAL EVALUATION</div>
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#ec4899', marginTop: '2px' }}>{finalRoundCount}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Ready for authority grant</div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="filters-container" style={{ marginBottom: '20px' }}>
        <div className="filter-group" style={{ flex: '1', minWidth: '220px' }}>
          <label>Search {activeSubTab === 'authorized' ? 'Partners' : 'Applicants'}</label>
          <div className="input-wrapper">
            <Search className="input-icon" size={16} />
            <input
              type="text"
              placeholder="Search by name, email, city, app ID or phone..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-group" style={{ minWidth: '180px' }}>
          <label>Filter by City</label>
          <select value={selectedCityFilter} onChange={e => setSelectedCityFilter(e.target.value)}>
            <option value="All">All Cities</option>
            {uniqueCities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>

        {activeSubTab === 'pipeline' && (
          <div className="filter-group" style={{ minWidth: '180px' }}>
            <label>Filter by Round</label>
            <select value={selectedStageFilter} onChange={e => setSelectedStageFilter(e.target.value)}>
              <option value="All">All Onboarding Rounds</option>
              <option value="under_review">1. Under Initial Review</option>
              <option value="interview">2. Interview Round</option>
              <option value="meeting">3. Strategy Meeting</option>
              <option value="final_round">4. Final Evaluation</option>
              <option value="rejected">Declined Applications</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: AUTHORIZED CITY PARTNERS VIEW */}
      {activeSubTab === 'authorized' && (
        <>
          {paginatedItems.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              background: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px dashed var(--border-color)'
            }}>
              <ShieldAlert size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ margin: '0 0 8px', color: 'var(--text-main)' }}>No Authorized Partners Found</h3>
              <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No active partners match your filters. Check the "Onboarding Pipeline" tab to approve pending applicants.
              </p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
              gap: '20px',
              marginBottom: '24px'
            }}>
              {paginatedItems.map(partner => {
                const grantedCount = partner.permissions ? partner.permissions.length : 0;
                const isFullAuthority = grantedCount === ALL_PERMISSIONS.length;

                return (
                  <div
                    key={partner.id}
                    style={{
                      background: 'var(--bg-card)',
                      borderRadius: '16px',
                      border: `1px solid ${partner.is_active ? 'var(--border-color)' : '#fca5a5'}`,
                      boxShadow: 'var(--shadow-sm)',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '4px',
                      background: partner.is_active ? 'linear-gradient(90deg, #ff6b00, #ff8c33)' : '#dc2626'
                    }} />

                    <div>
                      {/* Header Row */}
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{
                            width: '46px',
                            height: '46px',
                            borderRadius: '12px',
                            background: partner.is_active ? 'rgba(255, 107, 0, 0.12)' : 'rgba(220, 38, 38, 0.12)',
                            color: partner.is_active ? 'var(--primary-color)' : '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                            fontSize: '1.1rem'
                          }}>
                            {partner.city ? partner.city.substring(0, 2).toUpperCase() : 'CP'}
                          </div>
                          <div>
                            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-main)' }}>
                              {partner.name}
                            </h3>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                              {partner.role_title || 'Authorized City Partner'}
                            </div>
                          </div>
                        </div>

                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 10px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          background: partner.is_active ? '#dcfce7' : '#fee2e2',
                          color: partner.is_active ? '#15803d' : '#b91c1c'
                        }}>
                          {partner.is_active ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                          {partner.is_active ? 'AUTHORIZED' : 'SUSPENDED'}
                        </span>
                      </div>

                      {/* Assigned City Scope Badge */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'var(--bg-card-alt, #f8fafc)',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        marginBottom: '14px',
                        border: '1px solid var(--border-color)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Building2 size={16} color="var(--primary-color)" />
                          <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-main)' }}>
                            📍 {partner.city} Region
                          </span>
                        </div>
                        {partner.application_id && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                            {partner.application_id}
                          </span>
                        )}
                      </div>

                      {/* Contact & Credentials */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px', fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                          <Mail size={15} />
                          <span style={{ color: 'var(--text-main)', fontWeight: '500' }}>{partner.email}</span>
                        </div>
                        {partner.phone && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                            <Phone size={15} />
                            <span>{partner.phone}</span>
                          </div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                          <KeyRound size={15} />
                          <span>Password: <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#0f172a' }}>{partner.password}</code></span>
                        </div>
                      </div>

                      {/* Authorities Summary */}
                      <div style={{ marginBottom: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                            Granted Authorities
                          </span>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            color: isFullAuthority ? 'var(--primary-color)' : '#0284c7'
                          }}>
                            {grantedCount} / {ALL_PERMISSIONS.length} Permissions
                          </span>
                        </div>
                        
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {ALL_PERMISSIONS.slice(0, 4).map(perm => {
                            const has = partner.permissions && partner.permissions.includes(perm.id);
                            return (
                              <span
                                key={perm.id}
                                style={{
                                  fontSize: '0.7rem',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  background: has ? '#e0f2fe' : '#f1f5f9',
                                  color: has ? '#0369a1' : '#94a3b8',
                                  textDecoration: has ? 'none' : 'line-through',
                                  fontWeight: '600'
                                }}
                              >
                                {perm.label}
                              </span>
                            );
                          })}
                          {grantedCount > 4 && (
                            <span style={{
                              fontSize: '0.7rem',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: 'rgba(255, 107, 0, 0.1)',
                              color: 'var(--primary-color)',
                              fontWeight: '700'
                            }}>
                              +{grantedCount - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderTop: '1px solid var(--border-color)',
                      paddingTop: '14px',
                      marginTop: '8px',
                      gap: '8px',
                      flexWrap: 'wrap'
                    }}>
                      <button
                        className="btn-secondary"
                        onClick={() => onSwitchToPartner(partner)}
                        disabled={!partner.is_active}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '0.8rem',
                          padding: '6px 12px',
                          background: partner.is_active ? '#fff7ed' : '#f1f5f9',
                          color: partner.is_active ? '#c2410c' : '#94a3b8',
                          borderColor: partner.is_active ? '#ffedd5' : 'transparent',
                          fontWeight: '700'
                        }}
                      >
                        <LogIn size={15} />
                        <span>Launch Portal</span>
                      </button>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => onTogglePartnerStatus(partner.id)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--bg-card)',
                            color: partner.is_active ? '#dc2626' : '#16a34a',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.75rem',
                            fontWeight: '600'
                          }}
                        >
                          {partner.is_active ? <Lock size={14} /> : <Unlock size={14} />}
                          <span>{partner.is_active ? 'Suspend' : 'Reactivate'}</span>
                        </button>

                        <button
                          onClick={() => onEditPartner(partner)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '8px',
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
                        >
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </button>

                        <button
                          onClick={() => onDeletePartner(partner.id)}
                          style={{
                            padding: '6px 8px',
                            borderRadius: '8px',
                            border: '1px solid #fee2e2',
                            background: '#fef2f2',
                            color: '#dc2626',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: ONBOARDING PIPELINE & APPLICATIONS VIEW */}
      {activeSubTab === 'pipeline' && (
        <>
          {paginatedItems.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              background: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px dashed var(--border-color)'
            }}>
              <Clock size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ margin: '0 0 8px', color: 'var(--text-main)' }}>No Pending Applications in this Filter</h3>
              <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                All applicant responsibility requests have been processed.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              {paginatedItems.map(applicant => {
                const stageObj = ONBOARDING_STAGES.find(s => s.id === applicant.status) || ONBOARDING_STAGES[0];

                return (
                  <div
                    key={applicant.id}
                    style={{
                      background: 'var(--bg-card)',
                      borderRadius: '14px',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-sm)',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px'
                    }}
                  >
                    {/* Top Row: Applicant summary & stage badge */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '12px',
                          background: `${stageObj.color}15`,
                          color: stageObj.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '1.1rem'
                        }}>
                          {stageObj.step > 0 ? `R${stageObj.step}` : 'X'}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-main)' }}>
                              {applicant.name}
                            </h3>
                            <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-muted)', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                              {applicant.application_id}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Target City: <strong style={{ color: 'var(--primary-color)' }}>📍 {applicant.city}</strong> • Applied: {new Date(applicant.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      {/* Current Round Badge */}
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontSize: '0.82rem',
                        fontWeight: '800',
                        background: `${stageObj.color}18`,
                        color: stageObj.color,
                        border: `1px solid ${stageObj.color}40`
                      }}>
                        <Clock size={15} />
                        <span>Round {stageObj.step}/5: {stageObj.label}</span>
                      </span>
                    </div>

                    {/* Applicant Responsibility Details Grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: '12px',
                      background: 'var(--bg-card-alt, #f8fafc)',
                      padding: '14px 16px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.85rem'
                    }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>
                          <Briefcase size={14} /> Operations Experience
                        </div>
                        <div style={{ color: 'var(--text-main)' }}>
                          {applicant.experience || 'Not specified'}
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>
                          <Truck size={14} /> Fleet & Office Capacity
                        </div>
                        <div style={{ color: 'var(--text-main)' }}>
                          {applicant.capacity || 'Not specified'}
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>
                          <FileText size={14} /> Statement of Responsibility
                        </div>
                        <div style={{ color: 'var(--text-main)' }}>
                          "{applicant.motivation || 'Ready to manage city operations'}"
                        </div>
                      </div>
                    </div>

                    {/* Stage specific notes / scheduled date */}
                    {(applicant.stage_notes || applicant.scheduled_date) && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        background: '#eff6ff',
                        borderRadius: '8px',
                        border: '1px solid #bfdbfe',
                        fontSize: '0.82rem',
                        flexWrap: 'wrap',
                        gap: '8px'
                      }}>
                        <div style={{ color: '#1e40af' }}>
                          <strong>Round Notes:</strong> {applicant.stage_notes}
                        </div>
                        {applicant.scheduled_date && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#1e3a8a', fontWeight: '600' }}>
                            <Calendar size={14} />
                            <span>Scheduled: {new Date(applicant.scheduled_date).toLocaleString()}</span>
                          </div>
                        )}
                        {applicant.meeting_link && (
                          <a
                            href={applicant.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#2563eb', fontWeight: '700' }}
                          >
                            <Video size={14} /> Join Meeting
                          </a>
                        )}
                      </div>
                    )}

                    {/* Action Bar for Advancing Rounds */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderTop: '1px solid var(--border-color)',
                      paddingTop: '14px',
                      flexWrap: 'wrap',
                      gap: '10px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        <span><Mail size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />{applicant.email}</span>
                        {applicant.phone && <span><Phone size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />{applicant.phone}</span>}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {/* Decline button */}
                        {applicant.status !== 'rejected' && (
                          <button
                            onClick={() => onAdvanceStage(applicant, 'rejected')}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: '1px solid #fee2e2',
                              background: '#fff1f2',
                              color: '#e11d48',
                              fontSize: '0.78rem',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            Decline Application
                          </button>
                        )}

                        {/* Stage Progression Buttons */}
                        {applicant.status === 'under_review' && (
                          <button
                            className="btn-primary"
                            onClick={() => onAdvanceStage(applicant, 'interview')}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '7px 14px' }}
                          >
                            <span>Schedule Interview Round</span>
                            <ChevronRight size={14} />
                          </button>
                        )}

                        {applicant.status === 'interview' && (
                          <button
                            className="btn-primary"
                            onClick={() => onAdvanceStage(applicant, 'meeting')}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '7px 14px' }}
                          >
                            <span>Advance to Strategy Meeting</span>
                            <ChevronRight size={14} />
                          </button>
                        )}

                        {applicant.status === 'meeting' && (
                          <button
                            className="btn-primary"
                            onClick={() => onAdvanceStage(applicant, 'final_round')}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '7px 14px' }}
                          >
                            <span>Move to Final Evaluation Round</span>
                            <ChevronRight size={14} />
                          </button>
                        )}

                        {applicant.status === 'final_round' && (
                          <button
                            onClick={() => onGrantAuthority(applicant)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '0.82rem',
                              padding: '8px 16px',
                              borderRadius: '8px',
                              border: 'none',
                              background: 'linear-gradient(135deg, #16a34a, #15803d)',
                              color: '#ffffff',
                              fontWeight: '800',
                              cursor: 'pointer',
                              boxShadow: '0 2px 8px rgba(22, 163, 74, 0.3)'
                            }}
                          >
                            <Award size={16} />
                            <span>Grant City Authority & Activate</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Pagination */}
      {filteredItems.length > pageSize && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          totalItems={filteredItems.length}
        />
      )}
    </div>
  );
}
