// frontend/src/App.js
import React from 'react';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LadderBuilderPage from './pages/LadderBuilderPage.js'; // <-- NOVO: Importa a página do Construtor Ladder

function App() {
  return (
    <Router>
      <div className="App">
        <nav style={{ textAlign: 'center', marginBottom: '20px', padding: '10px', backgroundColor: '#e9ecef', borderBottom: '1px solid #dee2e6' }}>
          <Link to="/register" style={{ margin: '0 10px', textDecoration: 'none', color: '#007bff' }}>Registrar</Link>
          <Link to="/login" style={{ margin: '0 10px', textDecoration: 'none', color: '#007bff' }}>Login</Link>
          <Link to="/dashboard" style={{ margin: '0 10px', textDecoration: 'none', color: '#007bff' }}>Dashboard</Link>
          <Link to="/builder" style={{ margin: '0 10px', textDecoration: 'none', color: '#28a745', fontWeight: 'bold' }}>Construtor Ladder</Link> {/* <-- NOVO: Link para o construtor */}
        </nav>

        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/builder" element={<LadderBuilderPage />} /> {/* <-- NOVO: Rota para o construtor */}
          <Route path="/" element={<LoginPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;