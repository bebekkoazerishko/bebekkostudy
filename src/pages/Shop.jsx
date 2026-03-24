import React, { useState } from 'react';
import { useAppStore } from '../store';
import { shopItems } from '../data/tasks';
import TopBar from '../components/TopBar';
import * as Icons from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { playPop, playCoin } from '../utils/audio';

export default function Shop() {
  const { coins, spendCoins, purchasedRewards } = useAppStore();
  
  // State for in-UI Modals
  const [selectedItemToBuy, setSelectedItemToBuy] = useState(null);
  const [purchasedAlertItem, setPurchasedAlertItem] = useState(null);

  const handleBuyClick = (item) => {
    if (coins >= item.cost) {
      playPop();
      setSelectedItemToBuy(item);
    } else {
      playPop();
    }
  };

  const confirmPurchase = () => {
    if (selectedItemToBuy) {
      spendCoins(selectedItemToBuy.cost, selectedItemToBuy.id);
      playCoin();
      setPurchasedAlertItem(selectedItemToBuy);
      setSelectedItemToBuy(null);
    }
  };

  const closePurchaseAlert = () => {
    playPop();
    setPurchasedAlertItem(null);
  };

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '100px', position: 'relative' }}>
      <TopBar />
      
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '24px' }}>
        <h1 style={{ fontSize: '2rem', color: 'var(--color-primary)', marginBottom: '8px', textAlign: 'center' }}>
          Reward Shop
        </h1>
        <p style={{ color: '#64748B', textAlign: 'center', marginBottom: '32px' }}>
          Spend your hard-earned studying coins, Bebekko! Azərişko will buy these for you. 😉
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px' }}>
          {shopItems.map((item, i) => {
            const IconComponent = Icons[item.icon] || Icons.Gift;
            const canAfford = coins >= item.cost;
            const timesOwned = purchasedRewards.filter(id => id === item.id).length;
            const isPurchased = timesOwned > 0;
            const isLocked = isPurchased && !item.rebuyable;

            return (
              <motion.div 
                key={item.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  padding: '32px 24px',
                  border: `3px solid ${item.color}20`
                }}
              >
                <div style={{
                  background: `${item.color}15`,
                  padding: '20px',
                  borderRadius: '50%',
                  marginBottom: '16px',
                  color: item.color
                }}>
                  <IconComponent size={48} strokeWidth={1.5} />
                </div>
                
                <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', minHeight: '48px' }}>{item.title}</h3>
                
                {item.rebuyable && timesOwned > 0 && (
                  <div style={{
                    background: '#FEF08A', color: '#CA8A04', padding: '4px 12px',
                    borderRadius: '12px', fontWeight: 'bold', fontSize: '0.85rem',
                    marginBottom: '12px'
                  }}>
                    Owned: {timesOwned}
                  </div>
                )}
                
                <div style={{
                  background: '#FDF2F8',
                  padding: '8px 16px',
                  borderRadius: '12px',
                  fontWeight: 'bold',
                  color: '#EAB308',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Icons.Coins size={18} fill="#FDE047" />
                  {item.cost} Coins
                </div>

                {isLocked ? (
                  <button className="btn-secondary" disabled style={{ width: '100%', opacity: 0.6 }}>
                    Already Claimed 🎉
                  </button>
                ) : (
                  <button 
                    className="btn-primary" 
                    onClick={() => handleBuyClick(item)}
                    style={{ 
                      width: '100%', 
                      background: canAfford ? 'var(--color-cta)' : 'var(--color-locked)',
                      cursor: canAfford ? 'pointer' : 'not-allowed',
                      boxShadow: canAfford ? 'var(--shadow-md)' : 'none'
                    }}
                    disabled={!canAfford}
                  >
                    {canAfford ? 'Buy Reward' : `Need ${item.cost - coins} more`}
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {selectedItemToBuy && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(253, 242, 248, 0.8)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100,
            padding: '24px'
          }}>
            <motion.div 
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 50 }}
              className="card"
              style={{ width: '100%', maxWidth: '350px', textAlign: 'center', border: '4px solid var(--color-cta)' }}
            >
              <h2 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', marginBottom: '8px', lineHeight: '1.2' }}>
                Are you sure you want to treat yourself to <br/><b>{selectedItemToBuy.title}</b>? 🛍️
              </h2>
              <p style={{ marginBottom: '24px', fontSize: '1.2rem' }}>
                This will cost you <strong style={{ color: '#EAB308' }}>{selectedItemToBuy.cost} Coins 🪙</strong>
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button className="btn-primary" onClick={confirmPurchase} style={{ background: 'var(--color-cta)' }}>
                  Yes, buy it! ♥️
                </button>
                <button className="btn-secondary" onClick={() => { playPop(); setSelectedItemToBuy(null); }}>
                  Not right now
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Success Modal */}
      <AnimatePresence>
        {purchasedAlertItem && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(253, 242, 248, 0.8)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100,
            padding: '24px'
          }}>
            <motion.div 
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 50 }}
              className="card"
              style={{ width: '100%', maxWidth: '350px', textAlign: 'center', border: '4px solid #EAB308' }}
            >
              <h2 style={{ fontSize: '1.8rem', color: '#EC4899', marginBottom: '8px' }}>
                Yay! 🎉
              </h2>
              <p style={{ marginBottom: '24px', fontSize: '1.2rem', color: '#831843' }}>
                Tell Azərişko you bought <b>{purchasedAlertItem.title}</b> and he will get it for you, Bebekko! ❤️
              </p>
              
              <button className="btn-primary" onClick={closePurchaseAlert} style={{ width: '100%' }}>
                Got it!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
