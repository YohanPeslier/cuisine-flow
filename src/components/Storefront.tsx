import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Dish, OrderItem } from '../types';
import { Clock, Plus, Minus, ShoppingCart, X, Eye, Check, AlertCircle } from 'lucide-react';

interface StorefrontProps {
  cart: OrderItem[];
  setCart: React.Dispatch<React.SetStateAction<OrderItem[]>>;
  cartOpen: boolean;
  onCloseCart: () => void;
}

export const Storefront: React.FC<StorefrontProps> = ({ cart, setCart, cartOpen, onCloseCart }) => {
  const { dishes, placeOrder, checkStockForDish, inventory } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<'tous' | 'entrées' | 'plats' | 'desserts'>('tous');
  const [selectedDishDetails, setSelectedDishDetails] = useState<Dish | null>(null);
  const [tableNumber, setTableNumber] = useState<string>('Table 3');
  const [customNotes, setCustomNotes] = useState<string>('');
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  // Categories definition
  const categories = [
    { id: 'tous', label: 'Tous les Plats' },
    { id: 'entrées', label: 'Entrées' },
    { id: 'plats', label: 'Plats Signature' },
    { id: 'desserts', label: 'Desserts Douceurs' },
  ];

  const filteredDishes = selectedCategory === 'tous'
    ? dishes
    : dishes.filter(d => d.category === selectedCategory);

  // Add to cart
  const addToCart = (dish: Dish) => {
    const stockStatus = checkStockForDish(dish.id, 1);
    if (!stockStatus.available) return;

    setCart(prev => {
      const existing = prev.find(item => item.dishId === dish.id);
      if (existing) {
        // Double check stock for larger quantity
        const quantityCheck = checkStockForDish(dish.id, existing.quantity + 1);
        if (!quantityCheck.available) {
          alert(`Stock insuffisant pour ajouter une autre portion de ${dish.name}.`);
          return prev;
        }
        return prev.map(item =>
          item.dishId === dish.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { dishId: dish.id, name: dish.name, price: dish.price, quantity: 1 }];
    });
  };

  const removeFromCart = (dishId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.dishId === dishId);
      if (existing && existing.quantity > 1) {
        return prev.map(item =>
          item.dishId === dishId ? { ...item, quantity: item.quantity - 1 } : item
        );
      }
      return prev.filter(item => item.dishId !== dishId);
    });
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    // Place the order
    const configuredItems = cart.map(item => ({
      ...item,
      customizations: customNotes.trim() ? customNotes : undefined
    }));

    const newOrder = placeOrder(configuredItems, tableNumber, customNotes);

    // Show success dialog
    setOrderSuccess(newOrder.id);
    setCart([]);
    setCustomNotes('');
    onCloseCart();

    // Auto close success modal after 4s
    setTimeout(() => {
      setOrderSuccess(null);
    }, 4000);
  };

  const getIngredientName = (id: string) => {
    const ing = inventory.find(i => i.id === id);
    return ing ? ing.name : id;
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div className="container animate-fade" style={{ paddingBottom: '5rem' }}>
      
      {/* Premium Hero Banner */}
      <header className="glass-panel" style={{
        padding: '3rem 2.5rem',
        borderRadius: 'var(--radius-lg)',
        marginBottom: '2rem',
        background: 'linear-gradient(135deg, rgba(18, 20, 32, 0.95), rgba(30, 34, 50, 0.85)), url("https://images.unsplash.com/photo-1543007630-9710e4a00a20?q=80&w=1280") center/cover',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        borderLeft: '5px solid var(--accent)'
      }}>
        <div style={{ position: 'relative', zIndex: 2, maxWidth: '600px' }}>
          <span style={{
            background: 'var(--accent-gradient)',
            color: '#fff',
            padding: '0.3rem 0.8rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: '0.75rem',
            display: 'inline-block'
          }}>Expérience Gastronomique</span>
          <h1 style={{
            fontSize: 'clamp(2rem, 5vw, 3rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            marginBottom: '1rem',
            fontFamily: 'var(--font-display)'
          }}>Savourez le Moment Présent</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', marginBottom: '1.5rem' }}>
            Découvrez nos créations culinaires d'exception préparées sous vos yeux. 
            Commandez directement depuis votre table pour une préparation minute en cuisine.
          </p>
        </div>
      </header>

      {/* Category filters */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '0.75rem',
        marginBottom: '2.5rem',
        flexWrap: 'wrap'
      }}>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id as any)}
            className="glass-panel"
            style={{
              padding: '0.65rem 1.4rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.9rem',
              fontWeight: 600,
              background: selectedCategory === cat.id ? 'var(--accent-gradient)' : 'var(--bg-card)',
              color: selectedCategory === cat.id ? '#ffffff' : 'var(--text-secondary)',
              border: selectedCategory === cat.id ? 'none' : 'var(--glass-border)',
              boxShadow: selectedCategory === cat.id ? 'var(--accent-gradient-glow)' : 'none',
              transform: selectedCategory === cat.id ? 'translateY(-2px)' : 'none',
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid of Dishes */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '2rem'
      }}>
        {filteredDishes.map(dish => {
          const stock = checkStockForDish(dish.id, 1);
          const isAvailable = dish.available && stock.available;

          return (
            <article 
              key={dish.id} 
              className="glass-panel animate-scale"
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                opacity: isAvailable ? 1 : 0.8
              }}
            >
              {/* Image / Gradient Cover */}
              <div style={{
                height: '180px',
                background: 'linear-gradient(135deg, var(--bg-tertiary), rgba(255, 107, 61, 0.08))',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '4.5rem',
                borderBottom: 'var(--glass-border)'
              }}>
                {dish.image}
                
                {/* Category badge */}
                <span className="badge" style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  background: 'rgba(10, 11, 16, 0.75)',
                  color: 'var(--text-primary)',
                  backdropFilter: 'blur(4px)',
                  textTransform: 'capitalize',
                  fontSize: '0.7rem'
                }}>
                  {dish.category}
                </span>

                {/* Prep time badge */}
                <span style={{
                  position: 'absolute',
                  bottom: '12px',
                  right: '12px',
                  background: 'rgba(10, 11, 16, 0.75)',
                  color: 'var(--text-primary)',
                  backdropFilter: 'blur(4px)',
                  padding: '0.25rem 0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontWeight: 600
                }}>
                  <Clock size={12} color="var(--accent)" />
                  {dish.prepTimeMinutes} min
                </span>
              </div>

              {/* Card Body */}
              <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.5rem' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{dish.name}</h3>
                  <span style={{ 
                    fontFamily: 'var(--font-display)', 
                    fontWeight: 800, 
                    color: 'var(--accent)',
                    fontSize: '1.2rem'
                  }}>{dish.price.toFixed(2)} €</span>
                </div>

                <p style={{ 
                  fontSize: '0.85rem', 
                  color: 'var(--text-secondary)',
                  marginBottom: '1rem',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  height: '4.8em',
                  lineHeight: '1.6'
                }}>
                  {dish.description}
                </p>

                {/* Key Ingredients tags */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '1.25rem' }}>
                  {dish.ingredients.map(ing => (
                    <span 
                      key={ing.ingredientId} 
                      style={{
                        fontSize: '0.7rem',
                        background: 'rgba(255, 255, 255, 0.04)',
                        color: 'var(--text-secondary)',
                        padding: '0.15rem 0.45rem',
                        borderRadius: 'var(--radius-sm)',
                        border: 'var(--glass-border)'
                      }}
                    >
                      {getIngredientName(ing.ingredientId)}
                    </span>
                  ))}
                </div>

                {/* Card Actions */}
                <div style={{ marginTop: 'auto', display: 'flex', gap: '0.5rem', width: '100%' }}>
                  <button
                    onClick={() => setSelectedDishDetails(dish)}
                    className="btn-secondary"
                    title="Voir les secrets de cuisine"
                    style={{ flex: '0 0 45px', padding: 0, justifyContent: 'center', height: '42px', borderRadius: 'var(--radius-md)' }}
                  >
                    <Eye size={16} />
                  </button>

                  {isAvailable ? (
                    <button
                      onClick={() => addToCart(dish)}
                      className="btn-primary"
                      style={{ flex: 1, height: '42px', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', justifyContent: 'center' }}
                    >
                      <Plus size={16} />
                      Commander
                    </button>
                  ) : (
                    <div style={{
                      flex: 1,
                      height: '42px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--danger-bg)',
                      color: 'var(--danger)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      border: '1px solid rgba(239, 68, 68, 0.15)'
                    }}>
                      <AlertCircle size={14} />
                      Rupture de Stock
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Dish Details Modal */}
      {selectedDishDetails && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div 
            className="glass-panel animate-scale"
            style={{
              maxWidth: '550px',
              width: '100%',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              position: 'relative'
            }}
          >
            <button 
              onClick={() => setSelectedDishDetails(null)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                background: 'rgba(0,0,0,0.4)',
                border: 'var(--glass-border)',
                color: '#fff',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10
              }}
            >
              <X size={16} />
            </button>

            <div style={{
              height: '160px',
              background: 'linear-gradient(135deg, var(--accent-gradient), var(--bg-secondary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '4.5rem'
            }}>
              {selectedDishDetails.image}
            </div>

            <div style={{ padding: '2rem' }}>
              <span className="badge badge-preparing" style={{ marginBottom: '0.75rem' }}>{selectedDishDetails.category}</span>
              <h2 style={{ fontSize: '1.6rem', marginBottom: '0.5rem', fontWeight: 800 }}>{selectedDishDetails.name}</h2>
              <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
                {selectedDishDetails.description}
              </p>

              <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ingrédients Requis :</h4>
              <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.5rem' }}>
                {selectedDishDetails.ingredients.map(ing => (
                  <li 
                    key={ing.ingredientId} 
                    style={{ 
                      fontSize: '0.85rem', 
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <span style={{ color: 'var(--accent)', fontWeight: 700 }}>•</span>
                    <span>{ing.quantity} {inventory.find(i => i.id === ing.ingredientId)?.unit || ''} de {getIngredientName(ing.ingredientId)}</span>
                  </li>
                ))}
              </ul>

              <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Procédé en Cuisine :</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {selectedDishDetails.steps.map((step, idx) => (
                  <div key={idx} style={{ 
                    display: 'flex', 
                    gap: '0.75rem', 
                    background: 'rgba(255,255,255,0.02)', 
                    padding: '0.6rem 0.8rem', 
                    borderRadius: 'var(--radius-sm)',
                    border: 'var(--glass-border)'
                  }}>
                    <span style={{ color: 'var(--accent)', fontWeight: 800, fontSize: '0.9rem' }}>{idx + 1}</span>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {step.instruction} {step.durationSeconds && <span style={{ color: 'var(--accent-light)', fontWeight: 600 }}>({step.durationSeconds}s)</span>}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer (Slide In) */}
      {cartOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(420px, 100vw)',
          background: 'rgba(18, 20, 32, 0.95)',
          backdropFilter: 'blur(20px)',
          borderLeft: 'var(--glass-border)',
          zIndex: 1100,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-10px 0 30px rgba(0,0,0,0.5)',
          animation: 'fadeIn 0.25s ease'
        }}>
          <div style={{ 
            padding: '1.5rem', 
            borderBottom: 'var(--glass-border)', 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center' 
          }}>
            <h2 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShoppingCart size={20} color="var(--accent)" />
              Mon Panier
            </h2>
            <button 
              onClick={onCloseCart}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.03)',
                border: 'var(--glass-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {cart.length === 0 ? (
              <div style={{ 
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center', 
                color: 'var(--text-muted)',
                gap: '1rem' 
              }}>
                <ShoppingCart size={48} />
                <span>Votre panier est vide</span>
                <button onClick={onCloseCart} className="btn-secondary" style={{ fontSize: '0.8rem' }}>Retourner au Menu</button>
              </div>
            ) : (
              <>
                {/* List of Cart Items */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {cart.map(item => {
                    const dish = dishes.find(d => d.id === item.dishId);
                    return (
                      <div 
                        key={item.dishId} 
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.75rem 1rem',
                          background: 'rgba(255,255,255,0.02)',
                          border: 'var(--glass-border)',
                          borderRadius: 'var(--radius-md)'
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '0.9rem', fontWeight: 700, display: 'block' }}>{item.name}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>{item.price.toFixed(2)} €</span>
                        </div>

                        {/* Adjust quantities */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-primary)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', border: 'var(--glass-border)' }}>
                          <button 
                            onClick={() => removeFromCart(item.dishId)}
                            style={{ padding: '0.15rem' }}
                          >
                            <Minus size={14} />
                          </button>
                          <span style={{ fontSize: '0.85rem', fontWeight: 800, minWidth: '18px', textAlign: 'center' }}>{item.quantity}</span>
                          <button 
                            onClick={() => dish && addToCart(dish)}
                            style={{ padding: '0.15rem' }}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Divider */}
                <hr style={{ border: 'none', borderTop: 'var(--glass-border)', margin: '0.5rem 0' }} />

                {/* Order Details Form */}
                <form onSubmit={handleCheckout} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label htmlFor="tableNumber">Numéro de Table</label>
                    <select 
                      id="tableNumber" 
                      value={tableNumber} 
                      onChange={(e) => setTableNumber(e.target.value)}
                    >
                      <option value="Table 1">Table 1 (Fenêtre)</option>
                      <option value="Table 2">Table 2</option>
                      <option value="Table 3">Table 3 (Salon)</option>
                      <option value="Table 4">Table 4</option>
                      <option value="Table 5">Table 5 (Terrasse)</option>
                      <option value="A Emporter">À Emporter (Click & Collect)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="customNotes">Notes Spéciales / Demandes de cuisson</label>
                    <textarea 
                      id="customNotes" 
                      rows={3} 
                      placeholder="Ex: Pas d'oignons, cuisson très saignante, sauce à part..." 
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      style={{ resize: 'none' }}
                    />
                  </div>

                  {/* Summary */}
                  <div style={{ 
                    background: 'rgba(255, 255, 255, 0.02)', 
                    padding: '1rem', 
                    borderRadius: 'var(--radius-md)', 
                    border: 'var(--glass-border)',
                    marginTop: '1rem' 
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      <span>Sous-total</span>
                      <span>{cartTotal.toFixed(2)} €</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                      <span>Frais de service (TVA incluse)</span>
                      <span>0.00 €</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>
                      <span>Total TTC</span>
                      <span style={{ color: 'var(--accent)' }}>{cartTotal.toFixed(2)} €</span>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn-primary" 
                    style={{ 
                      width: '100%', 
                      justifyContent: 'center', 
                      height: '46px', 
                      borderRadius: 'var(--radius-md)', 
                      fontSize: '0.95rem',
                      marginTop: '0.5rem' 
                    }}
                  >
                    Envoyer en Cuisine
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Success Notification Modal */}
      {orderSuccess && (
        <div style={{
          position: 'fixed',
          top: '2rem',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(16, 185, 129, 0.95)',
          backdropFilter: 'blur(8px)',
          color: '#fff',
          padding: '1rem 2rem',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 10px 25px rgba(16, 185, 129, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          zIndex: 2000,
          animation: 'fadeIn 0.3s ease-out'
        }}>
          <Check size={20} style={{ background: '#fff', color: 'var(--success)', borderRadius: '50%', padding: '2px' }} />
          <div>
            <strong style={{ display: 'block', fontSize: '0.9rem' }}>Commande envoyée au Chef !</strong>
            <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>ID: {orderSuccess} — Suivez la préparation sur la Console Cuisine.</span>
          </div>
        </div>
      )}
    </div>
  );
};
