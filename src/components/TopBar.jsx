import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { Flame, Coins } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { playPop } from '../utils/audio';

export default function TopBar() {
  const { coins, streak } = useAppStore();
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleStreakClick = () => {
    playPop();
    showToast(`🔥 You're on a ${streak} day learning streak! Azərişko is so proud of you, Bebekko! 💕`);
  };

  const handleCoinsClick = () => {
    playPop();
    showToast(`🪙 You have ${coins} Bebekko Coins! Keep going, Azərişko can't wait to reward you! 🛍️`);
  };

  return (
    <>
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 20px',
        background: 'rgba(253, 242, 248, 0.95)',
        backdropFilter: 'blur(10px)',
        borderBottom: '2px solid rgba(236, 72, 153, 0.15)'
      }}>
        {/* Streak */}
        <button 
          onClick={handleStreakClick}
          style={{ 
            background: 'white', padding: '6px 12px', borderRadius: '12px',
            display: 'flex', alignItems: 'center', gap: '6px',
            boxShadow: 'var(--shadow-sm)', border: '2px solid #FEF08A',
            cursor: 'pointer', transition: 'transform 0.2s'
          }}
          onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Flame size={20} color="#EA580C" fill="#F97316" />
          <span style={{ fontWeight: 'bold', color: '#EA580C', fontSize: '1rem' }}>{streak}</span>
        </button>

        {/* App Name */}
        <div style={{
          fontFamily: "'Baloo 2', display",
          fontSize: '1.4rem',
          fontWeight: '700',
          color: 'var(--color-primary)',
          letterSpacing: '0.5px'
        }}>
          Bebekko Study 🌸
        </div>

        {/* Coins */}
        <button 
          onClick={handleCoinsClick}
          style={{ 
            background: 'white', padding: '6px 12px', borderRadius: '12px',
            display: 'flex', alignItems: 'center', gap: '6px',
            boxShadow: 'var(--shadow-sm)', border: '2px solid #FBCFE8',
            cursor: 'pointer', transition: 'transform 0.2s'
          }}
          onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Coins size={20} color="#EAB308" fill="#FDE047" />
          <span style={{ fontWeight: 'bold', color: '#EAB308', fontSize: '1rem' }}>{coins}</span>
        </button>
      </div>

      {/* UI Toast Message */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 20, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            style={{
              position: 'fixed',
              top: '70px',
              left: '50%',
              zIndex: 100,
              background: 'white',
              border: '3px solid var(--color-primary)',
              padding: '16px 24px',
              borderRadius: '20px',
              boxShadow: 'var(--shadow-lg)',
              maxWidth: '90%',
              width: '350px',
              textAlign: 'center',
              color: 'var(--color-text)',
              fontWeight: 'bold',
              fontSize: '1.1rem'
            }}
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
