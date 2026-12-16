import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import PropertyCard from '../components/PropertyCard';

const MyFavorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFavorites = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/favorites', { signal });
      setFavorites(res.data);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching favorites:', err);
        setFavorites([]);
        setError(err.response?.data?.message || 'Failed to load favorites. Please try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchFavorites(controller.signal);
    return () => controller.abort();
  }, [fetchFavorites]);

  const handleRemoveFavorite = async (propertyId) => {
    try {
      await api.delete(`/favorites/${propertyId}`);
      setFavorites((current) => current.filter((fav) => fav.property._id !== propertyId));
      setError('');
    } catch (err) {
      console.error('Error removing favorite:', err);
      setError(err.response?.data?.message || 'Failed to remove this favorite. Please try again.');
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fw-bold mb-1">My Favorite Properties</h2>
          <p className="text-muted mb-0">Browse and manage the properties you have bookmarked.</p>
        </div>
        <Link to="/properties" className="btn btn-primary-green btn-sm">
          <i className="bi bi-search me-1"></i> Explore More
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading favorites...</span>
          </div>
        </div>
      ) : error && favorites.length === 0 ? (
        <div className="alert alert-danger" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={() => fetchFavorites()}>
            Retry
          </button>
        </div>
      ) : favorites.length === 0 ? (
        <div className="card p-5 text-center border-0 shadow-sm bg-white rounded-4">
          <i className="bi bi-heartbreak fs-1 text-muted mb-3"></i>
          <h4>No Favorite Properties Yet</h4>
          <p className="text-muted small">You haven't added any properties to your wishlist.</p>
          <div className="mt-3">
            <Link to="/properties" className="btn btn-primary-green">
              Browse Available Properties
            </Link>
          </div>
        </div>
      ) : (
        <>
          {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
          <div className="row g-4">
            {favorites.map((fav) => (
              <div className="col-md-6 col-lg-4" key={fav._id}>
                <PropertyCard
                  property={fav.property}
                  isFavorite={true}
                  onToggleFavorite={() => handleRemoveFavorite(fav.property._id)}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default MyFavorites;
