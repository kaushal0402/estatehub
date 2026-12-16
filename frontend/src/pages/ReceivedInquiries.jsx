import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import InquiryConversation from '../components/InquiryConversation';

const ReceivedInquiries = () => {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  const fetchReceivedInquiries = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/inquiries/received', { signal });
      setInquiries(res.data);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching received inquiries:', err);
        setInquiries([]);
        setError(err.response?.data?.message || 'Failed to load received inquiries. Please try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchReceivedInquiries(controller.signal);
    return () => controller.abort();
  }, [fetchReceivedInquiries]);

  const handleStatusChange = async (inquiryId, newStatus) => {
    try {
      setUpdatingId(inquiryId);
      const res = await api.put(`/inquiries/${inquiryId}`, { status: newStatus });
      setInquiries(
        (current) => current.map((inq) => (inq._id === inquiryId ? { ...inq, status: res.data.status } : inq))
      );
      setError('');
    } catch (err) {
      console.error('Error updating inquiry status:', err);
      setError(err.response?.data?.message || 'Failed to update inquiry status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleInquiryUpdate = (updatedInquiry) => {
    setInquiries((current) => current.map((inquiry) => (
      inquiry._id === updatedInquiry._id
        ? { ...inquiry, status: updatedInquiry.status, replies: updatedInquiry.replies }
        : inquiry
    )));
  };

  const filteredInquiries = inquiries.filter((inq) => {
    if (filterStatus === 'All') return true;
    return inq.status === filterStatus;
  });

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold mb-1">Received Inquiries</h2>
          <p className="text-muted mb-0">View and manage inquiries received for your property listings.</p>
        </div>
        <Link to="/dashboard" className="btn btn-outline-green btn-sm">
          <i className="bi bi-speedometer2 me-1"></i> Dashboard
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="d-flex gap-2 mb-4">
        {['All', 'Pending', 'Contacted', 'Closed'].map((status) => (
          <button
            key={status}
            type="button"
            className={`btn btn-sm ${filterStatus === status ? 'btn-success fw-semibold' : 'btn-light border'}`}
            onClick={() => setFilterStatus(status)}
          >
            {status} ({status === 'All' ? inquiries.length : inquiries.filter((i) => i.status === status).length})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading inquiries...</span>
          </div>
        </div>
      ) : error && inquiries.length === 0 ? (
        <div className="alert alert-danger" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={() => fetchReceivedInquiries()}>
            Retry
          </button>
        </div>
      ) : filteredInquiries.length === 0 ? (
        <div className="card p-5 text-center border-0 shadow-sm bg-white rounded-4">
          <i className="bi bi-inbox fs-1 text-muted mb-2"></i>
          <h4>No Inquiries Found</h4>
          <p className="text-muted small">
            {filterStatus === 'All'
              ? 'No one has sent inquiries for your properties yet.'
              : `No inquiries with status "${filterStatus}".`}
          </p>
        </div>
      ) : (
        <>
        {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
        <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ minWidth: '220px' }}>Property</th>
                  <th>Sender Information</th>
                  <th style={{ minWidth: '360px' }}>Conversation</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th className="text-end">Update Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredInquiries.map((inq) => (
                  <tr key={inq._id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img
                          src={inq.property?.images?.[0] || inq.property?.image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=200&q=80'}
                          alt=""
                          className="rounded-3 object-fit-cover"
                          style={{ width: '50px', height: '50px' }}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=200&q=80';
                          }}
                        />
                        <div>
                          {inq.property?._id ? (
                            <Link to={`/properties/${inq.property._id}`} className="fw-bold text-dark text-decoration-none">
                              {inq.property.title}
                            </Link>
                          ) : (
                            <span className="fw-bold text-dark">
                              {inq.propertySnapshot?.title || 'Property removed'}
                            </span>
                          )}
                          <div className="text-muted small">
                            {inq.property?.location || inq.propertySnapshot?.location},{' '}
                            {inq.property?.city || inq.propertySnapshot?.city}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-semibold text-dark">{inq.buyer?.name || 'User'}</div>
                      <div className="text-muted small">
                        <i className="bi bi-telephone me-1 text-success"></i>
                        <a href={`tel:${inq.buyer?.phone}`} className="text-decoration-none text-muted">
                          {inq.buyer?.phone}
                        </a>
                      </div>
                      <div className="text-muted small">
                        <i className="bi bi-envelope me-1 text-success"></i>
                        <a href={`mailto:${inq.buyer?.email}`} className="text-decoration-none text-muted">
                          {inq.buyer?.email}
                        </a>
                      </div>
                    </td>
                    <td>
                      <InquiryConversation inquiry={inq} onUpdated={handleInquiryUpdate} />
                    </td>
                    <td>
                      <span className={`badge ${
                        inq.status === 'Contacted'
                          ? 'bg-primary'
                          : inq.status === 'Closed'
                          ? 'bg-secondary'
                          : 'bg-warning text-dark'
                      }`}>
                        {inq.status}
                      </span>
                    </td>
                    <td className="text-muted small">
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </td>
                    <td className="text-end">
                      <select
                        className="form-select form-select-sm d-inline-block w-auto"
                        value={inq.status}
                        disabled={updatingId === inq._id}
                        onChange={(e) => handleStatusChange(inq._id, e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}
    </div>
  );
};

export default ReceivedInquiries;
