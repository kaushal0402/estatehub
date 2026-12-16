import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, DemoAuthProvider } from './context/AuthContext';
import { isDemo } from './services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

// Common Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';

// Property and account pages
import Dashboard from './pages/Dashboard';
import PropertyList from './pages/PropertyList';
import PropertyDetails from './pages/PropertyDetails';
import MyInquiries from './pages/MyInquiries';
import MyFavorites from './pages/MyFavorites';

import AddProperty from './pages/AddProperty';
import MyProperties from './pages/MyProperties';
import EditProperty from './pages/EditProperty';
import ReceivedInquiries from './pages/ReceivedInquiries';

const LegacyEditPropertyRedirect = () => {
  const { id } = useParams();
  return <Navigate to={`/edit-property/${id}`} replace />;
};

const Router = isDemo ? HashRouter : BrowserRouter;
const Provider = isDemo ? DemoAuthProvider : AuthProvider;

function App() {
  return (
    <Provider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Navbar />
        <main className="flex-grow-1">
          <Routes>
            {/* Common Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/properties" element={<PropertyList />} />
            <Route path="/properties/:id" element={<PropertyDetails />} />

            {!isDemo && accountRoutes()}

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </Router>
    </Provider>
  );
}

function accountRoutes() {
  return (
    <>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-properties"
        element={
          <ProtectedRoute>
            <MyProperties />
          </ProtectedRoute>
        }
      />
      <Route
        path="/add-property"
        element={
          <ProtectedRoute>
            <AddProperty />
          </ProtectedRoute>
        }
      />
      <Route
        path="/edit-property/:id"
        element={
          <ProtectedRoute>
            <EditProperty />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-inquiries"
        element={
          <ProtectedRoute>
            <MyInquiries />
          </ProtectedRoute>
        }
      />
      <Route
        path="/received-inquiries"
        element={
          <ProtectedRoute>
            <ReceivedInquiries />
          </ProtectedRoute>
        }
      />
      <Route
        path="/favorites"
        element={
          <ProtectedRoute>
            <MyFavorites />
          </ProtectedRoute>
        }
      />

      {/* Redirect legacy URLs to their unified routes */}
      <Route path="/buyer/dashboard" element={<Navigate to="/dashboard" replace />} />
      <Route path="/buyer/inquiries" element={<Navigate to="/my-inquiries" replace />} />
      <Route path="/buyer/favorites" element={<Navigate to="/favorites" replace />} />
      <Route path="/owner/dashboard" element={<Navigate to="/dashboard" replace />} />
      <Route path="/owner/properties" element={<Navigate to="/my-properties" replace />} />
      <Route path="/owner/add-property" element={<Navigate to="/add-property" replace />} />
      <Route path="/owner/edit-property/:id" element={<LegacyEditPropertyRedirect />} />
      <Route path="/owner/inquiries" element={<Navigate to="/received-inquiries" replace />} />
    </>
  );
}

export default App;
