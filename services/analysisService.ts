
import { Order, Product, MarketBasketItem, CustomerSegment } from '../types';
import { DocumentStore } from './noSqlEngine';

export class AnalysisService {
  constructor(
    private ordersStore: DocumentStore<Order>,
    private productsStore: DocumentStore<Product>
  ) {}

  getCustomerMetrics() {
    return this.ordersStore.aggregate([
      DocumentStore.group(
        (o: Order) => o.customerId,
        (acc: { totalSpend: number; orderCount: number }, curr: Order) => ({
          totalSpend: acc.totalSpend + curr.totalAmount,
          orderCount: acc.orderCount + 1
        }),
        { totalSpend: 0, orderCount: 0 }
      )
    ]);
  }

  getSegmentedCustomers() {
    const metrics = this.getCustomerMetrics();
    return metrics.map((m: any) => {
      let segment: CustomerSegment['label'] = 'Occasional';
      if (m.totalSpend > 2000 && m.orderCount > 10) segment = 'High Spender';
      else if (m.orderCount > 15) segment = 'Frequent Buyer';
      else if (m.orderCount <= 2 && m.totalSpend < 200) segment = 'At Risk';
      
      return { ...m, segment };
    });
  }

  getPopularProducts(limit: number = 10) {
    const productCounts = new Map<string, number>();
    this.ordersStore.findAll().forEach(order => {
      order.items.forEach(item => {
        productCounts.set(item.productId, (productCounts.get(item.productId) || 0) + item.quantity);
      });
    });

    return Array.from(productCounts.entries())
      .map(([pid, count]) => ({
        id: pid,
        name: this.productsStore.findById(pid)?.name || 'Unknown',
        value: count
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, limit);
  }

  getTimeTrends() {
    return this.ordersStore.aggregate([
      DocumentStore.group(
        (o: Order) => o.timestamp.substring(0, 7), // YYYY-MM
        (acc: { revenue: number }, curr: Order) => ({
          revenue: acc.revenue + curr.totalAmount
        }),
        { revenue: 0 }
      ),
      DocumentStore.sort((a: any, b: any) => a._id.localeCompare(b._id))
    ]);
  }

  getMarketBasketAnalysis(minConfidence: number = 0.1): MarketBasketItem[] {
    const pairs = new Map<string, number>();
    const itemCounts = new Map<string, number>();
    const orders = this.ordersStore.findAll();

    orders.forEach(order => {
      const pids = order.items.map(i => i.productId);
      pids.forEach(id => itemCounts.set(id, (itemCounts.get(id) || 0) + 1));

      for (let i = 0; i < pids.length; i++) {
        for (let j = i + 1; j < pids.length; j++) {
          const pair = [pids[i], pids[j]].sort().join('|');
          pairs.set(pair, (pairs.get(pair) || 0) + 1);
        }
      }
    });

    return Array.from(pairs.entries())
      .map(([pairStr, freq]) => {
        const [id1, id2] = pairStr.split('|');
        const count1 = itemCounts.get(id1) || 1;
        const confidence = freq / count1;
        return {
          pair: [
            this.productsStore.findById(id1)?.name || id1,
            this.productsStore.findById(id2)?.name || id2
          ] as [string, string],
          frequency: freq,
          confidence
        };
      })
      .filter(item => item.confidence >= minConfidence)
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10);
  }
}
