export interface Product {
  id: number;
  name: string;
  price: number;
  cost?: number;
  stock: number;
  image: string;
  trackInventory: boolean;
  category: string;
  internalCode?: string;
  description?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Sale {
  id: number;
  date: string;
  items: CartItem[];
  total: number;
  paymentMethod: string;
  status: 'closed' | 'refunded';
  cashReceived?: number;
  change?: number;
  refundAmount?: number;
  refundDate?: string;
}

export interface Recipe {
  idMeal: string;
  strMeal: string;
  strCategory: string;
  strMealThumb: string;
  strInstructions: string;
  [key: string]: any;
}
