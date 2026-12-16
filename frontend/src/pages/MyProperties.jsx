import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const MyProperties = () => {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchMyProperties = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/properties/mine', { signal });
      setProperties(res.data.properties);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching owner properties:', err);
        setProperties([]);
        setError(err.response?.data?.message || 'Failed to load your properties. Please try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchMyProperties(controller.signal);
    return () => controller.abort();
  }, [fetchMyProperties, user]);

  const handleToggleAvailability = async (property) => {
    try {
      setUpdatingId(property._id);
      const updated = await api.put(`/properties/${property._id}`, {
        isAvailable: !property.isAvailable
      });
      setProperties((current) => current.map((item) => (
        item._id === property._id ? { ...item, isAvailable: updated.data.isAvailable } : item
      )));
      setError('');
    } catch (err) {
      console.error('Error toggling availability:', err);
      setError(err.response?.data?.message || 'Failed to update property availability.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteProperty = async (id) => {
    if (!window.confirm('Are you sure you want to delete this property? This action is permanent.')) {
      return;
    }

    try {
      setDeletingId(id);
      await api.delete(`/properties/${id}`);
      setProperties((current) => current.filter((property) => property._id !== id));
      setError('');
    } catch (err) {
      console.error('Error deleting property:', err);
      setError(err.response?.data?.message || 'Failed to delete property.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold mb-1">My Properties</h2>
          <p className="text-muted mb-0">View and manage all properties you have listed.</p>
        </div>
        <Link to="/add-property" className="btn btn-primary-green">
          <i className="bi bi-plus-circle me-1"></i> Add New Property
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading your properties...</span>
          </div>
        </div>
      ) : error && properties.length === 0 ? (
        <div className="alert alert-danger" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={() => fetchMyProperties()}>
            Retry
          </button>
        </div>
      ) : properties.length === 0 ? (
        <div className="card p-5 text-center border-0 shadow-sm bg-white rounded-4">
          <i className="bi bi-house-dash fs-1 text-muted mb-2"></i>
          <h4>No Properties Found</h4>
          <p className="text-muted small">
            You haven't listed any properties yet.
          </p>
          <div className="mt-2">
            <Link to="/add-property" className="btn btn-primary-green btn-sm">
              Add New Property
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
                  <th style={{ minWidth: '240px' }}>Property</th>
                  <th>Type & Purpose</th>
                  <th>Price</th>
                  <th>Specs</th>
                  <th>Availability</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {properties.map((property) => (
                  <tr key={property._id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img
                          src={property.images?.[0] || property.image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=200&q=80'}
                          alt=""
                          className="rounded-3 object-fit-cover"
                          style={{ width: '60px', height: '60px' }}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=200&q=80';
                          }}
                        />
                        <div>
                          <Link to={`/properties/${property._id}`} className="fw-bold text-dark text-decoration-none">
                            {property.title}
                          </Link>
                          <div className="text-muted small">
                            <i className="bi bi-geo-alt me-1"></i>
                            {property.location}, {property.city}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        {property.propertyType}
                      </span>
                      <div className="small text-muted mt-1">{property.purpose}</div>
                    </td>
                    <td className="fw-bold text-success">
                      ₹{Number(property.price).toLocaleString()}
                      {property.purpose === 'Rent' && <small className="text-muted">/mo</small>}
                    </td>
                    <td className="small text-secondary">
                      <div>{property.bedrooms} Beds, {property.bathrooms} Baths</div>
                      <div>{property.area} sq.ft</div>
                    </td>
                    <td>
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          role="switch"
                          checked={property.isAvailable}
                          disabled={updatingId === property._id}
                          onChange={() => handleToggleAvailability(property)}
                          id={`avail-list-${property._id}`}
                        />
                        <label className="form-check-label small" htmlFor={`avail-list-${property._id}`}>
                          {property.isAvailable ? 'Available' : 'Unavailable'}
                        </label>
                      </div>
                    </td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <Link to={`/properties/${property._id}`} className="btn btn-outline-secondary" title="View Property Details">
                          <i className="bi bi-eye"></i>
                        </Link>
                        <Link to={`/edit-property/${property._id}`} className="btn btn-outline-primary" title="Edit Property">
                          <i className="bi bi-pencil"></i>
                        </Link>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          onClick={() => handleDeleteProperty(property._id)}
                          disabled={deletingId === property._id}
                          title="Delete Property"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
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

export default MyProperties;
