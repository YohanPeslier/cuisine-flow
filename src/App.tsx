import React, { useState } from 'react';
import { AppContextProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Storefront } from './components/Storefront';
import { KitchenConsole } from './components/KitchenConsole';
import { OrderItem } from './types';

const AppContent: React.FC = () => {
  const { activeRole } = useApp();
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Top Navbar */}
      <Navbar cart={cart} onOpenCart={() => setCartOpen(true)} />
      
      {/* Dynamic Screen Routing */}
      <main style={{ flex: 1 }}>
        {activeRole === 'client' ? (
          <Storefront 
            cart={cart} 
            setCart={setCart} 
            cartOpen={cartOpen} 
            onCloseCart={() => setCartOpen(false)} 
          />
        ) : (
          <KitchenConsole />
        )}
      </main>
    </div>
  );
};

function App() {
  return (
    <AppContextProvider>
      <AppContent />
    </AppContextProvider>
  );
}

export default App;
