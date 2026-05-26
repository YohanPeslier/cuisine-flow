import React, { createContext, useContext, useState, useEffect } from 'react';
import { Dish, Ingredient, Order, OrderItem, OrderStatus } from '../types';

interface AppContextType {
  dishes: Dish[];
  inventory: Ingredient[];
  orders: Order[];
  activeRole: 'client' | 'chef';
  setActiveRole: (role: 'client' | 'chef') => void;
  placeOrder: (items: OrderItem[], tableNumber: string, customNotes?: string) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  advanceOrderStep: (orderId: string) => void;
  addDish: (dish: Dish) => void;
  toggleDishAvailability: (dishId: string) => void;
  deleteDish: (dishId: string) => void;
  replenishIngredient: (ingredientId: string, quantity: number) => void;
  checkStockForDish: (dishId: string, qty: number) => { available: boolean; missing: { name: string; required: number; actual: number }[] };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Initial Preloaded Ingredients
const initialInventory: Ingredient[] = [
  { id: 'filet-canard', name: 'Filet de Canard', category: 'viandes', stockLevel: 12, unit: 'pièces', minStockLimit: 4 },
  { id: 'cerises', name: 'Cerises Noires Fraîches', category: 'légumes', stockLevel: 4.5, unit: 'kg', minStockLimit: 1.5 },
  { id: 'riz-arborio', name: 'Riz Arborio', category: 'épicerie', stockLevel: 8.0, unit: 'kg', minStockLimit: 2.0 },
  { id: 'cepes', name: 'Cèpes Sauvages Séchés', category: 'épicerie', stockLevel: 1.2, unit: 'kg', minStockLimit: 0.4 },
  { id: 'creme-liquide', name: 'Crème Liquide 30%', category: 'produits laitiers', stockLevel: 6.0, unit: 'L', minStockLimit: 1.5 },
  { id: 'oeufs', name: 'Œufs Frais', category: 'produits laitiers', stockLevel: 48, unit: 'pièces', minStockLimit: 12 },
  { id: 'sucre', name: 'Sucre Roux Semoule', category: 'épicerie', stockLevel: 5.0, unit: 'kg', minStockLimit: 1.0 },
  { id: 'vanille', name: 'Gousses de Vanille Bourbon', category: 'épicerie', stockLevel: 15, unit: 'pièces', minStockLimit: 4 },
  { id: 'chocolat', name: 'Chocolat Noir 70%', category: 'épicerie', stockLevel: 3.5, unit: 'kg', minStockLimit: 1.0 },
  { id: 'parmesan', name: 'Parmigiano Reggiano', category: 'produits laitiers', stockLevel: 2.5, unit: 'kg', minStockLimit: 0.5 },
];

// Initial Preloaded Recipes
const initialDishes: Dish[] = [
  {
    id: 'magret-canard',
    name: 'Magret de Canard aux Cerises',
    description: "Filet de canard rôti rosé, nappe d'une sauce réduction de jus de cerises noires acidulées, accompagné d'une mousseline de céleri maison.",
    price: 26.50,
    category: 'plats',
    prepTimeMinutes: 20,
    image: '🦆',
    available: true,
    ingredients: [
      { ingredientId: 'filet-canard', quantity: 1 },
      { ingredientId: 'cerises', quantity: 0.15 },
      { ingredientId: 'creme-liquide', quantity: 0.05 },
    ],
    steps: [
      { instruction: 'Marquer la peau du canard en croisillons fins, saler et poivrer généreusement.', durationSeconds: 8 },
      { instruction: 'Cuire le magret côté peau à feu moyen-doux pendant 8 minutes pour fondre le gras. Vider régulièrement.', durationSeconds: 15 },
      { instruction: 'Retourner le magret côté chair et cuire 4 minutes supplémentaires (cuisson rosée). Réserver sous alu.', durationSeconds: 10 },
      { instruction: 'Déglacer la poêle au jus de cerises sauvages, réduire pour obtenir une sauce sirupeuse. Trancher le magret.', durationSeconds: 8 },
    ],
  },
  {
    id: 'risotto-cepes',
    name: 'Risotto aux Cèpes Sauvages',
    description: "Riz Arborio crémeux cuit lentement au bouillon de légumes, agrémenté de cèpes sautés à l'ail et au persil frais, lié au parmesan Reggiano.",
    price: 19.80,
    category: 'plats',
    prepTimeMinutes: 25,
    image: '🍄',
    available: true,
    ingredients: [
      { ingredientId: 'riz-arborio', quantity: 0.12 },
      { ingredientId: 'cepes', quantity: 0.04 },
      { ingredientId: 'parmesan', quantity: 0.03 },
      { ingredientId: 'creme-liquide', quantity: 0.02 },
    ],
    steps: [
      { instruction: 'Réhydrater les cèpes dans de l\'eau tiède, puis les faire sauter vivement au beurre persillé avec l\'ail.', durationSeconds: 10 },
      { instruction: 'Nacrer le riz Arborio dans de l\'huile d\'olive jusqu\'à ce que le grain devienne translucide.', durationSeconds: 8 },
      { instruction: 'Mouiller au bouillon de légumes chaud louche après louche en remuant de façon continue jusqu\'à absorption.', durationSeconds: 20 },
      { instruction: 'Mantecare hors du feu : lier avec le Parmigiano Reggiano râpé et une noix de beurre extra-fin.', durationSeconds: 10 },
    ],
  },
  {
    id: 'creme-brulee',
    name: 'Crème Brûlée à la Vanille Bourbon',
    description: "Entremets crémeux traditionnel parfumé à la véritable gousse de vanille Bourbon de Madagascar, caramélisé à la minute au sucre roux.",
    price: 8.50,
    category: 'desserts',
    prepTimeMinutes: 10,
    image: '🍮',
    available: true,
    ingredients: [
      { ingredientId: 'creme-liquide', quantity: 0.15 },
      { ingredientId: 'oeufs', quantity: 2 },
      { ingredientId: 'sucre', quantity: 0.03 },
      { ingredientId: 'vanille', quantity: 0.25 },
    ],
    steps: [
      { instruction: 'Fendre la gousse de vanille en deux, gratter les grains de vanille noirs et faire infuser dans la crème chaude.', durationSeconds: 8 },
      { instruction: 'Fouetter vigoureusement les jaunes d\'œufs avec le sucre roux, puis ajouter la crème parfumée tiède.', durationSeconds: 8 },
      { instruction: 'Dresser l\'appareil dans des ramequins plats en terre cuite et enfourner au bain-marie à 100°C.', durationSeconds: 15 },
      { instruction: 'Saupoudrer uniformément de sucre cassonade et caraméliser instantanément au chalumeau.', durationSeconds: 6 },
    ],
  },
  {
    id: 'fondant-chocolat',
    name: 'Fondant Intense Cœur Coulant',
    description: "Biscuit individuel au chocolat noir de couverture à 70% de cacao cuit à la minute avec un cœur intensément coulant.",
    price: 9.20,
    category: 'desserts',
    prepTimeMinutes: 12,
    image: '🍫',
    available: true,
    ingredients: [
      { ingredientId: 'chocolat', quantity: 0.08 },
      { ingredientId: 'oeufs', quantity: 1 },
      { ingredientId: 'sucre', quantity: 0.02 },
      { ingredientId: 'creme-liquide', quantity: 0.01 },
    ],
    steps: [
      { instruction: 'Faire fondre le chocolat noir de couverture au bain-marie avec une touche de beurre.', durationSeconds: 8 },
      { instruction: 'Mélanger l\'œuf entier et le sucre jusqu\'à ce que le mélange blanchisse, puis incorporer le chocolat fondu.', durationSeconds: 8 },
      { instruction: 'Verser l\'appareil dans des moules individuels soigneusement beurrés et chemisés.', durationSeconds: 8 },
      { instruction: 'Enfourner à 200°C pour précisément 7 minutes. Attendre une minute, démouler sur assiette et servir chaud.', durationSeconds: 15 },
    ],
  },
];

export const AppContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeRole, setActiveRole] = useState<'client' | 'chef'>('client');
  const [dishes, setDishes] = useState<Dish[]>(() => {
    const saved = localStorage.getItem('cuisineflow_dishes');
    return saved ? JSON.parse(saved) : initialDishes;
  });
  const [inventory, setInventory] = useState<Ingredient[]>(() => {
    const saved = localStorage.getItem('cuisineflow_inventory');
    return saved ? JSON.parse(saved) : initialInventory;
  });
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('cuisineflow_orders');
    return saved ? JSON.parse(saved) : [];
  });

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('cuisineflow_dishes', JSON.stringify(dishes));
  }, [dishes]);

  useEffect(() => {
    localStorage.setItem('cuisineflow_inventory', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('cuisineflow_orders', JSON.stringify(orders));
  }, [orders]);

  // Helper: Verify if enough stock exists for a recipe
  const checkStockForDish = (dishId: string, qty: number) => {
    const dish = dishes.find(d => d.id === dishId);
    if (!dish) return { available: false, missing: [] };

    const missing: { name: string; required: number; actual: number }[] = [];
    dish.ingredients.forEach(req => {
      const ing = inventory.find(i => i.id === req.ingredientId);
      const needed = req.quantity * qty;
      if (!ing || ing.stockLevel < needed) {
        missing.push({
          name: ing ? ing.name : req.ingredientId,
          required: needed,
          actual: ing ? ing.stockLevel : 0,
        });
      }
    });

    return {
      available: missing.length === 0,
      missing,
    };
  };

  // Place a new storefront order
  const placeOrder = (items: OrderItem[], tableNumber: string, customNotes?: string) => {
    const newOrder: Order = {
      id: `CMD-${Math.floor(1000 + Math.random() * 9000)}`,
      items,
      status: 'pending',
      timestamp: new Date().toISOString(),
      tableNumber: tableNumber || 'Table 5',
      currentStepIndex: 0,
      customNotes,
    };
    setOrders(prev => [newOrder, ...prev]);
    return newOrder;
  };

  // Update order status and subtract ingredients if moving to 'preparing'
  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders(prevOrders => {
      return prevOrders.map(order => {
        if (order.id !== orderId) return order;

        // If transition is to 'preparing', check and deduct stock
        if (status === 'preparing' && order.status === 'pending') {
          deductIngredientsForOrder(order);
        }

        // If moving back to pending/cancelled (not fully supported but good logic), we could return ingredients
        return {
          ...order,
          status,
          // Initialize current step index when starting preparation
          currentStepIndex: status === 'preparing' ? 0 : order.currentStepIndex,
        };
      });
    });
  };

  // Deduct ingredients from inventory
  const deductIngredientsForOrder = (order: Order) => {
    setInventory(prevInv => {
      const newInv = [...prevInv];
      order.items.forEach(item => {
        const dish = dishes.find(d => d.id === item.dishId);
        if (dish) {
          dish.ingredients.forEach(req => {
            const ingIndex = newInv.findIndex(i => i.id === req.ingredientId);
            if (ingIndex !== -1) {
              const currentStock = newInv[ingIndex].stockLevel;
              const deductQty = req.quantity * item.quantity;
              // Deduct and format to 2 decimal places to avoid float errors
              newInv[ingIndex] = {
                ...newInv[ingIndex],
                stockLevel: Math.max(0, parseFloat((currentStock - deductQty).toFixed(2))),
              };
            }
          });
        }
      });
      return newInv;
    });
  };

  // Advance to next cooking step in active preparation
  const advanceOrderStep = (orderId: string) => {
    setOrders(prevOrders =>
      prevOrders.map(order => {
        if (order.id !== orderId) return order;
        
        // Find maximum steps for items in this order
        const maxSteps = order.items.reduce((max, item) => {
          const dish = dishes.find(d => d.id === item.dishId);
          return Math.max(max, dish ? dish.steps.length : 0);
        }, 0);

        const currentIndex = order.currentStepIndex ?? 0;
        const nextIndex = currentIndex + 1;

        if (nextIndex >= maxSteps) {
          // If all steps completed, automatically transition to 'ready'
          return { ...order, currentStepIndex: currentIndex, status: 'ready' };
        }

        return { ...order, currentStepIndex: nextIndex };
      })
    );
  };

  // Add a new recipe to dishes
  const addDish = (dish: Dish) => {
    setDishes(prev => [...prev, dish]);
  };

  // Toggle dish availability
  const toggleDishAvailability = (dishId: string) => {
    setDishes(prev =>
      prev.map(d => (d.id === dishId ? { ...d, available: !d.available } : d))
    );
  };

  // Delete a recipe from dishes
  const deleteDish = (dishId: string) => {
    setDishes(prev => prev.filter(d => d.id !== dishId));
  };

  // Replenish raw ingredient inventory
  const replenishIngredient = (ingredientId: string, quantity: number) => {
    setInventory(prevInv =>
      prevInv.map(ing =>
        ing.id === ingredientId
          ? { ...ing, stockLevel: parseFloat((ing.stockLevel + quantity).toFixed(2)) }
          : ing
      )
    );
  };

  return (
    <AppContext.Provider
      value={{
        dishes,
        inventory,
        orders,
        activeRole,
        setActiveRole,
        placeOrder,
        updateOrderStatus,
        advanceOrderStep,
        addDish,
        toggleDishAvailability,
        deleteDish,
        replenishIngredient,
        checkStockForDish,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppContextProvider');
  }
  return context;
};
