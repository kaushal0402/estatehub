import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const defaultPropertyImage = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80';

const PropertyDetails = () => {
  const { id } = useParams();
  const [property, setProperty] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [propertyError, setPropertyError] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [hasActiveInquiry, setHasActiveInquiry] = useState(false);
  const [inquiryStatusLoading, setInquiryStatusLoading] = useState(false);
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');

  const { user, isDemo } = useAuth();
  const navigate = useNavigate();

  const fetchPropertyDetails = useCallback(async (signal) => {
    try {
      setLoading(true);
      setPropertyError('');
      const res = await api.get(`/properties/${id}`, { signal });
      setProperty(res.data);
      setActiveImageIndex(0);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error fetching property details:', err);
        setPropertyError(
          err.response?.status === 404
            ? ''
            : err.response?.data?.message || 'Failed to load property details. Please try again.'
        );
        setProperty(null);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id]);

  const checkFavoriteStatus = useCallback(async (signal) => {
    try {
      const res = await api.get('/favorites', { signal });
      const isFav = res.data.some((fav) => fav.property?._id === id);
      setIsFavorite(isFav);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error checking favorite status:', err);
        setFavoriteError(err.response?.data?.message || 'Could not load favorite status.');
      }
    }
  }, [id]);

  const checkActiveInquiry = useCallback(async (signal) => {
    try {
      setInquiryStatusLoading(true);
      const res = await api.get('/inquiries/my', { signal });
      const activeInquiry = res.data.some((inquiry) =>
        String(inquiry.property?._id || inquiry.property) === String(id) &&
        ['Pending', 'Contacted'].includes(inquiry.status)
      );
      setHasActiveInquiry(activeInquiry);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        console.error('Error checking inquiry status:', err);
        setHasActiveInquiry(false);
        setInquiryError(err.response?.data?.message || 'Could not check your existing inquiry status.');
      }
    } finally {
      if (!signal?.aborted) setInquiryStatusLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    fetchPropertyDetails(controller.signal);
    return () => controller.abort();
  }, [fetchPropertyDetails]);

  useEffect(() => {
    const controller = new AbortController();
    if (user) {
      setIsFavorite(false);
      setFavoriteError('');
      setInquiryError('');
      checkFavoriteStatus(controller.signal);
      checkActiveInquiry(controller.signal);
    } else {
      setIsFavorite(false);
      setFavoriteError('');
      setHasActiveInquiry(false);
      setInquiryError('');
      setInquiryStatusLoading(false);
    }
    return () => controller.abort();
  }, [id, user, checkFavoriteStatus, checkActiveInquiry]);

  const handleToggleFavorite = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (property && String(property.owner?._id || property.owner) === String(user._id)) {
      setFavoriteError('You cannot favorite your own property.');
      return;
    }
    if (property && !property.isAvailable && !isFavorite) {
      setFavoriteError('This property is no longer available');
      return;
    }
    try {
      setFavoriteError('');
      if (isFavorite) {
        await api.delete(`/favorites/${id}`);
        setIsFavorite(false);
      } else {
        await api.post(`/favorites/${id}`);
        setIsFavorite(true);
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
      setFavoriteError(err.response?.data?.message || 'Failed to update favorite.');
    }
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }

    if (!inquiryMessage.trim()) {
      setInquiryError('Please enter a message for the property owner.');
      return;
    }

    try {
      setInquirySubmitting(true);
      setInquiryError('');
      await api.post('/inquiries', {
        propertyId: id,
        message: inquiryMessage
      });
      setInquirySuccess(true);
      setHasActiveInquiry(true);
      setInquiryMessage('');
    } catch (err) {
      setInquiryError(err.response?.data?.message || 'Failed to submit inquiry. Please try again.');
    } finally {
      setInquirySubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading property details...</span>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="container py-5 text-center">
        <div className="card p-5 border-0 shadow-sm mx-auto" style={{ maxWidth: '500px' }}>
          <i className="bi bi-exclamation-circle text-warning fs-1 mb-3"></i>
          <h4>{propertyError ? 'Unable to Load Property' : 'Property Not Found'}</h4>
          <p className="text-muted">{propertyError || 'The requested property does not exist or may have been removed.'}</p>
          {propertyError && (
            <button type="button" className="btn btn-outline-green mt-2" onClick={() => fetchPropertyDetails()}>
              Retry
            </button>
          )}
          <Link to="/properties" className="btn btn-primary-green mt-2">
            Back to Properties
          </Link>
        </div>
      </div>
    );
  }

  const formatPrice = (price, purpose) => {
    const formatted = Number(price).toLocaleString();
    return purpose === 'Rent' ? `₹${formatted}/month` : `₹${formatted}`;
  };
  const isOwnProperty = user && String(property.owner?._id || property.owner) === String(user._id);
  const ownerEmail = property.owner?.email || (isOwnProperty ? user.email : '');
  const ownerPhone = property.owner?.phone || (isOwnProperty ? user.phone : '');
  const propertyImages = property.images?.length
    ? property.images
    : [property.image || defaultPropertyImage];
  const activeImage = propertyImages[activeImageIndex] || propertyImages[0];

  return (
    <div className="container py-4">
      {/* Breadcrumb navigation */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/" className="text-decoration-none text-success">Home</Link></li>
          <li className="breadcrumb-item"><Link to="/properties" className="text-decoration-none text-success">Properties</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{property.title}</li>
        </ol>
      </nav>

      <div className="row g-4">
        {/* Left Column: Image, Specs & Description */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm rounded-4 overflow-hidden mb-4 bg-white">
            <div className="position-relative" style={{ maxHeight: '460px', overflow: 'hidden' }}>
              <img
                src={activeImage || defaultPropertyImage}
                alt={property.title}
                className="w-100 h-100 object-fit-cover"
                style={{ maxHeight: '460px' }}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.target.src = defaultPropertyImage;
                }}
              />
              <span className={`badge position-absolute top-0 start-0 m-3 px-3 py-2 fs-6 ${
                property.purpose === 'Rent' ? 'bg-primary' : 'bg-success'
              }`}>
                {property.purpose === 'Rent' ? 'For Rent' : 'For Sale'}
              </span>

              {user && !isOwnProperty && (property.isAvailable || isFavorite) && (
                <button
                  className="btn btn-light position-absolute top-0 end-0 m-3 rounded-circle shadow-sm p-2"
                  onClick={handleToggleFavorite}
                  title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <i className={`bi ${isFavorite ? 'bi-heart-fill text-danger' : 'bi-heart text-secondary'} fs-5`}></i>
                </button>
              )}
            </div>
            {propertyImages.length > 1 && (
              <div className="d-flex flex-wrap gap-2 p-3" aria-label="Property photo gallery">
                {propertyImages.map((image, index) => (
                  <button
                    type="button"
                    key={`${image.slice(-24)}-${index}`}
                    className={`btn p-0 border ${activeImageIndex === index ? 'border-success border-2' : ''}`}
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`Show property photo ${index + 1}`}
                    aria-pressed={activeImageIndex === index}
                  >
                    <img
                      src={image}
                      alt={`${property.title} photo ${index + 1}`}
                      className="object-fit-cover"
                      style={{ width: '76px', height: '58px' }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.target.src = defaultPropertyImage;
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
            {favoriteError && <div className="alert alert-danger small m-3 mb-0">{favoriteError}</div>}

            <div className="card-body p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-2">
                <span className="badge bg-success-subtle text-success fs-6 px-3 py-1 fw-semibold">
                  {property.propertyType}
                </span>
                <h3 className="text-success fw-bold mb-0">
                  {formatPrice(property.price, property.purpose)}
                </h3>
              </div>

              <h2 className="fw-bold mb-2">{property.title}</h2>
              <p className="text-muted mb-4">
                <i className="bi bi-geo-alt-fill text-success me-1"></i>
                {property.location}, {property.city}
              </p>

              {/* Spec Pills */}
              <div className="row g-3 p-3 bg-light rounded-3 text-center mb-4">
                <div className="col-4 border-end">
                  <div className="text-muted small">Bedrooms</div>
                  <div className="fw-bold fs-5 text-dark">
                    <i className="bi bi-door-closed text-success me-1"></i>
                    {property.bedrooms}
                  </div>
                </div>
                <div className="col-4 border-end">
                  <div className="text-muted small">Bathrooms</div>
                  <div className="fw-bold fs-5 text-dark">
                    <i className="bi bi-droplet text-success me-1"></i>
                    {property.bathrooms}
                  </div>
                </div>
                <div className="col-4">
                  <div className="text-muted small">Total Area</div>
                  <div className="fw-bold fs-5 text-dark">
                    <i className="bi bi-arrows-fullscreen text-success me-1"></i>
                    {property.area} sq.ft
                  </div>
                </div>
              </div>

              {/* Description */}
              <h5 className="fw-bold mb-3">About This Property</h5>
              <p className="text-secondary" style={{ whiteSpace: 'pre-line', lineHeight: '1.7' }}>
                {property.description}
              </p>

              <div className="mt-4 pt-3 border-top d-flex justify-content-between text-muted small">
                <span>Property ID: #{property._id.slice(-6)}</span>
                <span>
                  Availability:{' '}
                  <span className={`badge ${property.isAvailable ? 'bg-success' : 'bg-secondary'}`}>
                      {property.isAvailable
                        ? 'Available'
                        : property.purpose === 'Rent' ? 'Rented' : 'Sold'}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {isDemo ? (
          <aside className="col-lg-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
              <h5 className="fw-bold">Sample listing</h5>
              <p className="text-muted">This property is part of the EstateHub demo. Inquiries and viewings are unavailable.</p>
              <Link className="btn btn-primary-green" to={`/properties?purpose=${property.purpose}`}>
                {property.purpose === 'Rent' ? 'Explore rentals' : 'Explore homes for sale'}
              </Link>
              <Link className="btn btn-outline-green mt-2" to="/properties">See all properties</Link>
            </div>
          </aside>
        ) : (
          /* Right Column: Owner Info & Inquiry Form */
          <div className="col-lg-4">
            {/* Owner Info Card */}
            <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
              <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                <i className="bi bi-person-badge text-success"></i> Owner Information
              </h5>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="metric-icon bg-success-subtle text-success fs-4">
                  <i className="bi bi-person"></i>
                </div>
                <div>
                  <h6 className="fw-bold mb-0">{property.owner?.name || 'Property Owner'}</h6>
                  <span className="badge bg-light text-muted border">Property Owner</span>
                </div>
              </div>
              {ownerEmail || ownerPhone ? (
                <ul className="list-unstyled text-muted small mb-0">
                  {ownerEmail && (
                    <li className="mb-2">
                      <i className="bi bi-envelope text-success me-2"></i>
                      {ownerEmail}
                    </li>
                  )}
                  {ownerPhone && (
                    <li className="mb-0">
                      <i className="bi bi-telephone text-success me-2"></i>
                      {ownerPhone}
                    </li>
                  )}
                </ul>
              ) : (
                <p className="text-muted small mb-0">Use the inquiry form to contact the property owner.</p>
              )}
            </div>

            {/* Send Inquiry Form Card */}
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
              <h5 className="fw-bold mb-2 d-flex align-items-center gap-2">
                <i className="bi bi-send text-success"></i> Send Inquiry
              </h5>
              <p className="text-muted small mb-3">
                Directly contact the property owner to schedule a viewing or request details.
              </p>

              {inquirySuccess ? (
                <div className="alert alert-success small" role="alert">
                  <i className="bi bi-check-circle-fill me-1"></i>
                  Your inquiry was sent to the owner! You can track its status in <Link to="/my-inquiries" className="fw-bold text-success">My Inquiries</Link>.
                </div>
              ) : null}

              {inquiryError ? (
                <div className="alert alert-danger small" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-1"></i>
                  {inquiryError}
                </div>
              ) : null}

              {!property.isAvailable ? (
                <div className="alert alert-secondary small mb-0">
                  This property is no longer available
                </div>
              ) : !user ? (
                <div className="text-center p-3 bg-light rounded-3">
                  <p className="small text-muted mb-2">Login to send inquiry.</p>
                  <Link to="/login" className="btn btn-primary-green btn-sm w-100">
                    Login to send inquiry
                  </Link>
                </div>
              ) : isOwnProperty ? (
                <div className="alert alert-secondary small mb-0">
                  <p className="mb-2"><i className="bi bi-info-circle me-1"></i>You own this property.</p>
                  <Link to={`/edit-property/${property._id}`} className="btn btn-outline-success btn-sm">
                    <i className="bi bi-pencil me-1"></i>Edit Property
                  </Link>
                </div>
              ) : inquiryStatusLoading ? (
                <div className="text-muted small">Checking your inquiries...</div>
              ) : hasActiveInquiry ? (
                <div className="alert alert-info small mb-0">
                  Aapne is property par inquiry bhej rakhi hai.{' '}
                  <Link to="/my-inquiries" className="fw-bold text-success">My Inquiries</Link>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Your Message to Owner</label>
                    <textarea
                      className="form-control"
                      rows="4"
                      maxLength="1000"
                      placeholder="Hello, I am interested in this property. Is it still available for a visit this weekend?"
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary-green w-100 py-2 fw-semibold"
                    disabled={inquirySubmitting}
                  >
                    {inquirySubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Sending...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send-fill me-1"></i> Submit Inquiry
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyDetails;
