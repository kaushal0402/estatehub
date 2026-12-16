import React, { useCallback, useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ImagePicker from '../components/ImagePicker';
import PropertyTypeOptions from '../components/PropertyTypeOptions';

const EditProperty = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    propertyType: 'Apartment',
    location: '',
    city: '',
    price: '',
    bedrooms: '',
    bathrooms: '',
    area: '',
    description: '',
    images: [],
    purpose: 'Sale',
    isAvailable: true
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [imagesProcessing, setImagesProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const imagePickerRef = useRef(null);
  const submitLockRef = useRef(false);

  const fetchProperty = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/properties/${id}`, { signal });
      const prop = res.data;

      // Ownership authorization check
      const propertyOwnerId = prop.owner?._id || prop.owner;
      if (!user || String(propertyOwnerId) !== String(user._id)) {
        setError('You are not authorized to edit this property.');
        return;
      }

      setFormData({
        title: prop.title || '',
        propertyType: prop.propertyType || 'Apartment',
        location: prop.location || '',
        city: prop.city || '',
        price: prop.price || '',
        bedrooms: prop.bedrooms ?? '',
        bathrooms: prop.bathrooms ?? '',
        area: prop.area || '',
        description: prop.description || '',
        images: Array.isArray(prop.images) && prop.images.length
          ? prop.images
          : prop.image ? [prop.image] : [],
        purpose: prop.purpose || 'Sale',
        isAvailable: prop.isAvailable !== undefined ? prop.isAvailable : true
      });
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching property for edit:', err);
        setError(err.response?.data?.message || 'Failed to fetch property details.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProperty(controller.signal);
    return () => controller.abort();
  }, [fetchProperty]);

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    if (imagesProcessing) {
      setError('Please wait for selected images to finish processing.');
      return;
    }
    submitLockRef.current = true;
    imagePickerRef.current?.stopCamera();
    try {
      setSubmitting(true);
      setError('');
      await api.put(`/properties/${id}`, formData);
      setSuccess(true);
      setTimeout(() => {
        navigate('/my-properties');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update property.');
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading property...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/dashboard" className="text-decoration-none text-success">Dashboard</Link></li>
          <li className="breadcrumb-item"><Link to="/my-properties" className="text-decoration-none text-success">My Properties</Link></li>
          <li className="breadcrumb-item active">Edit Property</li>
        </ol>
      </nav>

      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="card border-0 shadow-sm rounded-4 p-4 p-md-5 bg-white">
            <div className="mb-4 pb-2 border-bottom">
              <h3 className="fw-bold mb-1">Edit Property Details</h3>
              <p className="text-muted small mb-0">Update listing information, pricing, specifications, and availability.</p>
            </div>

            {error && (
              <div className="alert alert-danger py-2 small d-flex align-items-center gap-2" role="alert">
                <i className="bi bi-exclamation-triangle-fill"></i>
                <div>{error}</div>
              </div>
            )}

            {success && (
              <div className="alert alert-success py-2 small d-flex align-items-center gap-2" role="alert">
                <i className="bi bi-check-circle-fill"></i>
                <div>Property updated successfully! Redirecting...</div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-4">
                <div className="col-12">
                  <label className="form-label small fw-semibold">Property Title *</label>
                  <input
                    type="text"
                    name="title"
                    className="form-control"
                    value={formData.title}
                    onChange={handleChange}
                    maxLength="200"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Property Type *</label>
                  <select
                    name="propertyType"
                    className="form-select"
                    value={formData.propertyType}
                    onChange={handleChange}
                    required
                  >
                    <PropertyTypeOptions />
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Listing Purpose *</label>
                  <select
                    name="purpose"
                    className="form-select"
                    value={formData.purpose}
                    onChange={handleChange}
                    required
                  >
                    <option value="Sale">For Sale</option>
                    <option value="Rent">For Rent</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Location / Address *</label>
                  <input
                    type="text"
                    name="location"
                    className="form-control"
                    value={formData.location}
                    onChange={handleChange}
                    maxLength="200"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">City *</label>
                  <input
                    type="text"
                    name="city"
                    className="form-control"
                    value={formData.city}
                    onChange={handleChange}
                    maxLength="200"
                    required
                  />
                </div>

                <div className="col-md-3 col-sm-6">
                  <label className="form-label small fw-semibold">Price (₹) *</label>
                  <input
                    type="number"
                    name="price"
                    className="form-control"
                    value={formData.price}
                    onChange={handleChange}
                    min="1"
                    max="1000000000000"
                    required
                  />
                </div>

                <div className="col-md-3 col-sm-6">
                  <label className="form-label small fw-semibold">Bedrooms *</label>
                  <input
                    type="number"
                    name="bedrooms"
                    className="form-control"
                    value={formData.bedrooms}
                    onChange={handleChange}
                    min="0"
                    max="100"
                    step="1"
                    required
                  />
                </div>

                <div className="col-md-3 col-sm-6">
                  <label className="form-label small fw-semibold">Bathrooms *</label>
                  <input
                    type="number"
                    name="bathrooms"
                    className="form-control"
                    value={formData.bathrooms}
                    onChange={handleChange}
                    min="0"
                    max="100"
                    step="1"
                    required
                  />
                </div>

                <div className="col-md-3 col-sm-6">
                  <label className="form-label small fw-semibold">Area (Sq. Ft.) *</label>
                  <input
                    type="number"
                    name="area"
                    className="form-control"
                    value={formData.area}
                    onChange={handleChange}
                    min="1"
                    max="1000000000000"
                    required
                  />
                </div>
              </div>

              <ImagePicker
                ref={imagePickerRef}
                images={formData.images}
                onChange={(images) => setFormData((current) => ({ ...current, images }))}
                onProcessingChange={setImagesProcessing}
                disabled={submitting}
              />

              {/* Description */}
              <div className="mb-4">
                <label className="form-label small fw-semibold">Full Property Description *</label>
                <textarea
                  name="description"
                  className="form-control"
                  rows="4"
                  value={formData.description}
                  onChange={handleChange}
                  maxLength="5000"
                  required
                ></textarea>
              </div>

              {/* Availability Toggle */}
              <div className="mb-4 p-3 bg-light rounded-3">
                <div className="form-check form-switch mb-0">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    name="isAvailable"
                    checked={formData.isAvailable}
                    onChange={handleChange}
                    id="editAvailability"
                  />
                  <label className="form-check-label fw-semibold" htmlFor="editAvailability">
                    Property is Available for Rent/Sale
                  </label>
                </div>
                <small className="text-muted d-block mt-1">
                  Turn this off if the property has been sold or rented out to temporarily hide it from buyers.
                </small>
              </div>

              <div className="d-flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="btn btn-primary-green px-4 py-2 fw-semibold"
                  disabled={submitting || imagesProcessing}
                >
                  {submitting ? 'Saving Changes...' : 'Save Changes'}
                </button>
                <Link to="/my-properties" className="btn btn-outline-secondary px-4 py-2">
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProperty;
