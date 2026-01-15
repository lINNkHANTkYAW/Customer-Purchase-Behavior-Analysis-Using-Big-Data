
export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerId: string;
  items: OrderItem[];
  timestamp: string;
  totalAmount: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  signupDate: string;
  region: string;
}

export interface CustomerSegment {
  id: string;
  label: 'High Spender' | 'Frequent Buyer' | 'Occasional' | 'At Risk';
  minSpend: number;
  minOrders: number;
}

export interface MarketBasketItem {
  pair: [string, string];
  frequency: number;
  confidence: number;
}

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  avgOrderValue: number;
}

export interface AggregatedData {
  name: string;
  value: number;
}
