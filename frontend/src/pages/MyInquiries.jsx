import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import InquiryConversation from '../components/InquiryConversation';

const MyInquiries = () => {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchInquiries = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/inquiries/my', { signal });
      setInquiries(res.data);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching buyer inquiries:', err);
        setInquiries([]);
        setError(err.response?.data?.message || 'Failed to load your inquiries. Please try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchInquiries(controller.signal);
    return () => controller.abort();
  }, [fetchInquiries]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Contacted':
        return <span className="badge bg-primary">Contacted</span>;
      case 'Closed':
        return <span className="badge bg-secondary">Closed</span>;
      case 'Pending':
      default:
        return <span className="badge bg-warning text-dark">Pending</span>;
    }
  };

  const handleInquiryUpdate = (updatedInquiry) => {
    setInquiries((current) => current.map((inquiry) => (
      inquiry._id === updatedInquiry._id
        ? { ...inquiry, status: updatedInquiry.status, replies: updatedInquiry.replies }
        : inquiry
    )));
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold mb-1">My Sent Inquiries</h2>
          <p className="text-muted mb-0">Track inquiries and messages you have sent about properties.</p>
        </div>
        <Link to="/properties" className="btn btn-primary-green btn-sm">
          <i className="bi bi-search me-1"></i> Browse More
        </Link>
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
          <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={() => fetchInquiries()}>
            Retry
          </button>
        </div>
      ) : inquiries.length === 0 ? (
        <div className="card p-5 text-center border-0 shadow-sm bg-white rounded-4">
          <i className="bi bi-chat-square-dots fs-1 text-muted mb-3"></i>
          <h4>No Inquiries Submitted Yet</h4>
          <p className="text-muted small">You haven't sent any messages or inquiry requests to property owners.</p>
          <div className="mt-3">
            <Link to="/properties" className="btn btn-primary-green">
              Browse Available Properties
            </Link>
          </div>
        </div>
      ) : (
        <>
        {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
        <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" style={{ minWidth: '220px' }}>Property</th>
                  <th scope="col">Owner Contact</th>
                  <th scope="col" style={{ minWidth: '360px' }}>Conversation</th>
                  <th scope="col">Status</th>
                  <th scope="col">Date Sent</th>
                  <th scope="col" className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.map((inq) => (
                  <tr key={inq._id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img
                          src={inq.property?.images?.[0] || inq.property?.image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=200&q=80'}
                          alt=""
                          className="rounded-3 object-fit-cover"
                          style={{ width: '56px', height: '56px' }}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=200&q=80';
                          }}
                        />
                        <div>
                          {inq.property?._id ? (
                            <Link to={`/properties/${inq.property._id}`} className="fw-semibold text-dark text-decoration-none">
                              {inq.property.title}
                            </Link>
                          ) : (
                            <span className="fw-semibold text-dark">
                              {inq.propertySnapshot?.title || 'Property removed'}
                            </span>
                          )}
                          <div className="text-muted small">
                            <i className="bi bi-geo-alt me-1"></i>
                            {inq.property?.location || inq.propertySnapshot?.location},{' '}
                            {inq.property?.city || inq.propertySnapshot?.city}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-semibold">                      {inq.owner?.name || 'Property contact'}</div>
                      <div className="small text-muted">
                        <i className="bi bi-telephone me-1"></i>
                        {inq.owner?.phone}
                      </div>
                      <div className="small text-muted">
                        <i className="bi bi-envelope me-1"></i>
                        {inq.owner?.email}
                      </div>
                    </td>
                    <td>
                      <InquiryConversation inquiry={inq} onUpdated={handleInquiryUpdate} />
                    </td>
                    <td>{getStatusBadge(inq.status)}</td>
                    <td className="text-muted small">
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </td>
                    <td className="text-end">
                      {inq.property?._id ? (
                        <Link to={`/properties/${inq.property._id}`} className="btn btn-sm btn-outline-green">
                          View
                        </Link>
                      ) : (
                        <span className="text-muted small">Removed</span>
                      )}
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

export default MyInquiries;
