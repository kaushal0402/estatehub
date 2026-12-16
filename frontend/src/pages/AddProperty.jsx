import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import ImagePicker from '../components/ImagePicker';
import PropertyTypeOptions from '../components/PropertyTypeOptions';

const AddProperty = () => {
  const [formData, setFormData] = useState({
    title: '',
    propertyType: 'Apartment',
    location: '',
    city: '',
    price: '',
    bedrooms: '2',
    bathrooms: '2',
    area: '',
    description: '',
    images: [],
    purpose: 'Sale'
  });

  const [loading, setLoading] = useState(false);
  const [imagesProcessing, setImagesProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [locationLoading, setLocationLoading] = useState(false);

  const navigate = useNavigate();
  const imagePickerRef = useRef(null);
  const submitLockRef = useRef(false);

  const useCurrentLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location access is not available in this browser.');
      return;
    }

    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const query = new URLSearchParams({
            format: 'jsonv2',
            lat: String(coords.latitude),
            lon: String(coords.longitude)
          });
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`);
          if (!response.ok) {
            throw new Error(`Geocoding request failed (${response.status})`);
          }

          const result = await response.json();
          const address = result.address || {};
          const city = address.city || address.town || address.village || address.municipality || address.county || '';
          const street = [address.house_number, address.road].filter(Boolean).join(' ');
          const location = [
            street,
            address.suburb || address.neighbourhood
          ].filter(Boolean).join(', ') || result.display_name || '';

          if (!location && !city) {
            throw new Error('No address was returned for this location.');
          }

          setFormData((current) => ({
            ...current,
            location: location || current.location,
            city: city || current.city
          }));
        } catch (geocodingError) {
          console.error('Unable to resolve current location:', geocodingError);
          setLocationError('Could not look up an address for your location. You can enter the address and city manually.');
        } finally {
          setLocationLoading(false);
        }
      },
      (geolocationError) => {
        console.error('Unable to get current location:', geolocationError);
        setLocationError(
          geolocationError.code === geolocationError.PERMISSION_DENIED
            ? 'Location permission was denied. Allow location access or enter the address and city manually.'
            : 'Could not get your current location. Check your device location settings and try again.'
        );
        setLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    if (imagesProcessing) {
      setError('Please wait for selected images to finish processing.');
      return;
    }
    const { title, propertyType, location, city, price, bedrooms, bathrooms, area, description, purpose } = formData;

    if (!title || !propertyType || !location || !city || !price || !bedrooms || !bathrooms || !area || !description || !purpose) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    submitLockRef.current = true;
    imagePickerRef.current?.stopCamera();
    try {
      setLoading(true);
      setError('');
      await api.post('/properties', formData);
      setSuccess(true);
      setTimeout(() => {
        navigate('/my-properties');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create property listing. Please try again.');
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  return (
    <div className="container py-4">
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/dashboard" className="text-decoration-none text-success">Dashboard</Link></li>
          <li className="breadcrumb-item active">Add New Property</li>
        </ol>
      </nav>

      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="card border-0 shadow-sm rounded-4 p-4 p-md-5 bg-white">
            <div className="mb-4 pb-2 border-bottom">
              <h3 className="fw-bold mb-1">List a New Property</h3>
              <p className="text-muted small mb-0">
                Submit your property details and your listing will be published immediately.
              </p>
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
                <div>Property listed successfully! Redirecting to your properties...</div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Basic Info */}
              <div className="row g-3 mb-4">
                <div className="col-12">
                  <label className="form-label small fw-semibold">Property Title *</label>
                  <input
                    type="text"
                    name="title"
                    className="form-control"
                    placeholder="e.g. Spacious 3 BHK Sea View Apartment"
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
                  <div className="input-group">
                    <input
                      type="text"
                      name="location"
                      className="form-control"
                      placeholder="e.g. Palm Avenue, Sector 5"
                      value={formData.location}
                      onChange={handleChange}
                      maxLength="200"
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-outline-success"
                      onClick={useCurrentLocation}
                      disabled={locationLoading}
                    >
                      {locationLoading ? (
                        <><span className="spinner-border spinner-border-sm me-1" role="status"></span>Locating...</>
                      ) : (
                        <><i className="bi bi-geo-alt me-1"></i>Use current location</>
                      )}
                    </button>
                  </div>
                  <div className="form-text">Your browser will ask permission. Coordinates are sent to OpenStreetMap to find the address.</div>
                  {locationError && <div className="text-danger small mt-1" role="alert">{locationError}</div>}
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">City *</label>
                  <input
                    type="text"
                    name="city"
                    className="form-control"
                    placeholder="e.g. Mumbai, Delhi, Bangalore"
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
                    placeholder="e.g. 5000000"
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
                    placeholder="e.g. 3"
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
                    placeholder="e.g. 2"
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
                    placeholder="e.g. 1500"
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
                disabled={loading}
              />

              {/* Description */}
              <div className="mb-4">
                <label className="form-label small fw-semibold">Full Property Description *</label>
                <textarea
                  name="description"
                  className="form-control"
                  rows="4"
                  placeholder="Detail all features, amenities, nearby transport, schools, furnishing, etc."
                  value={formData.description}
                  onChange={handleChange}
                  maxLength="5000"
                  required
                ></textarea>
              </div>

              <div className="d-flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="btn btn-primary-green px-4 py-2 fw-semibold"
                  disabled={loading || imagesProcessing}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                      Submitting Listing...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg me-1"></i> Submit Property
                    </>
                  )}
                </button>
                <Link to="/dashboard" className="btn btn-outline-secondary px-4 py-2">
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

export default AddProperty;
