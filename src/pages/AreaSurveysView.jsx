import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  MapPin,
  Users,
  TrendingUp,
  BarChart3,
  RefreshCw,
  Search,
  ExternalLink,
  Calendar,
  Phone,
  Mail,
  Download,
  CheckCircle2,
  Compass
} from 'lucide-react';
import { apiFetch } from '../services/api';
import Pagination from '../components/ui/Pagination';

export default function AreaSurveysView({ scopedCity = null }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState({
    total_surveys: 0,
    overall_total: 0,
    unique_users: 0,
    total_cities: 0,
    city_summaries: [],
    surveys: []
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState(scopedCity || 'All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchSurveys = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const cityParam = scopedCity ? `?city=${encodeURIComponent(scopedCity)}` : '';
      const res = await apiFetch(`/service-surveys/admin-summary/${cityParam}`);
      if (res && res.ok) {
        const json = await res.json();
        if (json && json.status === 'success') {
          setData(json);
        }
      }
    } catch (err) {
      console.error('Failed to fetch area surveys:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [scopedCity]);

  useEffect(() => {
    fetchSurveys();
  }, [fetchSurveys]);

  // Extract unique cities list for dropdown
  const citiesList = useMemo(() => {
    const list = data.city_summaries.map(s => s.city);
    return ['All', ...list];
  }, [data.city_summaries]);

  // Top requested hotspot city
  const topCity = useMemo(() => {
    if (!data.city_summaries || data.city_summaries.length === 0) return null;
    return data.city_summaries[0];
  }, [data.city_summaries]);

  // Filtered survey logs
  const filteredSurveys = useMemo(() => {
    return (data.surveys || []).filter(s => {
      // City Filter
      if (selectedCity !== 'All' && s.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = (s.user_name || '').toLowerCase().includes(q);
        const cityMatch = (s.city || '').toLowerCase().includes(q);
        const areaMatch = (s.area_name || '').toLowerCase().includes(q);
        const phoneMatch = (s.user_phone || '').includes(q);
        return nameMatch || cityMatch || areaMatch || phoneMatch;
      }
      return true;
    });
  }, [data.surveys, selectedCity, searchQuery]);

  // Paginated records
  const totalPages = Math.ceil(filteredSurveys.length / pageSize) || 1;
  const paginatedSurveys = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSurveys.slice(start, start + pageSize);
  }, [filteredSurveys, currentPage, pageSize]);

  // CSV Export
  const handleExportCSV = () => {
    if (filteredSurveys.length === 0) return;
    const headers = ['ID', 'User Name', 'Phone', 'Email', 'City', 'Area', 'Latitude', 'Longitude', 'Created At'];
    const rows = filteredSurveys.map(s => [
      s.id,
      `"${s.user_name || ''}"`,
      `"${s.user_phone || ''}"`,
      `"${s.user_email || ''}"`,
      `"${s.city || ''}"`,
      `"${s.area_name || ''}"`,
      s.latitude || '',
      s.longitude || '',
      `"${s.created_at || ''}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `swinzy_area_surveys_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-container" style={{ padding: '24px 28px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* ─── HEADER ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #10B981, #059669)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)'
            }}>
              <MapPin size={22} color="#fff" />
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '800', margin: 0, color: 'var(--text-color, #111827)' }}>
                Area Demand Surveys
              </h1>
              <p style={{ margin: '3px 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary, #6B7280)' }}>
                Rapido-style service requests from unserviceable zones — analyze where consumers want Swinzy to expand next.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => fetchSurveys(true)}
            disabled={refreshing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 16px',
              borderRadius: 10,
              border: '1px solid var(--border-color, #E5E7EB)',
              background: 'var(--card-bg, #FFFFFF)',
              color: 'var(--text-color, #374151)',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: refreshing ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
            }}
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            onClick={handleExportCSV}
            disabled={filteredSurveys.length === 0}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 16px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #16A34A, #15803D)',
              color: '#fff',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: filteredSurveys.length === 0 ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)'
            }}
          >
            <Download size={15} />
            Export CSV
          </button>
        </div>
      </div>

      {/* ─── KPI METRIC STATS CARDS ─── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
        marginBottom: 28
      }}>
        {/* Total Surveys */}
        <div style={{
          background: 'var(--card-bg, #FFFFFF)',
          borderRadius: 16,
          padding: '18px 20px',
          border: '1px solid var(--border-color, #E5E7EB)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#059669' }}>
                Total Surveys Taken
              </span>
              <h2 style={{ fontSize: '1.9rem', fontWeight: '900', margin: '6px 0 0 0', color: 'var(--text-color, #111827)' }}>
                {data.overall_total}
              </h2>
            </div>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(16, 185, 129, 0.1)', color: '#10B981' }}>
              <BarChart3 size={24} />
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: '0.75rem', color: '#6B7280', display: 'flex', alignItems: 'center', gap: 5 }}>
            <CheckCircle2 size={13} color="#10B981" />
            <span>1 vote per user account verified</span>
          </div>
        </div>

        {/* Total Regions/Cities */}
        <div style={{
          background: 'var(--card-bg, #FFFFFF)',
          borderRadius: 16,
          padding: '18px 20px',
          border: '1px solid var(--border-color, #E5E7EB)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#2563EB' }}>
                Unserviced Cities
              </span>
              <h2 style={{ fontSize: '1.9rem', fontWeight: '900', margin: '6px 0 0 0', color: 'var(--text-color, #111827)' }}>
                {data.total_cities}
              </h2>
            </div>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(37, 99, 235, 0.1)', color: '#2563EB' }}>
              <Compass size={24} />
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: '0.75rem', color: '#6B7280' }}>
            High-interest expansion zones
          </div>
        </div>

        {/* Unique Users */}
        <div style={{
          background: 'var(--card-bg, #FFFFFF)',
          borderRadius: 16,
          padding: '18px 20px',
          border: '1px solid var(--border-color, #E5E7EB)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#7C3AED' }}>
                Unique Customers
              </span>
              <h2 style={{ fontSize: '1.9rem', fontWeight: '900', margin: '6px 0 0 0', color: 'var(--text-color, #111827)' }}>
                {data.unique_users}
              </h2>
            </div>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(124, 58, 237, 0.1)', color: '#7C3AED' }}>
              <Users size={24} />
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: '0.75rem', color: '#6B7280' }}>
            Awaiting service launch
          </div>
        </div>

        {/* Top Demand Hotspot */}
        <div style={{
          background: 'var(--card-bg, #FFFFFF)',
          borderRadius: 16,
          padding: '18px 20px',
          border: '1px solid var(--border-color, #E5E7EB)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.6px', color: '#EA580C' }}>
                Top Demand Hotspot
              </span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: '900', margin: '6px 0 0 0', color: 'var(--text-color, #111827)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '170px' }}>
                {topCity ? topCity.city : 'N/A'}
              </h2>
            </div>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(234, 88, 12, 0.1)', color: '#EA580C' }}>
              <TrendingUp size={24} />
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: '0.75rem', color: '#6B7280' }}>
            {topCity ? `${topCity.count} votes (${topCity.percentage}%)` : 'No data yet'}
          </div>
        </div>
      </div>

      {/* ─── CITY-WISE DEMAND BREAKDOWN CARDS ─── */}
      <div style={{ marginBottom: 30 }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 14px 0', color: 'var(--text-color, #1F2937)' }}>
          City-Wise Demand Breakdown
        </h3>

        {data.city_summaries.length === 0 ? (
          <div style={{
            background: 'var(--card-bg, #FFFFFF)',
            borderRadius: 14,
            padding: 32,
            textAlign: 'center',
            border: '1px dashed var(--border-color, #E5E7EB)',
            color: '#6B7280'
          }}>
            No area demand surveys recorded yet. Once users in unserviced areas tap &quot;Request Swinzy&quot;, their locations and demand counts will display here.
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 16
          }}>
            {data.city_summaries.map((item, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setSelectedCity(selectedCity === item.city ? 'All' : item.city);
                  setCurrentPage(1);
                }}
                style={{
                  background: selectedCity === item.city ? 'rgba(16, 185, 129, 0.04)' : 'var(--card-bg, #FFFFFF)',
                  border: selectedCity === item.city ? '2px solid #10B981' : '1px solid var(--border-color, #E5E7EB)',
                  borderRadius: 14,
                  padding: 16,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: selectedCity === item.city ? '0 4px 14px rgba(16, 185, 129, 0.12)' : '0 2px 4px rgba(0,0,0,0.02)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MapPin size={18} color="#10B981" />
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-color, #111827)' }}>
                      {item.city}
                    </span>
                  </div>
                  <span style={{
                    background: '#DCFCE7',
                    color: '#15803D',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: 20
                  }}>
                    {item.count} {item.count === 1 ? 'Survey' : 'Surveys'}
                  </span>
                </div>

                {/* Progress bar */}
                <div style={{ width: '100%', height: 6, background: '#F3F4F6', borderRadius: 10, overflow: 'hidden', marginBottom: 10 }}>
                  <div style={{
                    width: `${Math.min(item.percentage, 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #10B981, #059669)',
                    borderRadius: 10
                  }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#6B7280', marginBottom: 8 }}>
                  <span>Share of total requests</span>
                  <span style={{ fontWeight: 700, color: '#111827' }}>{item.percentage}%</span>
                </div>

                {/* Top Localities in this city */}
                {item.top_areas && item.top_areas.length > 0 && (
                  <div style={{ borderTop: '1px solid #F3F4F6', paddingTop: 8, marginTop: 4 }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase' }}>
                      Key Localities:
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4 }}>
                      {item.top_areas.map((a, aIdx) => (
                        <span key={aIdx} style={{
                          background: '#F9FAFB',
                          border: '1px solid #E5E7EB',
                          fontSize: '0.72rem',
                          color: '#4B5563',
                          padding: '2px 8px',
                          borderRadius: 6
                        }}>
                          {a.area_name.split(',')[0]} ({a.area_count})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── DETAILED SURVEY LOG TABLE ─── */}
      <div style={{
        background: 'var(--card-bg, #FFFFFF)',
        borderRadius: 16,
        border: '1px solid var(--border-color, #E5E7EB)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        overflow: 'hidden'
      }}>
        {/* Table Filters Bar */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-color, #E5E7EB)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div>
            <h4 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', color: 'var(--text-color, #111827)' }}>
              Individual Survey Submissions
            </h4>
            <span style={{ fontSize: '0.8rem', color: '#6B7280' }}>
              Showing {filteredSurveys.length} submissions {selectedCity !== 'All' ? `for ${selectedCity}` : ''}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Search Input */}
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
              <input
                type="text"
                placeholder="Search user, city, phone..."
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  padding: '7px 12px 7px 34px',
                  borderRadius: 8,
                  border: '1px solid var(--border-color, #D1D5DB)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  width: 220
                }}
              />
            </div>

            {/* City Dropdown */}
            <select
              value={selectedCity}
              onChange={e => {
                setSelectedCity(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                border: '1px solid var(--border-color, #D1D5DB)',
                fontSize: '0.85rem',
                outline: 'none',
                background: 'var(--card-bg, #FFFFFF)',
                color: 'var(--text-color, #374151)',
                fontWeight: 600
              }}
            >
              {citiesList.map(c => (
                <option key={c} value={c}>{c === 'All' ? 'All Cities' : c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', color: '#6B7280' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>ID</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Customer Name</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Contact Info</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>City</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Area / Locality</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>GPS Coordinates</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Submission Date</th>
              </tr>
            </thead>
            <tbody>
              {paginatedSurveys.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 40, textAlign: 'center', color: '#9CA3AF' }}>
                    {loading ? 'Loading demand surveys...' : 'No survey records match the current filter.'}
                  </td>
                </tr>
              ) : (
                paginatedSurveys.map(s => {
                  const dateStr = s.created_at ? new Date(s.created_at).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : 'N/A';

                  const hasGps = s.latitude && s.longitude;
                  const mapsUrl = hasGps ? `https://www.google.com/maps?q=${s.latitude},${s.longitude}` : null;

                  return (
                    <tr key={s.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.15s' }}>
                      <td style={{ padding: '14px 16px', color: '#9CA3AF', fontWeight: 600 }}>
                        #{s.id}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-color, #111827)' }}>
                          {s.user_name || 'Valued Customer'}
                        </div>
                        {s.user_id && (
                          <div style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 600 }}>
                            Registered User #{s.user_id}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {s.user_phone ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#374151' }}>
                            <Phone size={13} color="#6B7280" />
                            <span>{s.user_phone}</span>
                          </div>
                        ) : null}
                        {s.user_email ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#6B7280', fontSize: '0.75rem', marginTop: 2 }}>
                            <Mail size={12} color="#9CA3AF" />
                            <span>{s.user_email}</span>
                          </div>
                        ) : null}
                        {!s.user_phone && !s.user_email && (
                          <span style={{ color: '#9CA3AF' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          background: '#EFF6FF',
                          color: '#1D4ED8',
                          padding: '3px 9px',
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: '0.78rem'
                        }}>
                          <MapPin size={12} />
                          {s.city}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', color: '#374151', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={s.area_name}>
                        {s.area_name || s.city}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {hasGps ? (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              color: '#2563EB',
                              textDecoration: 'none',
                              fontSize: '0.78rem',
                              fontWeight: 600
                            }}
                          >
                            <span>{Number(s.latitude).toFixed(4)}, {Number(s.longitude).toFixed(4)}</span>
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span style={{ color: '#9CA3AF', fontSize: '0.75rem' }}>Location Area Only</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#6B7280', fontSize: '0.78rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Calendar size={13} color="#9CA3AF" />
                          <span>{dateStr}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredSurveys.length > 0 && (
          <div style={{ padding: '14px 20px', borderTop: '1px solid #E5E7EB' }}>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              totalItems={filteredSurveys.length}
            />
          </div>
        )}
      </div>
    </div>
  );
}
