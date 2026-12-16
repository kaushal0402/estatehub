import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isDemo } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-custom sticky-top">
      <div className="container">
        {/* Brand */}
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold text-success fs-4" to="/">
          <i className="bi bi-buildings-fill fs-3 text-success"></i>
          <span>Estate<span className="text-dark">Hub</span></span>
          {isDemo && <span className="badge bg-success-subtle text-success fs-6 ms-2">Demo</span>}
        </Link>

        {/* Mobile Toggle */}
        <button
          className="navbar-toggler border-0"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarContent"
          aria-controls="navbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* Nav Links */}
        <div className="collapse navbar-collapse" id="navbarContent">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3 gap-1">
            <li className="nav-item">
              <NavLink className="nav-link" to="/">
                <i className="bi bi-house me-1"></i> Home
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/properties">
                <i className="bi bi-grid me-1"></i> Browse Properties
              </NavLink>
            </li>

            {user && (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/dashboard">
                    <i className="bi bi-speedometer2 me-1"></i> Dashboard
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/my-properties">
                    <i className="bi bi-building me-1"></i> My Properties
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/add-property">
                    <i className="bi bi-plus-circle me-1"></i> Add Property
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/my-inquiries">
                    <i className="bi bi-chat-dots me-1"></i> My Inquiries
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/received-inquiries">
                    <i className="bi bi-envelope-paper me-1"></i> Received Inquiries
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/favorites">
                    <i className="bi bi-heart me-1"></i> My Favorites
                  </NavLink>
                </li>
              </>
            )}

          </ul>

          {/* Right Section: Auth State */}
          <div className="d-flex align-items-center gap-2">
            {isDemo ? (
              <a href="https://github.com/kaushal0402/estatehub" className="btn btn-outline-green px-3">
                <i className="bi bi-github me-2"></i>View on GitHub
              </a>
            ) : !user ? (
              <>
                <Link to="/login" className="btn btn-outline-green px-3">
                  <i className="bi bi-box-arrow-in-right me-1"></i> Login
                </Link>
                <Link to="/register" className="btn btn-primary-green px-3">
                  <i className="bi bi-person-plus me-1"></i> Register
                </Link>
              </>
            ) : (
              <div className="d-flex align-items-center gap-3">
                <div className="text-end d-none d-sm-block">
                  <div className="fw-semibold text-dark small">{user.name}</div>
                </div>
                <button onClick={handleLogout} className="btn btn-outline-danger btn-sm px-3">
                  <i className="bi bi-box-arrow-right me-1"></i> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
