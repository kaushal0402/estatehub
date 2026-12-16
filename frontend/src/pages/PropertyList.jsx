import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import PropertyCard from '../components/PropertyCard';
import PropertyTypeOptions from '../components/PropertyTypeOptions';
import { useAuth } from '../context/AuthContext';

const PropertyList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filters State
  const [filters, setFilters] = useState({
    search: searchParams.get('location') || searchParams.get('search') || '',
    propertyType: searchParams.get('propertyType') || 'All',
    purpose: searchParams.get('purpose') || 'All',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'newest',
    availableOnly: searchParams.get('availableOnly') !== 'false'
  });

  const { user } = useAuth();

  const fetchProperties = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const queryParams = new URLSearchParams();
      queryParams.append('page', searchParams.get('page') || '1');
      queryParams.append('limit', '9');
      queryParams.append('sort', searchParams.get('sort') || 'newest');

      const searchVal = searchParams.get('search') || searchParams.get('location');
      if (searchVal) queryParams.append('search', searchVal);

      const typeVal = searchParams.get('propertyType');
      if (typeVal && typeVal !== 'All') queryParams.append('propertyType', typeVal);

      const purposeVal = searchParams.get('purpose');
      if (purposeVal && purposeVal !== 'All') queryParams.append('purpose', purposeVal);

      const minP = searchParams.get('minPrice');
      if (minP) queryParams.append('minPrice', minP);

      const maxP = searchParams.get('maxPrice');
      if (maxP) queryParams.append('maxPrice', maxP);
      if (searchParams.get('availableOnly') === 'false') {
        queryParams.append('availableOnly', 'false');
      }

      const res = await api.get(`/properties?${queryParams.toString()}`, { signal });
      setProperties(res.data.properties);
      setTotalCount(res.data.totalCount);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching properties:', err);
        setProperties([]);
        setTotalCount(0);
        setTotalPages(0);
        setError(err.response?.data?.message || 'Failed to load properties. Please try again.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [searchParams]);

  const fetchFavorites = useCallback(async (signal) => {
    try {
      const res = await api.get('/favorites', { signal });
      setFavorites(res.data.map((fav) => fav.property._id));
      setFavoriteError('');
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching favorites:', err);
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
    setFilters({
      search: searchParams.get('location') || searchParams.get('search') || '',
      propertyType: searchParams.get('propertyType') || 'All',
      purpose: searchParams.get('purpose') || 'All',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      sort: searchParams.get('sort') || 'newest',
      availableOnly: searchParams.get('availableOnly') !== 'false'
    });
  }, [searchParams]);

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

  const handleFilterChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFilters((current) => ({ ...current, [e.target.name]: value }));
  };

  const applyFilters = (e, filterValues = filters) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams();
    if (filterValues.search) params.append('search', filterValues.search);
    if (filterValues.propertyType !== 'All') params.append('propertyType', filterValues.propertyType);
    if (filterValues.purpose !== 'All') params.append('purpose', filterValues.purpose);
    if (filterValues.minPrice) params.append('minPrice', filterValues.minPrice);
    if (filterValues.maxPrice) params.append('maxPrice', filterValues.maxPrice);
    if (filterValues.sort !== 'newest') params.append('sort', filterValues.sort);
    if (!filterValues.availableOnly) params.append('availableOnly', 'false');
    params.set('page', '1');
    setSearchParams(params);
  };

  const changePage = (page) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(page));
    setSearchParams(params);
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      propertyType: 'All',
      purpose: 'All',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
      availableOnly: true
    });
    setSearchParams({});
  };

  const handleToggleFavorite = async (propertyId) => {
    if (!user) {
      alert('Please log in to save favorite properties.');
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
      console.error('Error updating favorite:', err);
      setFavoriteError(err.response?.data?.message || 'Failed to update this favorite.');
    }
  };

  return (
    <div className="container py-4">
      {/* Page Title */}
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Browse Properties</h2>
        <p className="text-muted">Find rooms, flats, apartments, houses, and villas for rent or sale.</p>
      </div>

      {favoriteError && <div className="alert alert-danger py-2 small" role="alert">{favoriteError}</div>}

      {/* Filter Card */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
        <form onSubmit={applyFilters}>
          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label small fw-semibold text-muted">Location / Keyword</label>
              <div className="input-group">
                <span className="input-group-text bg-light text-muted">
                  <i className="bi bi-geo-alt"></i>
                </span>
                <input
                  type="text"
                  name="search"
                  className="form-control"
                  placeholder="e.g. Mumbai, Indiranagar"
                  value={filters.search}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="col-md-2 col-sm-6">
              <label className="form-label small fw-semibold text-muted">Property Type</label>
              <select
                name="propertyType"
                className="form-select"
                value={filters.propertyType}
                onChange={handleFilterChange}
              >
                <option value="All">All Types</option>
                <PropertyTypeOptions />
              </select>
            </div>

            <div className="col-md-2 col-sm-6">
              <label className="form-label small fw-semibold text-muted">Purpose</label>
              <select
                name="purpose"
                className="form-select"
                value={filters.purpose}
                onChange={handleFilterChange}
              >
                <option value="All">All Purposes</option>
                <option value="Sale">For Sale</option>
                <option value="Rent">For Rent</option>
              </select>
            </div>

            <div className="col-md-3 col-sm-6">
              <label className="form-label small fw-semibold text-muted">Price Range (₹)</label>
              <div className="input-group">
                <input
                  type="number"
                  name="minPrice"
                  className="form-control"
                  placeholder="Min"
                  value={filters.minPrice}
                  onChange={handleFilterChange}
                />
                <span className="input-group-text bg-light text-muted">-</span>
                <input
                  type="number"
                  name="maxPrice"
                  className="form-control"
                  placeholder="Max"
                  value={filters.maxPrice}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="col-md-2 col-sm-6 d-flex align-items-end gap-2">
              <button type="submit" className="btn btn-primary-green flex-grow-1">
                <i className="bi bi-funnel me-1"></i> Filter
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={resetFilters}
                title="Reset Filters"
              >
                <i className="bi bi-arrow-counterclockwise"></i>
              </button>
            </div>
            <div className="col-12">
              <div className="form-check">
                <input
                  type="checkbox"
                  name="availableOnly"
                  id="availableOnly"
                  className="form-check-input"
                  checked={filters.availableOnly}
                  onChange={handleFilterChange}
                />
                <label className="form-check-label small fw-semibold text-muted" htmlFor="availableOnly">
                  Show only available
                </label>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Property Results */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h5 className="fw-semibold mb-0">
          Showing <span className="text-success">{totalCount}</span> {totalCount === 1 ? 'Property' : 'Properties'}
        </h5>
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="propertySort" className="small text-muted fw-semibold">Sort by</label>
          <select
            id="propertySort"
            className="form-select form-select-sm"
            value={filters.sort}
            onChange={(e) => {
              const nextFilters = { ...filters, sort: e.target.value };
              setFilters(nextFilters);
              applyFilters(null, nextFilters);
            }}
          >
            <option value="newest">Newest</option>
            <option value="price-low-high">Price: Low to High</option>
            <option value="price-high-low">Price: High to Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading properties...</span>
          </div>
        </div>
      ) : error ? (
        <div className="alert alert-danger py-2 small" role="alert">{error}</div>
      ) : properties.length === 0 ? (
        <div className="card p-5 text-center border-0 shadow-sm bg-white">
          <i className="bi bi-search fs-1 text-muted mb-2"></i>
          <h4>No properties match your search criteria</h4>
          <p className="text-muted small">Try adjusting your filters or search keywords.</p>
          <div className="mt-2">
            <button className="btn btn-outline-green" onClick={resetFilters}>
              Clear All Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {properties.map((property) => (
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

      {!loading && totalPages > 1 && (
        <nav className="mt-4" aria-label="Property pages">
          <ul className="pagination justify-content-center">
            <li className={`page-item ${Number(searchParams.get('page') || 1) <= 1 ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                disabled={Number(searchParams.get('page') || 1) <= 1}
                onClick={() => changePage(Number(searchParams.get('page') || 1) - 1)}
              >
                Previous
              </button>
            </li>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
              <li
                key={page}
                className={`page-item ${Number(searchParams.get('page') || 1) === page ? 'active' : ''}`}
              >
                <button type="button" className="page-link" onClick={() => changePage(page)}>
                  {page}
                </button>
              </li>
            ))}
            <li className={`page-item ${Number(searchParams.get('page') || 1) >= totalPages ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                disabled={Number(searchParams.get('page') || 1) >= totalPages}
                onClick={() => changePage(Number(searchParams.get('page') || 1) + 1)}
              >
                Next
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
};

export default PropertyList;
