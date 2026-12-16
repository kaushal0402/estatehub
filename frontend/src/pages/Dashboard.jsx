import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PropertyCard from '../components/PropertyCard';

const Dashboard = () => {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [sentInquiries, setSentInquiries] = useState([]);
  const [properties, setProperties] = useState([]);
  const [receivedInquiries, setReceivedInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const [favoritesRes, sentRes, propertiesRes, receivedRes] = await Promise.all([
        api.get('/favorites', { signal }),
        api.get('/inquiries/my', { signal }),
        api.get('/properties/mine', { signal }),
        api.get('/inquiries/received', { signal })
      ]);
      setFavorites(favoritesRes.data);
      setSentInquiries(sentRes.data);
      setProperties(propertiesRes.data.properties);
      setReceivedInquiries(receivedRes.data);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') {
        console.error('Error fetching dashboard data:', error);
        setFavorites([]);
        setSentInquiries([]);
        setProperties([]);
        setReceivedInquiries([]);
        setError(error.response?.data?.message || 'Failed to load dashboard data. Please try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboardData(controller.signal);
    return () => controller.abort();
  }, [fetchDashboardData, user]);

  const handleRemoveFavorite = async (propertyId) => {
    try {
      await api.delete(`/favorites/${propertyId}`);
      setFavorites((current) => current.filter((favorite) => favorite.property._id !== propertyId));
      setError('');
    } catch (error) {
      console.error('Error removing favorite:', error);
      setError(error.response?.data?.message || 'Failed to remove this favorite.');
    }
  };

  const handleToggleAvailability = async (property) => {
    try {
      const response = await api.put(`/properties/${property._id}`, {
        isAvailable: !property.isAvailable
      });
      setProperties((current) => current.map((item) => (
        item._id === property._id ? { ...item, isAvailable: response.data.isAvailable } : item
      )));
      setError('');
    } catch (error) {
      console.error('Error updating property availability:', error);
      setError(error.response?.data?.message || 'Failed to update property availability.');
    }
  };

  const handleInquiryStatusChange = async (inquiryId, status) => {
    try {
      const response = await api.put(`/inquiries/${inquiryId}`, { status });
      setReceivedInquiries((current) => current.map((inquiry) => (
        inquiry._id === inquiryId ? { ...inquiry, status: response.data.status } : inquiry
      )));
      setError('');
    } catch (error) {
      console.error('Error updating inquiry status:', error);
      setError(error.response?.data?.message || 'Failed to update inquiry status.');
    }
  };

  const availableCount = properties.filter((property) => property.isAvailable).length;

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      {error && (
        <div className="alert alert-danger py-2" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={() => fetchDashboardData()}>
            Retry
          </button>
        </div>
      )}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold mb-1">Dashboard</h2>
          <p className="text-muted mb-0">Welcome back, <span className="fw-semibold text-dark">{user?.name}</span>.</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/properties" className="btn btn-outline-green">
            <i className="bi bi-search me-1"></i>Browse Properties
          </Link>
          <Link to="/add-property" className="btn btn-primary-green">
            <i className="bi bi-plus-circle me-1"></i>Add Property
          </Link>
        </div>
      </div>

      <div className="row g-4 mb-5">
        <div className="col-md-3 col-sm-6">
          <div className="metric-card d-flex align-items-center gap-3">
            <div className="metric-icon bg-danger-subtle text-danger"><i className="bi bi-heart-fill"></i></div>
            <div><h3 className="fw-bold mb-0">{favorites.length}</h3><span className="text-muted small">Saved Properties</span></div>
          </div>
        </div>
        <div className="col-md-3 col-sm-6">
          <div className="metric-card d-flex align-items-center gap-3">
            <div className="metric-icon bg-primary-subtle text-primary"><i className="bi bi-chat-dots-fill"></i></div>
            <div><h3 className="fw-bold mb-0">{sentInquiries.length}</h3><span className="text-muted small">Inquiries Sent</span></div>
          </div>
        </div>
        <div className="col-md-3 col-sm-6">
          <div className="metric-card d-flex align-items-center gap-3">
            <div className="metric-icon bg-success-subtle text-success"><i className="bi bi-buildings-fill"></i></div>
            <div><h3 className="fw-bold mb-0">{properties.length}</h3><span className="text-muted small">My Properties</span></div>
          </div>
        </div>
        <div className="col-md-3 col-sm-6">
          <div className="metric-card d-flex align-items-center gap-3">
            <div className="metric-icon bg-warning-subtle text-warning"><i className="bi bi-envelope-paper-fill"></i></div>
            <div><h3 className="fw-bold mb-0">{receivedInquiries.length}</h3><span className="text-muted small">Received Inquiries</span></div>
          </div>
        </div>
      </div>

      <section className="mb-5">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 className="fw-bold mb-0">As Buyer</h3>
          <Link to="/my-inquiries" className="btn btn-sm btn-outline-green">My Inquiries ({sentInquiries.length})</Link>
        </div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-semibold mb-0"><i className="bi bi-heart me-2 text-danger"></i>Saved Properties</h5>
          <Link to="/favorites" className="btn btn-sm btn-outline-green">View All</Link>
        </div>
        {favorites.length === 0 ? (
          <div className="card p-4 text-center text-muted border-0 shadow-sm mb-4">
            No saved properties yet. Browse properties and select the heart icon to save one.
          </div>
        ) : (
          <div className="row g-4 mb-4">
            {favorites.slice(0, 3).map((favorite) => (
              <div className="col-md-4" key={favorite._id}>
                <PropertyCard
                  property={favorite.property}
                  isFavorite
                  onToggleFavorite={() => handleRemoveFavorite(favorite.property._id)}
                />
              </div>
            ))}
          </div>
        )}

        <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
          <div className="card-header bg-white py-3"><h5 className="fw-bold mb-0">My Sent Inquiries</h5></div>
          {sentInquiries.length === 0 ? (
            <div className="p-4 text-center text-muted">You have not sent any inquiries yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light"><tr><th>Property</th><th>Property Contact</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {sentInquiries.slice(0, 5).map((inquiry) => (
                    <tr key={inquiry._id}>
                      <td>
                        {inquiry.property?._id ? (
                          <Link to={`/properties/${inquiry.property._id}`} className="fw-semibold text-dark text-decoration-none">
                            {inquiry.property.title}
                          </Link>
                        ) : (
                          <span className="fw-semibold text-dark">
                            {inquiry.propertySnapshot?.title || 'Property removed'}
                          </span>
                        )}
                      </td>
                      <td>{inquiry.owner?.name || 'Unavailable'}</td>
                      <td><span className="badge bg-light text-dark border">{inquiry.status}</span></td>
                      <td className="text-muted small">{new Date(inquiry.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 className="fw-bold mb-0">As Seller</h3>
          <Link to="/my-properties" className="btn btn-sm btn-outline-green">Manage My Properties ({properties.length})</Link>
        </div>
        <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white mb-4">
          <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold mb-0">My Properties <span className="text-muted small fw-normal">({availableCount} available)</span></h5>
            <Link to="/add-property" className="btn btn-sm btn-primary-green">Add Property</Link>
          </div>
          {properties.length === 0 ? (
            <div className="p-4 text-center text-muted">You have not listed any properties yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light"><tr><th>Property</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead>
                <tbody>
                  {properties.slice(0, 5).map((property) => (
                    <tr key={property._id}>
                      <td>
                        <Link to={`/properties/${property._id}`} className="fw-semibold text-dark text-decoration-none">{property.title}</Link>
                        <div className="text-muted small">{property.location}, {property.city}</div>
                      </td>
                      <td className="text-success fw-semibold">₹{Number(property.price).toLocaleString()}</td>
                      <td>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={property.isAvailable}
                            onChange={() => handleToggleAvailability(property)}
                            id={`availability-${property._id}`}
                          />
                          <label className="form-check-label small" htmlFor={`availability-${property._id}`}>
                            {property.isAvailable ? 'Available' : 'Unavailable'}
                          </label>
                        </div>
                      </td>
                      <td><Link to={`/edit-property/${property._id}`} className="btn btn-sm btn-outline-primary" title="Edit property"><i className="bi bi-pencil"></i></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
          <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold mb-0">Received Inquiries</h5>
            <Link to="/received-inquiries" className="btn btn-sm btn-outline-green">View All</Link>
          </div>
          {receivedInquiries.length === 0 ? (
            <div className="p-4 text-center text-muted">No inquiries received for your properties yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light"><tr><th>Property</th><th>From</th><th>Message</th><th>Status</th></tr></thead>
                <tbody>
                  {receivedInquiries.slice(0, 5).map((inquiry) => (
                    <tr key={inquiry._id}>
                      <td>{inquiry.property?.title || inquiry.propertySnapshot?.title || 'Property removed'}</td>
                      <td>{inquiry.buyer?.name || 'User'}</td>
                      <td className="text-truncate" style={{ maxWidth: '260px' }}>{inquiry.message}</td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          aria-label={`Update inquiry status for ${inquiry.property?.title || inquiry.propertySnapshot?.title || 'property'}`}
                          value={inquiry.status}
                          onChange={(event) => handleInquiryStatusChange(inquiry._id, event.target.value)}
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
          )}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
