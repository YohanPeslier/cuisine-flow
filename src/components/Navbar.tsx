import React from 'react';
import { useApp } from '../context/AppContext';
import { ChefHat, ShoppingBag, AlertTriangle, Play } from 'lucide-react';
import { OrderItem } from '../types';

interface NavbarProps {
  cart: OrderItem[];
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ cart, onOpenCart }) => {
  const { activeRole, setActiveRole, orders, inventory } = useApp();

  const totalCartItems = cart.reduce((total, item) => total + item.quantity, 0);

  // Active kitchen stats
  const pendingCount = orders.filter(o => o.status === 'pending').length;
  const preparingCount = orders.filter(o => o.status === 'preparing').length;
  const lowStockCount = inventory.filter(i => i.stockLevel <= i.minStockLimit).length;

  return (
    <nav className="glass-panel" style={{
      margin: '1.5rem',
      padding: '1rem 2rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'sticky',
      top: '1.5rem',
      zIndex: 100,
      borderRadius: 'var(--radius-lg)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{
          background: 'var(--accent-gradient)',
          width: '42px',
          height: '42px',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--accent-gradient-glow)'
        }}>
          <ChefHat size={22} color="#fff" />
        </div>
        <div>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: '1.4rem',
            background: 'var(--accent-gradient)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.02em'
          }}>CuisineFlow</span>
          <span style={{
            display: 'block',
            fontSize: '0.65rem',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            fontWeight: 700,
            letterSpacing: '0.05em',
            marginTop: '-2px'
          }}>Gestion & Boutique</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        {/* Role Toggle Selector */}
        <div style={{
          background: 'var(--bg-primary)',
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          border: 'var(--glass-border)',
          gap: '4px'
        }}>
          <button
            onClick={() => setActiveRole('client')}
            style={{
              padding: '0.5rem 1.25rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              background: activeRole === 'client' ? 'var(--bg-tertiary)' : 'transparent',
              color: activeRole === 'client' ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: activeRole === 'client' ? 'var(--glass-border)' : 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <ShoppingBag size={14} />
            Boutique Client
          </button>
          <button
            onClick={() => setActiveRole('chef')}
            style={{
              padding: '0.5rem 1.25rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              background: activeRole === 'chef' ? 'var(--bg-tertiary)' : 'transparent',
              color: activeRole === 'chef' ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: activeRole === 'chef' ? 'var(--glass-border)' : 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <ChefHat size={14} />
            Console Cuisine
          </button>
        </div>

        {/* Dynamic Context Buttons */}
        {activeRole === 'client' ? (
          <button
            onClick={onOpenCart}
            className="btn-primary"
            style={{
              padding: '0.6rem 1.2rem',
              fontSize: '0.85rem',
              position: 'relative'
            }}
          >
            <ShoppingBag size={16} />
            <span>Mon Panier</span>
            {totalCartItems > 0 && (
              <span style={{
                position: 'absolute',
                top: '-6px',
                right: '-6px',
                background: '#fff',
                color: 'var(--accent)',
                borderRadius: '50%',
                width: '20px',
                height: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 800,
                boxShadow: '0 2px 10px rgba(0,0,0,0.3)'
              }}>
                {totalCartItems}
              </span>
            )}
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {lowStockCount > 0 && (
              <div 
                title={`${lowStockCount} ingrédients en stock critique`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'var(--danger-bg)',
                  color: 'var(--danger)',
                  padding: '0.4rem 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  border: '1px solid rgba(239, 68, 68, 0.2)'
                }}
              >
                <AlertTriangle size={14} />
                <span>{lowStockCount} Stock Critique</span>
              </div>
            )}
            
            {pendingCount > 0 && (
              <div 
                title={`${pendingCount} commandes en attente`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'var(--warning-bg)',
                  color: 'var(--warning)',
                  padding: '0.4rem 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  border: '1px solid rgba(245, 158, 11, 0.2)'
                }}
              >
                <Play size={12} fill="var(--warning)" />
                <span>{pendingCount} En Attente</span>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};
