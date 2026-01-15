
/**
 * In-memory Document Store Simulation
 * Optimized for Big Data analytical workflows (Read-Heavy)
 */
export class DocumentStore<T extends { id: string }> {
  private data: Map<string, T> = new Map();
  private name: string;

  constructor(name: string, initialData: T[] = []) {
    this.name = name;
    initialData.forEach(item => this.data.set(item.id, item));
  }

  insert(item: T) {
    this.data.set(item.id, item);
  }

  findById(id: string): T | undefined {
    return this.data.get(id);
  }

  find(predicate: (item: T) => boolean): T[] {
    return Array.from(this.data.values()).filter(predicate);
  }

  findAll(): T[] {
    return Array.from(this.data.values());
  }

  /**
   * Simple Aggregation Framework mimicking MongoDB pipelines
   */
  aggregate<R>(pipeline: Array<(data: T[]) => any[]>): R[] {
    let result: any[] = Array.from(this.data.values());
    for (const stage of pipeline) {
      result = stage(result);
    }
    return result as R[];
  }

  // Pre-defined pipeline stages
  static match<T>(predicate: (item: T) => boolean) {
    return (data: T[]) => data.filter(predicate);
  }

  static group<T, K extends string | number, V>(
    keySelector: (item: T) => K,
    reducer: (acc: V, item: T) => V,
    initialValue: V
  ) {
    return (data: T[]) => {
      const groups = new Map<K, V>();
      data.forEach(item => {
        const key = keySelector(item);
        const current = groups.get(key) ?? initialValue;
        groups.set(key, reducer(current, item));
      });
      return Array.from(groups.entries()).map(([key, value]) => ({ _id: key, ...value }));
    };
  }

  static sort<T>(comparator: (a: T, b: T) => number) {
    return (data: T[]) => [...data].sort(comparator);
  }

  static limit<T>(n: number) {
    return (data: T[]) => data.slice(0, n);
  }
}
