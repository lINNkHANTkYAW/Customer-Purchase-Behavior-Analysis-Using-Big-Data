
import { Product, Order, Customer, OrderItem } from '../types';

const CATEGORIES = ['Electronics', 'Home & Kitchen', 'Beauty', 'Books', 'Fashion', 'Sports'];
const REGIONS = ['North America', 'Europe', 'Asia-Pacific', 'LATAM', 'Middle East'];

const PRODUCT_NAMES = [
  'Ultra HD Monitor', 'Ergonomic Keyboard', 'Wireless Mouse', 'Noise Cancelling Headphones',
  'Chef Knife Set', 'Air Fryer', 'Memory Foam Pillow', 'Ceramic Cookware',
  'Face Serum', 'Matte Lipstick', 'Sunscreen SPF 50', 'Electric Toothbrush',
  'Code Cleanly', 'History of Art', 'The Great Gatsby', 'Astrophysics for People in a Hurry',
  'Yoga Mat', 'Dumbbell Set', 'Running Shoes', 'Water Bottle'
];

export const generateProducts = (count: number = 50): Product[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: `p-${i + 1}`,
    name: PRODUCT_NAMES[i % PRODUCT_NAMES.length] + (i >= PRODUCT_NAMES.length ? ` ${Math.floor(i / PRODUCT_NAMES.length)}` : ''),
    category: CATEGORIES[i % CATEGORIES.length],
    price: parseFloat((Math.random() * 500 + 5).toFixed(2))
  }));
};

export const generateCustomers = (count: number = 500): Customer[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: `c-${i + 1}`,
    name: `Customer ${i + 1}`,
    email: `customer${i + 1}@example.com`,
    signupDate: new Date(2022, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)).toISOString(),
    region: REGIONS[Math.floor(Math.random() * REGIONS.length)]
  }));
};

export const generateOrders = (customers: Customer[], products: Product[], orderCount: number = 5000): Order[] => {
  const orders: Order[] = [];
  const now = new Date();

  for (let i = 0; i < orderCount; i++) {
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const itemCount = Math.floor(Math.random() * 5) + 1;
    const items: OrderItem[] = [];
    let totalAmount = 0;

    for (let j = 0; j < itemCount; j++) {
      const product = products[Math.floor(Math.random() * products.length)];
      const quantity = Math.floor(Math.random() * 3) + 1;
      items.push({
        productId: product.id,
        quantity,
        unitPrice: product.price
      });
      totalAmount += product.price * quantity;
    }

    // Generate dates over the last 12 months
    const orderDate = new Date(now.getTime() - Math.random() * 365 * 24 * 60 * 60 * 1000);

    orders.push({
      id: `o-${i + 1}`,
      customerId: customer.id,
      items,
      timestamp: orderDate.toISOString(),
      totalAmount: parseFloat(totalAmount.toFixed(2))
    });
  }

  return orders;
};
