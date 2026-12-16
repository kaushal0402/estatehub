import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError('Please provide email and password');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await login(formData.email, formData.password);
      const returnTo = location.state?.from;
      const returnPath = typeof returnTo?.pathname === 'string' &&
        returnTo.pathname.startsWith('/') &&
        !returnTo.pathname.startsWith('//')
        ? `${returnTo.pathname}${returnTo.search || ''}${returnTo.hash || ''}`
        : '/dashboard';
      navigate(returnPath, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Quick fill helper for demo accounts
  const quickFill = (email, password) => {
    setFormData({ email, password });
    setError('');
  };

  return (
    <div className="container py-5 my-auto">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="card shadow-sm border-0 rounded-4 p-4 p-md-5 bg-white">
            <div className="text-center mb-4">
              <div className="metric-icon bg-success-subtle text-success mx-auto mb-2">
                <i className="bi bi-person-circle fs-3"></i>
              </div>
              <h3 className="fw-bold">Welcome Back</h3>
              <p className="text-muted small">Sign in to your EstateHub account</p>
            </div>

            {error && (
              <div className="alert alert-danger py-2 small d-flex align-items-center gap-2" role="alert">
                <i className="bi bi-exclamation-triangle-fill"></i>
                <div>{error}</div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Email Address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted border-end-0">
                    <i className="bi bi-envelope"></i>
                  </span>
                  <input
                    type="email"
                    name="email"
                    className="form-control border-start-0"
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <label className="form-label small fw-semibold">Password</label>
                </div>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted border-end-0">
                    <i className="bi bi-lock"></i>
                  </span>
                  <input
                    type="password"
                    name="password"
                    className="form-control border-start-0"
                    placeholder="Enter password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary-green w-100 py-2 fw-semibold mt-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Signing in...
                  </>
                ) : (
                  <>
                    <i className="bi bi-box-arrow-in-right me-1"></i> Sign In
                  </>
                )}
              </button>
            </form>

            {import.meta.env.DEV && (
              <div className="mt-4 pt-3 border-top">
                <p className="text-muted small fw-semibold mb-2 text-center">Quick Demo Login Accounts:</p>
                <div className="d-flex flex-wrap gap-2 justify-content-center">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => quickFill('demo1@property.com', 'demo123')}
                  >
                    Demo User 1
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-success"
                    onClick={() => quickFill('demo2@property.com', 'demo456')}
                  >
                    Demo User 2
                  </button>
                </div>
              </div>
            )}

            <div className="text-center mt-4">
              <span className="text-muted small">Don't have an account? </span>
              <Link to="/register" state={location.state} className="text-success fw-semibold small text-decoration-none">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
