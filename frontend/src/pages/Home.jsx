import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import PropertyCard from '../components/PropertyCard';
import PropertyTypeOptions from '../components/PropertyTypeOptions';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const [featuredProperties, setFeaturedProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [propertyError, setPropertyError] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [favoriteError, setFavoriteError] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [searchType, setSearchType] = useState('All');
  const [searchPurpose, setSearchPurpose] = useState('All');

  const { user, isDemo } = useAuth();
  const navigate = useNavigate();

  const fetchProperties = useCallback(async (signal) => {
    try {
      setLoading(true);
      setPropertyError('');
      const res = await api.get('/properties', { signal });
      setFeaturedProperties(res.data.properties.slice(0, 6));
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Failed to load featured properties:', err);
        setFeaturedProperties([]);
        setPropertyError(err.response?.data?.message || 'Failed to load featured properties. Please try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  const fetchFavorites = useCallback(async (signal) => {
    try {
      const res = await api.get('/favorites', { signal });
      setFavorites(res.data.map((fav) => fav.property._id));
      setFavoriteError('');
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Failed to load favorites:', err);
        setFavorites([]);
        setFavoriteError(err.response?.data?.message || 'Failed to load your saved properties.');
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchProperties(controller.signal);
    return () => controller.abort();
  }, [fetchProperties]);

  useEffect(() => {
    const controller = new AbortController();
    if (user) {
      setFavorites([]);
      setFavoriteError('');
      fetchFavorites(controller.signal);
    } else {
      setFavorites([]);
      setFavoriteError('');
    }
    return () => controller.abort();
  }, [user, fetchFavorites]);

  const handleToggleFavorite = async (propertyId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      setFavoriteError('');
      if (favorites.includes(propertyId)) {
        await api.delete(`/favorites/${propertyId}`);
        setFavorites((current) => current.filter((id) => id !== propertyId));
      } else {
        await api.post(`/favorites/${propertyId}`);
        setFavorites((current) => current.includes(propertyId) ? current : [...current, propertyId]);
      }
    } catch (err) {
      console.error('Favorite toggle failed:', err);
      setFavoriteError(err.response?.data?.message || 'Failed to update this favorite.');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchLocation.trim()) params.append('location', searchLocation.trim());
    if (searchType !== 'All') params.append('propertyType', searchType);
    if (searchPurpose !== 'All') params.append('purpose', searchPurpose);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="py-5 text-white" style={{
        background: 'linear-gradient(rgba(15, 81, 50, 0.88), rgba(25, 135, 84, 0.82)), url("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container py-4 text-center">
          <span className="badge bg-light text-success fw-bold px-3 py-2 mb-3 rounded-pill text-uppercase">
            <i className="bi bi-buildings me-1"></i> {isDemo ? 'Explore sample listings' : 'Trusted Real Estate Platform'}
          </span>
          <h1 className="display-4 fw-bold mb-3">
            Find Your Dream Property With Confidence
          </h1>
          <p className="lead mx-auto mb-4 text-light" style={{ maxWidth: '700px' }}>
            Find rooms, flats, apartments, houses, and villas for rent or sale.{!isDemo && ' Connect directly with owners.'}
          </p>

          {/* Search Box */}
          <div className="card shadow-lg mx-auto p-3 p-md-4 border-0 text-dark" style={{ maxWidth: '900px', borderRadius: '16px' }}>
            <form onSubmit={handleSearchSubmit}>
              <div className="row g-2 align-items-center">
                <div className="col-md-4">
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0">
                      <i className="bi bi-geo-alt text-success"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control border-start-0 ps-0"
                      placeholder="City or location..."
                      value={searchLocation}
                      onChange={(e) => setSearchLocation(e.target.value)}
                    />
                  </div>
                </div>

                <div className="col-md-3">
                  <select
                    className="form-select"
                    aria-label="Property type"
                    value={searchType}
                    onChange={(e) => setSearchType(e.target.value)}
                  >
                    <option value="All">All Property Types</option>
                    <PropertyTypeOptions />
                  </select>
                </div>

                <div className="col-md-3">
                  <select
                    className="form-select"
                    aria-label="Sale or rent"
                    value={searchPurpose}
                    onChange={(e) => setSearchPurpose(e.target.value)}
                  >
                    <option value="All">Sale or Rent</option>
                    <option value="Sale">For Sale</option>
                    <option value="Rent">For Rent</option>
                  </select>
                </div>

                <div className="col-md-2">
                  <button type="submit" className="btn btn-primary-green w-100 py-2">
                    <i className="bi bi-search me-1"></i> Search
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Featured Properties Section */}
      <section className="py-5">
        <div className="container">
          {favoriteError && <div className="alert alert-danger py-2 small" role="alert">{favoriteError}</div>}
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
            <div>
              <span className="text-success fw-bold text-uppercase small">Recent Listings</span>
              <h2 className="fw-bold mb-0">Featured Properties</h2>
            </div>
            <Link to="/properties" className="btn btn-outline-green btn-sm fw-semibold">
              View All Properties <i className="bi bi-arrow-right ms-1"></i>
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-success" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : propertyError ? (
            <div className="alert alert-danger" role="alert">
              {propertyError}{' '}
              <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={() => fetchProperties()}>
                Retry
              </button>
            </div>
          ) : featuredProperties.length === 0 ? (
            <div className="text-center py-5 bg-white rounded-3 p-4 border">
              <i className="bi bi-house-slash fs-1 text-muted"></i>
              <p className="mt-2 text-muted">No properties found. Check back later!</p>
            </div>
          ) : (
            <div className="row g-4">
              {featuredProperties.map((property) => (
                <div className="col-md-6 col-lg-4" key={property._id}>
                  <PropertyCard
                    property={property}
                    isFavorite={favorites.includes(property._id)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {!isDemo && <AccountFeatures />}
    </div>
  );
};

const AccountFeatures = () => (
  <>
    {/* Highlights / Features Section */}
    <section className="py-5 bg-white border-top border-bottom">
      <div className="container">
        <div className="text-center mb-5">
          <span className="text-success fw-bold text-uppercase small">Why Choose Us</span>
          <h2 className="fw-bold">Modern Real Estate Solutions</h2>
        </div>

        <div className="row g-4 text-center">
          <div className="col-md-4">
            <div className="p-4 rounded-3 h-100 border bg-light">
              <div className="metric-icon bg-success-subtle text-success mx-auto mb-3">
                <i className="bi bi-patch-check-fill fs-2"></i>
              </div>
              <h5 className="fw-bold">Instant Property Listings</h5>
              <p className="text-muted small">
                Any user can list a property immediately and manage its availability from their dashboard.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="p-4 rounded-3 h-100 border bg-light">
              <div className="metric-icon bg-success-subtle text-success mx-auto mb-3">
                <i className="bi bi-chat-quote-fill fs-2"></i>
              </div>
              <h5 className="fw-bold">Direct Owner Contact</h5>
              <p className="text-muted small">
                Connect directly with property owners with one-click inquiries. No middleman or hidden commissions.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="p-4 rounded-3 h-100 border bg-light">
              <div className="metric-icon bg-success-subtle text-success mx-auto mb-3">
                <i className="bi bi-shield-lock-fill fs-2"></i>
              </div>
              <h5 className="fw-bold">One Dashboard</h5>
              <p className="text-muted small">
                Use one account to find properties, send inquiries, save favorites, and manage your listings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* CTA Section */}
    <section className="py-5 bg-success text-white text-center">
      <div className="container">
        <h2 className="fw-bold mb-3">Want to list your property?</h2>
        <p className="lead mb-4 text-light mx-auto" style={{ maxWidth: '600px' }}>
          List your room, flat, apartment, house, or villa today. Reach genuine buyers and tenants instantly.
        </p>
        <div className="d-flex flex-wrap justify-content-center gap-3">
          <Link to="/register" className="btn btn-light text-success fw-bold px-4 py-2">
            <i className="bi bi-plus-circle me-1"></i> List Your Property
          </Link>
          <Link to="/properties" className="btn btn-outline-light px-4 py-2">
            <i className="bi bi-search me-1"></i> Browse Homes
          </Link>
        </div>
      </div>
    </section>
  </>
);

export default Home;
