import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PropertyCard = ({
  property,
  isFavorite = false,
  onToggleFavorite,
  customActions = null
}) => {
  const { user } = useAuth();

  const formatPrice = (price, purpose) => {
    const formatted = Number(price).toLocaleString();
    if (purpose === 'Rent') {
      return `₹${formatted}/month`;
    }
    return `₹${formatted}`;
  };

  const handleImageError = (e) => {
    e.currentTarget.onerror = null;
    e.target.src = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80';
  };
  const isOwnProperty = user && String(property.owner?._id || property.owner) === String(user._id);

  return (
    <div className="card property-card h-100 shadow-sm">
      <div className="property-img-wrapper">
        <Link
          to={`/properties/${property._id}`}
          className="d-block h-100"
          aria-label={`View details for ${property.title}`}
        >
          <img
            src={property.images?.[0] || property.image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80'}
            alt={property.title}
            onError={handleImageError}
          />
        </Link>
        {/* Purpose Badge */}
        <span
          className={`badge badge-purpose ${
            property.purpose === 'Rent' ? 'bg-primary' : 'bg-success'
          }`}
        >
          {property.purpose === 'Rent' ? 'For Rent' : 'For Sale'}
        </span>

        {!property.isAvailable && (
          <span className="badge bg-secondary position-absolute bottom-0 start-0 m-2">
            {property.purpose === 'Rent' ? 'Rented' : 'Sold'}
          </span>
        )}

        {user && !isOwnProperty && onToggleFavorite && (property.isAvailable || isFavorite) && (
          <button
            className="badge-favorite"
            onClick={(e) => {
              e.preventDefault();
              onToggleFavorite(property._id);
            }}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <i
              className={`bi ${
                isFavorite ? 'bi-heart-fill text-danger' : 'bi-heart text-secondary'
              } fs-6`}
            ></i>
          </button>
        )}

      </div>

      <div className="card-body d-flex flex-column p-3">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <span className="badge bg-light text-success border border-success-subtle fw-semibold">
            {property.propertyType}
          </span>
          <h5 className="text-success fw-bold mb-0">
            {formatPrice(property.price, property.purpose)}
          </h5>
        </div>

        <h6 className="card-title fw-bold text-dark text-truncate mt-2 mb-1" title={property.title}>
          {property.title}
        </h6>

        <p className="card-text text-muted small mb-3 text-truncate">
          <i className="bi bi-geo-alt-fill text-success me-1"></i>
          {property.location}, {property.city}
        </p>

        {/* Features Specs */}
        <div className="d-flex justify-content-between border-top border-bottom py-2 my-auto text-secondary small">
          <span>
            <i className="bi bi-door-closed me-1 text-dark"></i>
            {property.bedrooms} {property.bedrooms === 1 ? 'Bed' : 'Beds'}
          </span>
          <span>
            <i className="bi bi-droplet me-1 text-dark"></i>
            {property.bathrooms} {property.bathrooms === 1 ? 'Bath' : 'Baths'}
          </span>
          <span>
            <i className="bi bi-arrows-fullscreen me-1 text-dark"></i>
            {property.area} sq.ft
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-3">
          {customActions ? (
            customActions
          ) : (
            <Link
              to={`/properties/${property._id}`}
              className="btn btn-outline-green w-100 btn-sm fw-semibold"
            >
              <i className="bi bi-eye me-1"></i> View Details
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
