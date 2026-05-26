export interface Ingredient {
  id: string;
  name: string;
  category: 'légumes' | 'viandes' | 'poissons' | 'produits laitiers' | 'épicerie' | 'autres';
  stockLevel: number;
  unit: string;
  minStockLimit: number; // For low stock alerts
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
}

export interface CookingStep {
  instruction: string;
  durationSeconds?: number; // Optional countdown timer in seconds
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'entrées' | 'plats' | 'desserts';
  prepTimeMinutes: number;
  image: string; // URL or emoji icon (we'll generate images or use high-fidelity emoji/CSS styling)
  ingredients: RecipeIngredient[];
  steps: CookingStep[];
  available: boolean;
}

export interface OrderItem {
  dishId: string;
  name: string;
  quantity: number;
  price: number;
  customizations?: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed';

export interface Order {
  id: string;
  items: OrderItem[];
  status: OrderStatus;
  timestamp: string; // ISO String
  tableNumber: string;
  currentStepIndex?: number; // Tracks active cooking step for preparation view
  customNotes?: string;
}
