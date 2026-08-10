import React, { useState, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import Pagination from '../components/ui/Pagination';
import StatusBadge from '../components/ui/StatusBadge';

export default function OrdersView({
  orders = [],
  searchQuery = '',
  onRefresh,
  handleUpdateOrderStatus,
  setSelectedOrder
}) {
  const [selectedOrderCity, setSelectedOrderCity] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const uniqueOrderCities = useMemo(() => {
    return Array.from(new Set(orders.map(o => o.delivery_city).filter(Boolean)));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesSearch = !searchQuery ||
        o.id.toString().includes(searchQuery) ||
        (o.user_name && o.user_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (o.delivery_address && o.delivery_address.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCity = selectedOrderCity === 'All' || o.delivery_city === selectedOrderCity;
      return matchesSearch && matchesCity;
    });
  }, [orders, searchQuery, selectedOrderCity]);

  // Reset pagination on filter change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedOrderCity, searchQuery, pageSize]);

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h2>All Platform Orders</h2>
          <p>View, update order logs, and manage dispatch/delivery workflow.</p>
        </div>
        <button className="btn-refresh" onClick={onRefresh}>
          <RefreshCw size={16} />
          <span>Sync Orders</span>
        </button>
      </div>

      <div className="filters-container">
        <div className="filter-group" style={{ maxWidth: '250px' }}>
          <label>City Wise Filter</label>
          <select value={selectedOrderCity} onChange={e => setSelectedOrderCity(e.target.value)}>
            <option value="All">All Cities</option>
            {uniqueOrderCities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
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
