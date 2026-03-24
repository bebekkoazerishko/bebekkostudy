import React from 'react';
import { motion } from 'framer-motion';
import { Star, Lock, Check, Gift } from 'lucide-react';

export default function TaskNode({ task, status, onClick }) {
  const isCompleted = status === 'completed';
  const isActive = status === 'active';
  const isLocked = status === 'locked';

  let bgColor = isLocked ? 'var(--color-locked)' : (isActive ? 'white' : 'var(--color-primary)');
  let borderColor = isLocked ? '#CBD5E1' : (isActive ? 'var(--color-cta)' : '#FFFFFF');
  let textColor = isLocked ? '#94A3B8' : (isActive ? 'var(--color-text)' : 'white');
  let shadow = isLocked ? 'none' : (isActive ? 'var(--shadow-lg)' : 'var(--shadow-md)');
  
  // Animation for the active state
  const activeAnimation = {
    scale: [1, 1.02, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut"
    }
  };

  return (
    <motion.button
      animate={isActive ? activeAnimation : {}}
      whileHover={!isLocked ? { scale: 1.03 } : {}}
      whileTap={!isLocked ? { scale: 0.97 } : {}}
      onClick={!isLocked ? onClick : undefined}
      style={{
        width: '100%',
        padding: '16px 20px',
        margin: '8px 0',
        borderRadius: '16px',
        background: bgColor,
        border: `3px solid ${borderColor}`,
        boxShadow: shadow,
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        cursor: isLocked ? 'not-allowed' : 'pointer',
        position: 'relative',
        opacity: isLocked ? 0.7 : 1,
        textAlign: 'left'
      }}
    >
      {/* Icon Circle */}
      <div style={{
        width: '40px', height: '40px',
        borderRadius: '50%',
        background: isLocked ? '#E2E8F0' : (isCompleted ? '#FFF' : 'var(--color-cta)'),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}>
        {isCompleted && <Check size={24} color="var(--color-primary)" strokeWidth={3} />}
        {isActive && <Star size={24} color="white" fill="white" />}
        {isLocked && <Lock size={20} color="#94A3B8" />}
      </div>

      {/* Text Content */}
      <div style={{ flex: 1 }}>
        <h3 style={{ 
          fontSize: '1.1rem', 
          color: textColor, 
          margin: 0,
          fontFamily: "'Baloo 2', display",
          fontWeight: '600'
        }}>
          {task.title}
        </h3>
      </div>

      {/* Treasure Badge Indicator */}
      {task.isTreasure && !isCompleted && (
        <div style={{
          background: '#FEF08A',
          color: '#CA8A04',
          padding: '4px 8px',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '0.85rem',
          fontWeight: 'bold',
          border: '2px solid #FDE047'
        }}>
          <Gift size={16} /> Max
        </div>
      )}
    </motion.button>
  );
}
