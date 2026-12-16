import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Footer = () => {
  const { isDemo } = useAuth();
  return (
    <footer className="py-4 mt-auto">
      <div className="container">
        <div className="row gy-3 align-items-center">
          <div className="col-md-4 text-center text-md-start">
            <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-2 mb-1">
              <i className="bi bi-buildings-fill fs-4 text-success"></i>
              <span className="fw-bold text-white fs-5">EstateHub</span>
            </div>
            <p className="small text-secondary mb-0">
              {isDemo ? 'Explore EstateHub with sample property listings.' : 'Online Property Listing and Management System. Find your dream home or manage your properties with ease.'}
            </p>
          </div>

          <div className="col-md-4 text-center">
            <div className="d-flex justify-content-center gap-3 small">
              <Link to="/" className="text-secondary">Home</Link>
              <Link to="/properties" className="text-secondary">Properties</Link>
              {isDemo ? (
                <a href="https://github.com/kaushal0402/estatehub" className="text-secondary">GitHub</a>
              ) : (
                <>
                  <Link to="/login" className="text-secondary">Login</Link>
                  <Link to="/register" className="text-secondary">Register</Link>
                </>
              )}
            </div>
            {!isDemo && (
              <div className="text-secondary small mt-2">
                <i className="bi bi-envelope me-1"></i> support@estatehub.com | <i className="bi bi-telephone me-1"></i> +1 800 123 4567
              </div>
            )}
          </div>

          <div className="col-md-4 text-center text-md-end text-secondary small">
            <div>&copy; {new Date().getFullYear()} EstateHub. All rights reserved.</div>
            <div className="text-muted">Built with MERN Stack</div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
