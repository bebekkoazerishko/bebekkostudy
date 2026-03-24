import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Home, Store } from 'lucide-react';

import JourneyMap from './pages/JourneyMap';
import Shop from './pages/Shop';
import { useAppStore } from './store';

function App() {
  const checkStreak = useAppStore(state => state.checkStreak);

  useEffect(() => {
    checkStreak();
  }, [checkStreak]);

  return (
    <Router>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        {/* Main Content Area */}
        <main style={{ flex: 1, paddingBottom: '80px' }}>
          <Routes>
            <Route path="/" element={<JourneyMap />} />
            <Route path="/shop" element={<Shop />} />
          </Routes>
        </main>

        {/* Bottom Navigation */}
        <nav style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          background: 'white', padding: '16px',
          display: 'flex', justifyContent: 'space-around',
          boxShadow: '0 -4px 20px rgba(0,0,0,0.05)',
          borderTopLeftRadius: '24px', borderTopRightRadius: '24px'
        }}>
          <Link to="/" style={{ color: 'var(--color-text)', textDecoration: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <Home size={28} />
            <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Journey</span>
          </Link>
          <Link to="/shop" style={{ color: 'var(--color-primary)', textDecoration: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <Store size={28} />
            <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Shop</span>
          </Link>
        </nav>
      </div>
    </Router>
  );
}

export default App;
