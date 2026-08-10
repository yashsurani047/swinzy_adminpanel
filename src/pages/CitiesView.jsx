import React, { useState, useMemo } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import Pagination from '../components/ui/Pagination';

export default function CitiesView({
  citiesList = [],
  searchQuery = '',
  onRefresh,
  setIsAddCityOpen,
  openEditCityModal,
  handleDeleteCity
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredCities = useMemo(() => {
    return citiesList.filter(city => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        (city.name && city.name.toLowerCase().includes(q)) ||
        (city.district && city.district.toLowerCase().includes(q)) ||
        (city.state && city.state.toLowerCase().includes(q))
      );
    });
  }, [citiesList, searchQuery]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredCities.length / pageSize) || 1;
  const paginatedCities = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCities.slice(start, start + pageSize);
  }, [filteredCities, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>Serviceable Cities</h2>
          <p>Manage cities, districts, and states where Tiffinzy services are active.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-primary" onClick={() => setIsAddCityOpen(true)}>
            <Plus size={16} />
            <span>Add New City</span>
          </button>
          <button className="btn-refresh" onClick={onRefresh}>
            <RefreshCw size={16} />
            <span>Sync Cities</span>
          </button>
        </div>
      </div>

      {/* Cities Table */}
      <div className="card-section" style={{ padding: 0 }}>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ minWidth: '180px' }}>City Name</th>
                <th style={{ minWidth: '160px' }}>District</th>
                <th style={{ minWidth: '160px' }}>State</th>
                <th style={{ minWidth: '120px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCities.map(city => (
                <tr key={city.id}>
                  <td style={{ fontWeight: '700', color: 'var(--text-main)' }}>{city.name}</td>
                  <td>{city.district}</td>
                  <td>{city.state}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        className="btn-secondary"
                        style={{ fontSize: '0.8rem', padding: '4px 10px' }}
                        onClick={() => openEditCityModal(city)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-secondary"
                        style={{ fontSize: '0.8rem', padding: '4px 10px', color: '#ef4444', borderColor: '#fca5a5' }}
                        onClick={() => handleDeleteCity(city.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredCities.length === 0 && (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No serviceable cities found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredCities.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
}
