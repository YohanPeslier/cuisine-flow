import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Order, Dish, Ingredient, OrderStatus, RecipeIngredient, CookingStep } from '../types';
import { 
  Play, Check, Flame, ChevronRight, RotateCcw, Plus, Trash2, 
  AlertTriangle, CheckSquare, PlusCircle, Layers, ClipboardList, Package, FilePlus, AlertCircle,
  BookOpen, Search, Eye, EyeOff, Clock, Coins, ChevronDown, ChevronUp
} from 'lucide-react';

export const KitchenConsole: React.FC = () => {
  const { 
    orders, dishes, inventory, updateOrderStatus, advanceOrderStep, 
    replenishIngredient, checkStockForDish, addDish, toggleDishAvailability, deleteDish 
  } = useApp();
  
  const [activeTab, setActiveTab] = useState<'queue' | 'prep' | 'recipes' | 'stock' | 'create'>('queue');
  const [selectedOrderForPrep, setSelectedOrderForPrep] = useState<string | null>(null);

  // Timer States for active cooking step
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [timerDuration, setTimerDuration] = useState<number>(0);
  const timerIntervalRef = useRef<any>(null);

  // Web Audio Synth for premium kitchen timer sound
  const playAlertSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playBeep = (delay: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + delay); // A5 note
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime + delay);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + duration);
        osc.start(audioCtx.currentTime + delay);
        osc.stop(audioCtx.currentTime + delay + duration);
      };
      
      // Play 3 high beeps
      playBeep(0, 0.15);
      playBeep(0.2, 0.15);
      playBeep(0.4, 0.25);
    } catch (e) {
      console.warn("Could not play sound due to browser audio restrictions:", e);
    }
  };

  // Find oldest preparing order if none selected
  const activePreparingOrders = orders.filter(o => o.status === 'preparing');
  const activePrepOrder = orders.find(o => o.id === selectedOrderForPrep) || activePreparingOrders[0];

  useEffect(() => {
    if (activePrepOrder && !selectedOrderForPrep) {
      setSelectedOrderForPrep(activePrepOrder.id);
    }
  }, [activePrepOrder, selectedOrderForPrep]);

  // Set up timer whenever active prep order or its current step changes
  useEffect(() => {
    if (activePrepOrder) {
      // Find the dish and its step
      const itemsInOrder = activePrepOrder.items;
      // We will track the steps for the first dish in order (or composite)
      const primaryItem = itemsInOrder[0];
      const dish = dishes.find(d => d.id === primaryItem.dishId);
      const stepIndex = activePrepOrder.currentStepIndex ?? 0;
      
      if (dish && dish.steps[stepIndex]) {
        const step = dish.steps[stepIndex];
        if (step.durationSeconds) {
          setTimerSeconds(step.durationSeconds);
          setTimerDuration(step.durationSeconds);
          setTimerActive(false);
          // Clean previous interval
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          return;
        }
      }
    }
    setTimerSeconds(0);
    setTimerActive(false);
  }, [activePrepOrder, activePrepOrder?.currentStepIndex, dishes]);

  // Timer loop
  useEffect(() => {
    if (timerActive && timerSeconds > 0) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds(prev => {
          if (prev <= 1) {
            setTimerActive(false);
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            playAlertSound();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerActive, timerSeconds]);

  // ----------------------------------------------------
  // SUB-TAB 1: KANBAN ORDER QUEUE
  // ----------------------------------------------------
  const renderOrderQueue = () => {
    const columns: { status: OrderStatus; label: string; color: string; desc: string }[] = [
      { status: 'pending', label: 'En Attente', color: 'var(--warning)', desc: 'Commandes reçues' },
      { status: 'preparing', label: 'En Préparation', color: 'var(--info)', desc: 'Chef aux fourneaux' },
      { status: 'ready', label: 'Prêt à Servir', color: 'var(--success)', desc: 'Passer au comptoir' },
      { status: 'completed', label: 'Complété', color: 'var(--text-muted)', desc: 'Tables servies' },
    ];

    return (
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '1.5rem',
        alignItems: 'start',
        marginTop: '1rem'
      }}>
        {columns.map(col => {
          const colOrders = orders.filter(o => o.status === col.status);

          return (
            <div key={col.status} className="glass-panel" style={{
              padding: '1.25rem',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(18, 20, 32, 0.4)',
              minHeight: '60vh'
            }}>
              {/* Header column */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: col.color }} />
                  {col.label}
                </h3>
                <span className="badge" style={{
                  background: 'rgba(255,255,255,0.05)',
                  color: 'var(--text-secondary)'
                }}>{colOrders.length}</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{col.desc}</p>

              {/* Cards List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {colOrders.length === 0 ? (
                  <div style={{
                    padding: '2rem 1rem',
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    fontSize: '0.8rem',
                    border: '1px dashed rgba(255,255,255,0.04)',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    Aucune commande
                  </div>
                ) : (
                  colOrders.map(order => {
                    // Check stock levels dynamically
                    const hasStockWarnings = order.items.some(item => !checkStockForDish(item.dishId, item.quantity).available);
                    
                    return (
                      <div 
                        key={order.id} 
                        className="glass-panel"
                        style={{
                          padding: '1rem',
                          background: order.status === 'preparing' ? 'rgba(59, 130, 246, 0.05)' : 'var(--bg-tertiary)',
                          borderLeft: `4px solid ${col.color}`,
                          boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                          <div>
                            <strong style={{ fontSize: '0.9rem', color: '#fff', display: 'block' }}>{order.id}</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {new Date(order.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <span style={{
                            background: 'rgba(255, 107, 61, 0.1)',
                            color: 'var(--accent)',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.5rem',
                            borderRadius: 'var(--radius-sm)'
                          }}>{order.tableNumber}</span>
                        </div>

                        {/* Items */}
                        <ul style={{ listStyle: 'none', padding: 0, marginBottom: '0.75rem' }}>
                          {order.items.map((item, idx) => (
                            <li key={idx} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                              <span>{item.quantity}x {item.name}</span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{(item.price * item.quantity).toFixed(2)}€</span>
                            </li>
                          ))}
                        </ul>

                        {/* Custom notes */}
                        {order.customNotes && (
                          <div style={{
                            background: 'rgba(245, 158, 11, 0.05)',
                            border: '1px solid rgba(245, 158, 11, 0.15)',
                            padding: '0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.75rem',
                            color: 'var(--warning)',
                            marginBottom: '0.75rem',
                            display: 'flex',
                            gap: '0.35rem',
                            alignItems: 'flex-start'
                          }}>
                            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
                            <span><strong>Note:</strong> {order.customNotes}</span>
                          </div>
                        )}

                        {/* Warnings if ingredients missing (Pending only) */}
                        {order.status === 'pending' && hasStockWarnings && (
                          <div style={{
                            background: 'var(--danger-bg)',
                            color: 'var(--danger)',
                            border: '1px solid rgba(239, 68, 68, 0.15)',
                            padding: '0.4rem 0.6rem',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            marginBottom: '0.75rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}>
                            <AlertCircle size={12} />
                            Ingrédients insuffisants !
                          </div>
                        )}

                        {/* Action buttons */}
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                          {order.status === 'pending' && (
                            <button
                              onClick={() => {
                                updateOrderStatus(order.id, 'preparing');
                                setSelectedOrderForPrep(order.id);
                                setActiveTab('prep');
                              }}
                              className="btn-primary"
                              style={{ width: '100%', padding: '0.45rem', fontSize: '0.75rem', borderRadius: 'var(--radius-sm)', justifyContent: 'center' }}
                            >
                              <Flame size={12} />
                              Cuisiner
                            </button>
                          )}

                          {order.status === 'preparing' && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedOrderForPrep(order.id);
                                  setActiveTab('prep');
                                }}
                                className="btn-secondary"
                                style={{ flex: 1, padding: '0.45rem', fontSize: '0.75rem', borderRadius: 'var(--radius-sm)', justifyContent: 'center' }}
                              >
                                Suivre
                              </button>
                              <button
                                onClick={() => updateOrderStatus(order.id, 'ready')}
                                className="btn-primary"
                                style={{ flex: 1, padding: '0.45rem', fontSize: '0.75rem', borderRadius: 'var(--radius-sm)', justifyContent: 'center', background: 'var(--success)' }}
                              >
                                <Check size={12} />
                                Prêt
                              </button>
                            </>
                          )}

                          {order.status === 'ready' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'completed')}
                              className="btn-primary"
                              style={{ width: '100%', padding: '0.45rem', fontSize: '0.75rem', borderRadius: 'var(--radius-sm)', justifyContent: 'center', background: 'var(--success)' }}
                            >
                              <Check size={12} />
                              Servir Table
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // ----------------------------------------------------
  // SUB-TAB 2: ACTIVE PREPARATION GUIDE
  // ----------------------------------------------------
  const renderPreparationGuide = () => {
    if (!activePrepOrder) {
      return (
        <div className="glass-panel" style={{
          padding: '4rem 2rem',
          textAlign: 'center',
          color: 'var(--text-muted)',
          marginTop: '1rem',
          borderRadius: 'var(--radius-lg)'
        }}>
          <ClipboardList size={48} style={{ marginBottom: '1rem', color: 'var(--text-muted)' }} />
          <h3>Aucune préparation en cours</h3>
          <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>Sélectionnez un plat ou commencez à cuisiner une commande depuis l'onglet tableau.</p>
          <button onClick={() => setActiveTab('queue')} className="btn-primary" style={{ marginTop: '1.5rem', fontSize: '0.85rem' }}>Voir le Tableau</button>
        </div>
      );
    }

    // Find current items
    const primaryItem = activePrepOrder.items[0];
    const dish = dishes.find(d => d.id === primaryItem.dishId);
    
    if (!dish) return null;

    const currentStepIndex = activePrepOrder.currentStepIndex ?? 0;
    const currentStep = dish.steps[currentStepIndex];
    const progressPercent = ((currentStepIndex + 1) / dish.steps.length) * 100;

    // Timer helpers
    const formatTime = (secs: number) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    return (
      <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Selector for other preparing orders */}
        {activePreparingOrders.length > 1 && (
          <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
            {activePreparingOrders.map(o => (
              <button
                key={o.id}
                onClick={() => setSelectedOrderForPrep(o.id)}
                className="glass-panel"
                style={{
                  padding: '0.5rem 1rem',
                  fontSize: '0.75rem',
                  background: selectedOrderForPrep === o.id ? 'var(--accent-gradient)' : 'var(--bg-tertiary)',
                  color: selectedOrderForPrep === o.id ? '#fff' : 'var(--text-secondary)',
                  border: 'var(--glass-border)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                {o.id} ({o.tableNumber})
              </button>
            ))}
          </div>
        )}

        {/* Dynamic Split Layout */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 1.2fr) minmax(320px, 1.8fr)',
          gap: '1.5rem',
          alignItems: 'stretch'
        }}>
          
          {/* Left panel: Recipe Steps Progress list */}
          <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <span className="badge badge-preparing" style={{ marginBottom: '0.5rem' }}>PRÉPARATION ACTIVE</span>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>{dish.name}</h2>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                <span>ID: {activePrepOrder.id} — {activePrepOrder.tableNumber}</span>
                <span>Portions: {primaryItem.quantity}</span>
              </div>

              {/* Progress Bar */}
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', marginTop: '1rem', overflow: 'hidden' }}>
                <div style={{ width: `${progressPercent}%`, height: '100%', background: 'var(--accent-gradient)', borderRadius: '3px', transition: 'width 0.3s ease' }} />
              </div>
            </div>

            {/* Steps Checklist */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1, overflowY: 'auto' }}>
              {dish.steps.map((step, idx) => {
                const isCompleted = idx < currentStepIndex;
                const isActive = idx === currentStepIndex;

                return (
                  <div 
                    key={idx}
                    onClick={() => {
                      // Allow clicking to jump to steps (optional preview)
                    }}
                    style={{
                      display: 'flex',
                      gap: '0.75rem',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      background: isActive 
                        ? 'rgba(255, 107, 61, 0.08)' 
                        : isCompleted 
                        ? 'rgba(16, 185, 129, 0.03)' 
                        : 'rgba(255,255,255,0.01)',
                      border: isActive 
                        ? '1px solid rgba(255, 107, 61, 0.25)' 
                        : isCompleted 
                        ? '1px solid rgba(16, 185, 129, 0.15)' 
                        : '1px solid rgba(255,255,255,0.03)',
                      alignItems: 'center',
                      opacity: isActive || isCompleted ? 1 : 0.6,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: isCompleted ? 'var(--success)' : isActive ? 'var(--accent)' : 'transparent',
                      color: isCompleted || isActive ? '#fff' : 'var(--text-muted)',
                      border: isCompleted || isActive ? 'none' : '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      flexShrink: 0
                    }}>
                      {isCompleted ? <Check size={12} /> : idx + 1}
                    </div>

                    <p style={{ 
                      fontSize: '0.8rem', 
                      color: isActive ? '#fff' : isCompleted ? 'var(--text-muted)' : 'var(--text-secondary)',
                      textDecoration: isCompleted ? 'line-through' : 'none',
                      lineHeight: '1.4'
                    }}>
                      {step.instruction}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right panel: Active Step Details & Timer */}
          <div className="glass-panel" style={{ padding: '2rem', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', minHeight: '400px' }}>
            
            {/* Step instruction marquee */}
            <span style={{
              fontSize: '0.75rem',
              color: 'var(--accent-light)',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              marginBottom: '1rem'
            }}>Étape active {currentStepIndex + 1} sur {dish.steps.length}</span>
            
            <h3 style={{ 
              fontSize: '1.4rem', 
              fontWeight: 700, 
              lineHeight: 1.4, 
              maxWidth: '450px', 
              marginBottom: '2rem',
              color: '#fff'
            }}>
              "{currentStep.instruction}"
            </h3>

            {/* Circular / Large Digital Countdown Timer */}
            {currentStep.durationSeconds ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
                <div style={{
                  width: '180px',
                  height: '180px',
                  borderRadius: '50%',
                  border: '8px solid rgba(255,255,255,0.03)',
                  borderTopColor: timerSeconds > 0 ? 'var(--accent)' : 'var(--success)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(0,0,0,0.2)',
                  position: 'relative',
                  boxShadow: timerSeconds === 0 ? '0 0 25px rgba(16, 185, 129, 0.3)' : 'none',
                  animation: timerSeconds === 0 ? 'pulse-glow 1.5s infinite' : 'none'
                }}>
                  {timerSeconds > 0 ? (
                    <>
                      <span style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', fontWeight: 800, color: '#fff' }}>
                        {formatTime(timerSeconds)}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: '-4px' }}>
                        Restant
                      </span>
                    </>
                  ) : (
                    <>
                      <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--success)' }}>
                        Étape Terminée
                      </span>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: '4px' }}>
                        Procéder
                      </span>
                    </>
                  )}
                </div>

                {/* Timer Controls */}
                {timerSeconds > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
                    <button
                      onClick={() => setTimerActive(!timerActive)}
                      className="btn-secondary"
                      style={{
                        padding: '0.45rem 1.25rem',
                        fontSize: '0.8rem',
                        background: timerActive ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        color: timerActive ? 'var(--danger)' : 'var(--success)',
                        border: timerActive ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)'
                      }}
                    >
                      {timerActive ? 'Pause' : 'Démarrer'}
                    </button>
                    <button
                      onClick={() => {
                        setTimerActive(false);
                        setTimerSeconds(timerDuration);
                      }}
                      className="btn-secondary"
                      style={{ padding: '0.45rem 0.75rem' }}
                      title="Réinitialiser"
                    >
                      <RotateCcw size={14} />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{
                padding: '2rem',
                border: '1px dashed var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                color: 'var(--text-muted)',
                fontSize: '0.85rem',
                marginBottom: '2rem'
              }}>
                Cette étape ne requiert pas de minuteur de cuisson.
              </div>
            )}

            {/* Advance Checklist actions */}
            <div style={{ marginTop: 'auto', display: 'flex', gap: '1rem', width: '100%', maxWidth: '350px' }}>
              <button
                onClick={() => advanceOrderStep(activePrepOrder.id)}
                className="btn-primary"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  fontSize: '0.95rem',
                  height: '46px',
                  background: currentStepIndex === dish.steps.length - 1 ? 'var(--success)' : 'var(--accent-gradient)'
                }}
              >
                <span>{currentStepIndex === dish.steps.length - 1 ? 'Finaliser la Recette' : 'Étape Suivante'}</span>
                <ChevronRight size={18} />
              </button>
            </div>

          </div>

        </div>

      </div>
    );
  };

  // renderInventoryManager is refactored below as a standalone component

  // renderRecipeCreator is refactored below as a standalone component

  // renderRecipesCatalog is refactored below as a standalone component

  return (
    <div className="container animate-fade" style={{ paddingBottom: '5rem' }}>
      
      {/* Dashboard Submenu Header Tabs */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: 'var(--glass-border)',
        paddingBottom: '1rem',
        marginBottom: '2rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'var(--font-display)' }}>
            <Layers color="var(--accent)" />
            Console Cuisine
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Outil complet de gestion de brigade, de fiches techniques et de stocks.</p>
        </div>

        {/* Tab Controls */}
        <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.02)', padding: '4px', borderRadius: 'var(--radius-md)', border: 'var(--glass-border)' }}>
          <button
            onClick={() => setActiveTab('queue')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              background: activeTab === 'queue' ? 'var(--bg-tertiary)' : 'transparent',
              color: activeTab === 'queue' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            <ClipboardList size={14} style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
            Tableau
          </button>
          
          <button
            onClick={() => setActiveTab('prep')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              background: activeTab === 'prep' ? 'var(--bg-tertiary)' : 'transparent',
              color: activeTab === 'prep' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            <Flame size={14} style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
            Préparation Active
          </button>

          <button
            onClick={() => setActiveTab('recipes')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              background: activeTab === 'recipes' ? 'var(--bg-tertiary)' : 'transparent',
              color: activeTab === 'recipes' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            <BookOpen size={14} style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
            Fiches Recettes
          </button>
          
          <button
            onClick={() => setActiveTab('stock')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              background: activeTab === 'stock' ? 'var(--bg-tertiary)' : 'transparent',
              color: activeTab === 'stock' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            <Package size={14} style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
            Stocks
          </button>

          <button
            onClick={() => setActiveTab('create')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              background: activeTab === 'create' ? 'var(--bg-tertiary)' : 'transparent',
              color: activeTab === 'create' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            <PlusCircle size={14} style={{ marginRight: '0.35rem', verticalAlign: 'middle' }} />
            Créer Recette
          </button>
        </div>
      </div>

      {/* Render active Sub-tab component */}
      {activeTab === 'queue' && renderOrderQueue()}
      {activeTab === 'prep' && renderPreparationGuide()}
      {activeTab === 'recipes' && <RecipesCatalog />}
      {activeTab === 'stock' && <InventoryManager />}
      {activeTab === 'create' && <RecipeCreator onSuccess={() => setActiveTab('queue')} />}

    </div>
  );
};

// ============================================================================
// STANDALONE SUB-COMPONENTS TO ELIMINATE RULES OF HOOKS VIOLATIONS
// ============================================================================

const InventoryManager: React.FC = () => {
  const { inventory, replenishIngredient } = useApp();
  const categories = [
    { id: 'all', label: 'Tous' },
    { id: 'légumes', label: 'Légumes / Fruits' },
    { id: 'viandes', label: 'Viandes' },
    { id: 'poissons', label: 'Poissons' },
    { id: 'produits laitiers', label: 'Crèmerie' },
    { id: 'épicerie', label: 'Épicerie Sec' },
  ];

  const [selectedIngCat, setSelectedIngCat] = useState<string>('all');
  const [replenishAmounts, setReplenishAmounts] = useState<Record<string, string>>({});

  const filteredInventory = selectedIngCat === 'all'
    ? inventory
    : inventory.filter(i => i.category === selectedIngCat);

  const handleReplenish = (id: string, defAmt: number) => {
    const customAmt = parseFloat(replenishAmounts[id]);
    const addQty = !isNaN(customAmt) ? customAmt : defAmt;
    
    replenishIngredient(id, addQty);
    
    // Clear input
    setReplenishAmounts(prev => ({ ...prev, [id]: '' }));
  };

  return (
    <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Category Filters */}
      <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedIngCat(cat.id)}
            className="glass-panel"
            style={{
              padding: '0.45rem 1rem',
              fontSize: '0.8rem',
              background: selectedIngCat === cat.id ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.02)',
              color: selectedIngCat === cat.id ? '#fff' : 'var(--text-secondary)',
              border: 'var(--glass-border)',
              borderRadius: 'var(--radius-sm)'
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Inventory List table */}
      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          textAlign: 'left',
          fontSize: '0.85rem'
        }}>
          <thead>
            <tr style={{
              background: 'rgba(255,255,255,0.02)',
              borderBottom: 'var(--glass-border)',
              color: 'var(--text-secondary)'
            }}>
              <th style={{ padding: '1rem 1.5rem' }}>Ingrédient</th>
              <th style={{ padding: '1rem' }}>Catégorie</th>
              <th style={{ padding: '1rem' }}>Niveau de Stock</th>
              <th style={{ padding: '1rem' }}>État</th>
              <th style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>Restockage Rapide</th>
            </tr>
          </thead>
          <tbody>
            {filteredInventory.map(ing => {
              const isLow = ing.stockLevel <= ing.minStockLimit;
              
              return (
                <tr key={ing.id} style={{
                  borderBottom: 'var(--glass-border)',
                  background: isLow ? 'rgba(239, 68, 68, 0.02)' : 'transparent',
                  transition: 'background 0.2s'
                }}>
                  <td style={{ padding: '1rem 1.5rem', fontWeight: 600, color: '#fff' }}>{ing.name}</td>
                  <td style={{ padding: '1rem', textTransform: 'capitalize', color: 'var(--text-muted)' }}>{ing.category}</td>
                  <td style={{ padding: '1rem' }}>
                    <strong style={{
                      fontSize: '0.95rem',
                      color: isLow ? 'var(--danger)' : 'var(--text-primary)'
                    }}>{ing.stockLevel}</strong> {ing.unit}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    {isLow ? (
                      <span className="badge badge-pending" style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.1)' }}>
                        Stock Faible
                      </span>
                    ) : (
                      <span className="badge badge-ready">
                        OK
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                      <input
                        type="number"
                        placeholder="Qte"
                        value={replenishAmounts[ing.id] || ''}
                        onChange={(e) => setReplenishAmounts(prev => ({ ...prev, [ing.id]: e.target.value }))}
                        style={{
                          width: '70px',
                          padding: '0.35rem 0.5rem',
                          fontSize: '0.8rem',
                          textAlign: 'center'
                        }}
                      />
                      <button
                        onClick={() => handleReplenish(ing.id, ing.unit === 'pièces' ? 10 : 2)}
                        className="btn-secondary"
                        style={{
                          padding: '0.35rem 0.75rem',
                          fontSize: '0.75rem',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <Plus size={12} />
                        Ajouter
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const RecipeCreator: React.FC<{ onSuccess: () => void }> = ({ onSuccess }) => {
  const { inventory, addDish } = useApp();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<'entrées' | 'plats' | 'desserts'>('plats');
  const [prepTime, setPrepTime] = useState('15');
  const [image, setImage] = useState('🍽️');
  const [description, setDescription] = useState('');

  // Selected recipe ingredients
  const [reqIngredients, setReqIngredients] = useState<{ ingredientId: string; quantity: string }[]>([
    { ingredientId: inventory[0]?.id || '', quantity: '1' }
  ]);

  // Cooking steps inputs
  const [recipeSteps, setRecipeSteps] = useState<{ instruction: string; duration: string }[]>([
    { instruction: 'Laver et parer tous les ingrédients.', duration: '10' }
  ]);

  const handleAddIngredientRow = () => {
    setReqIngredients(prev => [...prev, { ingredientId: inventory[0]?.id || '', quantity: '1' }]);
  };

  const handleRemoveIngredientRow = (idx: number) => {
    setReqIngredients(prev => prev.filter((_, i) => i !== idx));
  };

  const handleIngredientChange = (idx: number, field: string, val: string) => {
    setReqIngredients(prev => prev.map((row, i) => {
      if (i !== idx) return row;
      return { ...row, [field]: val };
    }));
  };

  const handleAddStepRow = () => {
    setRecipeSteps(prev => [...prev, { instruction: '', duration: '10' }]);
  };

  const handleRemoveStepRow = (idx: number) => {
    setRecipeSteps(prev => prev.filter((_, i) => i !== idx));
  };

  const handleStepChange = (idx: number, field: string, val: string) => {
    setRecipeSteps(prev => prev.map((row, i) => {
      if (i !== idx) return row;
      return { ...row, [field]: val };
    }));
  };

  const handleSubmitRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !description) {
      alert('Veuillez remplir tous les champs principaux.');
      return;
    }

    // Convert quantities
    const parsedIngredients: RecipeIngredient[] = reqIngredients.map(ing => ({
      ingredientId: ing.ingredientId,
      quantity: parseFloat(ing.quantity) || 1
    }));

    const parsedSteps: CookingStep[] = recipeSteps.map(step => ({
      instruction: step.instruction,
      durationSeconds: step.duration ? parseInt(step.duration) : undefined
    }));

    const newDish: Dish = {
      id: name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      name,
      description,
      price: parseFloat(price) || 9.90,
      category,
      prepTimeMinutes: parseInt(prepTime) || 15,
      image,
      ingredients: parsedIngredients,
      steps: parsedSteps,
      available: true
    };

    addDish(newDish);

    // Reset Form & Show Success Alert
    setName('');
    setPrice('');
    setDescription('');
    setReqIngredients([{ ingredientId: inventory[0]?.id || '', quantity: '1' }]);
    setRecipeSteps([{ instruction: 'Laver et parer tous les ingrédients.', duration: '10' }]);
    
    alert(`La recette pour "${name}" a été intégrée avec succès au catalogue client !`);
    onSuccess();
  };

  return (
    <form onSubmit={handleSubmitRecipe} className="glass-panel" style={{
      marginTop: '1rem',
      padding: '2.5rem',
      borderRadius: 'var(--radius-lg)',
      maxWidth: '800px',
      marginInline: 'auto'
    }}>
      <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <FilePlus size={22} color="var(--accent)" />
        Créer une Nouvelle Recette
      </h2>

      {/* 1. Basic Metadata */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <label>Nom du Plat</label>
          <input type="text" placeholder="Ex: Ris de veau braisé..." value={name} onChange={e => setName(e.target.value)} required />
        </div>
        <div>
          <label>Prix (€)</label>
          <input type="number" step="0.01" placeholder="Ex: 24.50" value={price} onChange={e => setPrice(e.target.value)} required />
        </div>
        <div>
          <label>Catégorie</label>
          <select value={category} onChange={e => setCategory(e.target.value as any)}>
            <option value="entrées">Entrée</option>
            <option value="plats">Plat Principal</option>
            <option value="desserts">Dessert</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <label>Temps de Préparation (min)</label>
          <input type="number" placeholder="Ex: 15" value={prepTime} onChange={e => setPrepTime(e.target.value)} required />
        </div>
        <div>
          <label>Icône Plat (Emoji)</label>
          <select value={image} onChange={e => setImage(e.target.value)}>
            <option value="🍽️">🍽️ Assiette standard</option>
            <option value="🥩">🥩 Viande Rouge</option>
            <option value="🐟">🐟 Poisson</option>
            <option value="🦆">🦆 Canard / Volaille</option>
            <option value="🍄">🍄 Cèpes / Champignons</option>
            <option value="🥗">🥗 Salade / Veggie</option>
            <option value="🍮">🍮 Dessert Crème</option>
            <option value="🍫">🍫 Chocolat / Fondant</option>
            <option value="🍕">🍕 Pizza / Pâte</option>
          </select>
        </div>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <label>Description Menu (Client)</label>
        <textarea rows={2} placeholder="Saisissez la description gastronomique pour la boutique..." value={description} onChange={e => setDescription(e.target.value)} required />
      </div>

      <hr style={{ border: 'none', borderTop: 'var(--glass-border)', margin: '2rem 0' }} />

      {/* 2. Ingredients Mapping */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h4 style={{ fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ingrédients de la Recette</h4>
          <button type="button" onClick={handleAddIngredientRow} className="btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
            <Plus size={12} /> Ingrédient
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {reqIngredients.map((row, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <select 
                value={row.ingredientId} 
                onChange={e => handleIngredientChange(idx, 'ingredientId', e.target.value)}
                style={{ flex: 2 }}
              >
                {inventory.map(ing => (
                  <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>
                ))}
              </select>

              <input
                type="number"
                step="0.01"
                placeholder="Qté"
                value={row.quantity}
                onChange={e => handleIngredientChange(idx, 'quantity', e.target.value)}
                style={{ flex: 1 }}
                required
              />

              {reqIngredients.length > 1 && (
                <button type="button" onClick={() => handleRemoveIngredientRow(idx)} style={{ color: 'var(--danger)', padding: '0.5rem' }}>
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <hr style={{ border: 'none', borderTop: 'var(--glass-border)', margin: '2rem 0' }} />

      {/* 3. Preparation Steps mapping */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h4 style={{ fontSize: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Procédés de Préparation & Minuteurs</h4>
          <button type="button" onClick={handleAddStepRow} className="btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
            <Plus size={12} /> Étape
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {recipeSteps.map((row, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent)', width: '15px' }}>{idx + 1}</span>
              
              <input
                type="text"
                placeholder="Action du chef... (ex: Cuire à feu doux...)"
                value={row.instruction}
                onChange={e => handleStepChange(idx, 'instruction', e.target.value)}
                style={{ flex: 3 }}
                required
              />

              <input
                type="number"
                placeholder="Minuteur (sec)"
                value={row.duration}
                onChange={e => handleStepChange(idx, 'duration', e.target.value)}
                style={{ flex: 1 }}
                title="Temps requis pour la cuisson de l'étape en secondes (optionnel)"
              />

              {recipeSteps.length > 1 && (
                <button type="button" onClick={() => handleRemoveStepRow(idx)} style={{ color: 'var(--danger)', padding: '0.5rem' }}>
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', height: '48px', fontSize: '1rem' }}>
        Créer et Enregistrer la Recette
      </button>
    </form>
  );
};

const RecipesCatalog: React.FC = () => {
  const { dishes, inventory, checkStockForDish, toggleDishAvailability, deleteDish } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<'all' | 'entrées' | 'plats' | 'desserts'>('all');
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(null);

  const filteredDishes = dishes.filter(dish => {
    const matchesCategory = selectedCat === 'all' || dish.category === selectedCat;
    const matchesSearch = dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dish.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleDelete = (dishId: string, dishName: string) => {
    if (window.confirm(`Voulez-vous vraiment supprimer la recette "${dishName}" définitivement ?`)) {
      deleteDish(dishId);
    }
  };

  return (
    <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Filters and Search Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        flexWrap: 'wrap'
      }}>
        {/* Categories */}
        <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
          {['all', 'entrées', 'plats', 'desserts'].map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat as any)}
              className="glass-panel"
              style={{
                padding: '0.45rem 1rem',
                fontSize: '0.8rem',
                background: selectedCat === cat ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.02)',
                color: selectedCat === cat ? '#fff' : 'var(--text-secondary)',
                border: 'var(--glass-border)',
                borderRadius: 'var(--radius-sm)',
                textTransform: 'capitalize'
              }}
            >
              {cat === 'all' ? 'Tous les Plats' : cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          background: 'rgba(255, 255, 255, 0.02)',
          border: 'var(--glass-border)',
          borderRadius: 'var(--radius-md)',
          padding: '0.45rem 1rem',
          minWidth: '280px',
          flex: '1',
          maxWidth: '400px'
        }}>
          <Search size={14} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Rechercher une recette..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              outline: 'none',
              fontSize: '0.8rem',
              width: '100%'
            }}
          />
        </div>
      </div>

      {/* Recipes Grid */}
      {filteredDishes.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', borderRadius: 'var(--radius-lg)' }}>
          <AlertCircle size={32} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Aucune recette trouvée correspondant à vos critères.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '1.5rem'
        }}>
          {filteredDishes.map(dish => {
            const isExpanded = expandedRecipeId === dish.id;
            
            // Count how many ingredients are in sufficient stock
            const stockCheck = checkStockForDish(dish.id, 1);

            return (
              <div key={dish.id} className="glass-panel card-hover" style={{
                padding: '1.5rem',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                background: isExpanded ? 'rgba(25, 27, 44, 0.6)' : 'rgba(18, 20, 32, 0.35)',
                border: isExpanded ? '1px solid rgba(255, 107, 61, 0.3)' : 'var(--glass-border)',
                transition: 'all 0.3s ease'
              }}>
                {/* Card Header */}
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.02)',
                    border: 'var(--glass-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.8rem',
                    boxShadow: 'inset 0 0 10px rgba(255,255,255,0.05)'
                  }}>
                    {dish.image}
                  </div>
                  <div style={{ flex: 1 }}>
                    <span className="badge" style={{
                      background: dish.category === 'entrées' ? 'rgba(56, 189, 248, 0.1)' : dish.category === 'plats' ? 'rgba(251, 146, 60, 0.1)' : 'rgba(232, 121, 249, 0.1)',
                      color: dish.category === 'entrées' ? '#38bdf8' : dish.category === 'plats' ? '#fb923c' : '#e879f9',
                      fontSize: '0.65rem',
                      textTransform: 'uppercase',
                      fontWeight: 700,
                      border: 'none',
                      marginBottom: '0.25rem'
                    }}>
                      {dish.category}
                    </span>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#fff' }}>{dish.name}</h3>
                  </div>
                </div>

                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.75rem', marginBottom: '1rem', flex: 1, lineBreak: 'normal' }}>
                  {dish.description}
                </p>

                {/* Core Metrics */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '0.5rem',
                  padding: '0.75rem',
                  background: 'rgba(0,0,0,0.15)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.75rem',
                  textAlign: 'center',
                  marginBottom: '1rem'
                }}>
                  <div>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                      <Coins size={12} /> Prix
                    </div>
                    <strong style={{ color: 'var(--accent)' }}>{dish.price.toFixed(2)} €</strong>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                      <Clock size={12} /> Prép.
                    </div>
                    <strong style={{ color: '#fff' }}>{dish.prepTimeMinutes} min</strong>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                      <Layers size={12} /> Tech.
                    </div>
                    <strong style={{ color: '#fff' }}>{dish.ingredients.length} ing. | {dish.steps.length} ét.</strong>
                  </div>
                </div>

                {/* Live Storefront Toggle Switch */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255,255,255,0.02)',
                  border: 'var(--glass-border)',
                  marginBottom: '1rem'
                }}>
                  <span style={{
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontWeight: 600,
                    color: dish.available ? 'var(--success)' : 'var(--text-muted)'
                  }}>
                    <span style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: dish.available ? 'var(--success)' : 'var(--text-muted)',
                      boxShadow: dish.available ? '0 0 8px var(--success)' : 'none'
                    }} />
                    {dish.available ? 'En Vente en Salle' : 'Rupture / Masqué'}
                  </span>
                  <label className="switch" style={{
                    position: 'relative',
                    display: 'inline-block',
                    width: '34px',
                    height: '18px',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="checkbox"
                      checked={dish.available}
                      onChange={() => toggleDishAvailability(dish.id)}
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <span className="slider" style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: dish.available ? 'var(--success)' : 'rgba(255,255,255,0.1)',
                      transition: '.3s ease',
                      borderRadius: '18px'
                    }}>
                      <span style={{
                        position: 'absolute',
                        content: '""',
                        height: '12px',
                        width: '12px',
                        left: dish.available ? '19px' : '3px',
                        bottom: '3px',
                        backgroundColor: 'white',
                        transition: '.3s ease',
                        borderRadius: '50%'
                      }} />
                    </span>
                  </label>
                </div>

                {/* Expand and Delete buttons */}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                  <button
                    onClick={() => setExpandedRecipeId(isExpanded ? null : dish.id)}
                    className={isExpanded ? "btn-primary" : "btn-secondary"}
                    style={{
                      flex: 1,
                      padding: '0.45rem',
                      fontSize: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    {isExpanded ? (
                      <>
                        Fermer Fiche <ChevronUp size={12} />
                      </>
                    ) : (
                      <>
                        Voir Fiche Technique <ChevronDown size={12} />
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(dish.id, dish.name)}
                    className="btn-secondary"
                    style={{
                      padding: '0.45rem',
                      color: 'var(--danger)',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      background: 'rgba(239, 68, 68, 0.02)'
                    }}
                    title="Supprimer la recette"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Expanded Sheet Section */}
                {isExpanded && (
                  <div className="animate-fade" style={{
                    marginTop: '1rem',
                    paddingTop: '1rem',
                    borderTop: 'var(--glass-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem'
                  }}>
                    {/* Ingredients Sub-section */}
                    <div>
                      <h4 style={{ fontSize: '0.8rem', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Package size={12} /> Ingrédients Requis (1 portion)
                      </h4>
                      
                      {!stockCheck.available && (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.7rem',
                          color: 'var(--danger)',
                          background: 'rgba(239,68,68,0.05)',
                          padding: '0.35rem 0.5rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid rgba(239,68,68,0.1)',
                          marginBottom: '0.5rem'
                        }}>
                          <AlertTriangle size={12} />
                          Stocks critiques pour la préparation !
                        </div>
                      )}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        {dish.ingredients.map(req => {
                          const ing = inventory.find(i => i.id === req.ingredientId);
                          const hasSufficientStock = ing && ing.stockLevel >= req.quantity;
                          
                          return (
                            <div key={req.ingredientId} style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: '0.75rem',
                              padding: '0.25rem 0.5rem',
                              background: 'rgba(255,255,255,0.01)',
                              borderRadius: '4px'
                            }}>
                              <span style={{ color: '#fff', fontWeight: 500 }}>{ing ? ing.name : req.ingredientId}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>{req.quantity} {ing?.unit || ''}</span>
                                <span style={{
                                  fontSize: '0.7rem',
                                  color: hasSufficientStock ? 'var(--success)' : 'var(--danger)',
                                  fontWeight: 600
                                }}>
                                  ({ing ? `${ing.stockLevel} ${ing.unit} en stock` : 'absent'})
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Steps Sub-section */}
                    <div>
                      <h4 style={{ fontSize: '0.8rem', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Flame size={12} /> Procédure & Minuteurs
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {dish.steps.map((step, idx) => (
                          <div key={idx} style={{
                            display: 'flex',
                            gap: '0.5rem',
                            fontSize: '0.75rem',
                            alignItems: 'flex-start',
                            background: 'rgba(255,255,255,0.01)',
                            padding: '0.4rem 0.5rem',
                            borderRadius: '4px',
                            borderLeft: '2px solid var(--accent)'
                          }}>
                            <span style={{
                              fontWeight: 700,
                              color: 'var(--accent)',
                              background: 'rgba(255, 107, 61, 0.1)',
                              minWidth: '18px',
                              height: '18px',
                              borderRadius: '50%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.65rem'
                            }}>{idx + 1}</span>
                            <div style={{ flex: 1, color: 'var(--text-secondary)', lineHeight: 1.3 }}>
                              {step.instruction}
                              {step.durationSeconds && (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '2px',
                                  marginLeft: '0.5rem',
                                  color: 'var(--info)',
                                  fontWeight: 600,
                                  fontSize: '0.65rem',
                                  background: 'rgba(56, 189, 248, 0.05)',
                                  padding: '1px 4px',
                                  borderRadius: '2px'
                                }}>
                                  ⏱️ {step.durationSeconds}s
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
