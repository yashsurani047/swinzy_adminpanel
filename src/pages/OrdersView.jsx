import React, { useState, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import StatusBadge from '../components/ui/StatusBadge';
import { getAllAvailableCities } from '../utils/cityUtils';

export default function OrdersView({
  orders = [],
  citiesList = [],
  vendors = [],
  searchQuery = '',
  onRefresh,
  handleUpdateOrderStatus,
  setSelectedOrder,
  cityScope = null
}) {
  const [selectedOrderCity, setSelectedOrderCity] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const availableCities = useMemo(() => {
    return getAllAvailableCities(citiesList, [orders, vendors]);
  }, [citiesList, orders, vendors]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery ||
        o.id.toString().includes(searchQuery) ||
        (o.user_name && o.user_name.toLowerCase().includes(q)) ||
        (o.delivery_address && o.delivery_address.toLowerCase().includes(q)) ||
        (o.kitchen_name && o.kitchen_name.toLowerCase().includes(q));

      const matchesStatus = selectedStatusFilter === 'All' || o.order_status === selectedStatusFilter;

      if (cityScope) {
        return matchesSearch && matchesStatus;
      }

      const matchesCity = selectedOrderCity === 'All' ||
        (o.delivery_city && o.delivery_city.toLowerCase() === selectedOrderCity.toLowerCase()) ||
        (o.delivery_address && o.delivery_address.toLowerCase().includes(selectedOrderCity.toLowerCase()));

      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [orders, searchQuery, selectedOrderCity, selectedStatusFilter, cityScope]);

  // Reset pagination on filter change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedOrderCity, selectedStatusFilter, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>{cityScope ? `${cityScope} Orders Workflow` : 'All Platform Orders'}</h2>
          <p>
            {cityScope 
              ? `Real-time incoming orders, dispatch schedules, and delivery logs for ${cityScope}.`
              : 'View, update order logs, and manage dispatch/delivery workflow across all territories.'}
          </p>
        </div>
        <button className="btn-refresh" onClick={onRefresh}>
          <RefreshCw size={16} />
          <span>Sync Orders</span>
        </button>
      </div>

      <div className="filters-container">
        {cityScope ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0', fontSize: '0.85rem' }}>
            <span style={{ fontWeight: '800', color: '#ea580c' }}>📍 Scoped to: {cityScope}</span>
            <span style={{ color: 'var(--text-muted)' }}>({filteredOrders.length} orders found)</span>
          </div>
        ) : (
          <div className="filter-group" style={{ maxWidth: '250px' }}>
            <label>City Wise Filter</label>
            <select value={selectedOrderCity} onChange={e => setSelectedOrderCity(e.target.value)}>
              <option value="All">All Cities ({availableCities.length})</option>
              {availableCities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        )}

        <div className="filter-group" style={{ maxWidth: '220px' }}>
          <label>Status Filter</label>
          <select value={selectedStatusFilter} onChange={e => setSelectedStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="card-section" style={{ padding: 0 }}>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ minWidth: '90px' }}>Order ID</th>
                <th style={{ minWidth: '160px' }}>Customer Name</th>
                <th style={{ minWidth: '220px' }}>Dispatch Location</th>
                <th style={{ minWidth: '110px' }}>City</th>
                <th style={{ minWidth: '100px' }}>Method</th>
                <th style={{ minWidth: '120px' }}>Status Badge</th>
                <th style={{ minWidth: '110px' }}>Gross Total</th>
                <th style={{ minWidth: '180px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedOrders.map(order => (
                <tr key={order.id}>
                  <td style={{ fontWeight: 'bold' }}>#{order.id}</td>
                  <td>{order.user_name || 'Platform Customer'}</td>
                  <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={order.delivery_address || ''}>
                    {order.delivery_address || 'Delivering to Customer Address'}
                  </td>
                  <td>{order.delivery_city || 'N/A'}</td>
                  <td>{order.payment_method || 'Online'}</td>
                  <td>
                    <StatusBadge status={order.order_status} />
                  </td>
                  <td style={{ fontWeight: '600' }}>₹{order.total_amount}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <select
                        className="select-status"
                        value={order.order_status || 'pending'}
                        onChange={e => handleUpdateOrderStatus(order.id, e.target.value)}
                        style={{ margin: 0 }}
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        className="btn-secondary"
                        style={{
                          padding: '6px 12px',
                          fontSize: '0.8rem',
                          color: 'var(--primary-color)',
                          borderColor: 'var(--primary-color)'
                        }}
                        onClick={() => setSelectedOrder(order)}
                      >
                        View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No orders found matching criteria.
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
          totalItems={filteredOrders.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
}
