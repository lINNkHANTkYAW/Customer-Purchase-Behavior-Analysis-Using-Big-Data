
import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis
} from 'recharts';
import { GoogleGenAI } from '@google/genai';
import { generateProducts, generateCustomers, generateOrders } from './services/dataGenerator';
import { DocumentStore } from './services/noSqlEngine';
import { AnalysisService } from './services/analysisService';
import { Product, Customer, Order } from './types';

// Constants
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'customers' | 'products' | 'nosql' | 'ai'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Initialize Data Engines
  const data = useMemo(() => {
    const products = generateProducts(60);
    const customers = generateCustomers(400);
    const orders = generateOrders(customers, products, 8000);

    const productsStore = new DocumentStore<Product>('Products', products);
    const customersStore = new DocumentStore<Customer>('Customers', customers);
    const ordersStore = new DocumentStore<Order>('Orders', orders);

    const analysis = new AnalysisService(ordersStore, productsStore);

    return { productsStore, customersStore, ordersStore, analysis };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const getAiInsight = async () => {
    setIsGeneratingAi(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const stats = data.analysis.getTimeTrends();
      const topProducts = data.analysis.getPopularProducts(3);
      
      const prompt = `
        As a senior data analyst, provide a brief, professional executive summary (2-3 paragraphs) of the following e-commerce behavior data:
        1. Monthly Trends: ${JSON.stringify(stats)}
        2. Top Selling Items: ${JSON.stringify(topProducts)}
        Focus on identifying potential business growth areas and customer behavior patterns. 
        Format with clean bullet points where appropriate.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      setAiInsight(response.text || 'No insights generated.');
    } catch (err) {
      console.error(err);
      setAiInsight('Failed to generate AI insights. Check API configuration.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-900 text-white">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        <h2 className="text-xl font-semibold tracking-wider">INITIALIZING BIG DATA REPOSITORY...</h2>
        <p className="text-slate-400 mt-2">Loading simulated NoSQL clusters and pre-processing partitions</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shadow-xl">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <i className="fas fa-database text-blue-400"></i>
            Analytics Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-widest">Big Data Project v1.0</p>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <NavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon="fa-chart-pie" label="Executive View" />
          <NavItem active={activeTab === 'customers'} onClick={() => setActiveTab('customers')} icon="fa-users" label="Customer Clusters" />
          <NavItem active={activeTab === 'products'} onClick={() => setActiveTab('products')} icon="fa-box" label="Product Analytics" />
          <NavItem active={activeTab === 'nosql'} onClick={() => setActiveTab('nosql')} icon="fa-code" label="NoSQL Architecture" />
          <NavItem active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} icon="fa-robot" label="AI Insight Engine" />
        </nav>

        <div className="p-4 bg-slate-950/50 border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold text-white">DE</div>
            <div>
              <p className="text-sm font-medium text-white">Lead Engineer</p>
              <p className="text-xs text-slate-500">Academic Project</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b flex items-center justify-between px-8 shadow-sm">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-800 capitalize">
              {activeTab.replace('-', ' ')}
            </h2>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              Live Data Ingestion
            </div>
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-all flex items-center gap-2">
              <i className="fas fa-download"></i> Export Report
            </button>
          </div>
        </header>

        {/* Scrollable View */}
        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' && <DashboardView data={data} />}
          {activeTab === 'customers' && <CustomerView data={data} />}
          {activeTab === 'products' && <ProductView data={data} />}
          {activeTab === 'nosql' && <NoSqlArchitecture data={data} />}
          {activeTab === 'ai' && <AiInsightView 
            insight={aiInsight} 
            loading={isGeneratingAi} 
            onGenerate={getAiInsight} 
          />}
        </div>
      </main>
    </div>
  );
};

// Sub-components

const NavItem: React.FC<{ active: boolean; onClick: () => void; icon: string; label: string }> = ({ active, onClick, icon, label }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-slate-800 text-slate-400'}`}
  >
    <i className={`fas ${icon} w-5`}></i>
    <span className="font-medium text-sm">{label}</span>
  </button>
);

const DashboardView: React.FC<{ data: any }> = ({ data }) => {
  const trends = data.analysis.getTimeTrends();
  const topProducts = data.analysis.getPopularProducts(5);
  const orders = data.ordersStore.findAll();
  const totalRevenue = orders.reduce((acc: number, o: Order) => acc + o.totalAmount, 0);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Revenue" value={`$${totalRevenue.toLocaleString()}`} icon="fa-dollar-sign" color="text-green-600" bg="bg-green-50" />
        <StatCard title="Total Orders" value={orders.length.toLocaleString()} icon="fa-shopping-cart" color="text-blue-600" bg="bg-blue-50" />
        <StatCard title="Total Customers" value={data.customersStore.findAll().length} icon="fa-users" color="text-purple-600" bg="bg-purple-50" />
        <StatCard title="Avg Order Value" value={`$${(totalRevenue / orders.length).toFixed(2)}`} icon="fa-receipt" color="text-amber-600" bg="bg-amber-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border">
          <h3 className="text-lg font-bold mb-6 text-slate-800">Monthly Revenue Growth</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="_id" axisLine={false} tickLine={false} dy={10} />
                <YAxis axisLine={false} tickLine={false} dx={-10} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: '#2563eb' }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <h3 className="text-lg font-bold mb-6 text-slate-800">Top Categories</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={topProducts} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                  {topProducts.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ title: string; value: string | number; icon: string; color: string; bg: string }> = ({ title, value, icon, color, bg }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border flex items-center gap-5">
    <div className={`w-14 h-14 ${bg} ${color} rounded-2xl flex items-center justify-center text-2xl`}>
      <i className={`fas ${icon}`}></i>
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);

const CustomerView: React.FC<{ data: any }> = ({ data }) => {
  const segments = data.analysis.getSegmentedCustomers();
  
  const segmentStats = useMemo(() => {
    const counts = new Map<string, number>();
    segments.forEach((s: any) => counts.set(s.segment, (counts.get(s.segment) || 0) + 1));
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [segments]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl border">
          <h3 className="text-lg font-bold mb-6">Customer Clustering (Spend vs Orders)</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid />
                <XAxis type="number" dataKey="orderCount" name="Orders" />
                <YAxis type="number" dataKey="totalSpend" name="Total Spend" unit="$" />
                <ZAxis type="number" range={[60, 400]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Customers" data={segments} fill="#8884d8">
                  {segments.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.segment === 'High Spender' ? '#10b981' : entry.segment === 'Frequent Buyer' ? '#3b82f6' : '#f59e0b'} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border">
          <h3 className="text-lg font-bold mb-6">Cluster Distribution</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer>
              <BarChart data={segmentStats} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border overflow-hidden">
        <h3 className="text-lg font-bold mb-6">Top Customer Profiles</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b text-slate-500 text-sm">
                <th className="pb-4 font-semibold">Customer ID</th>
                <th className="pb-4 font-semibold">Segment</th>
                <th className="pb-4 font-semibold">Total Orders</th>
                <th className="pb-4 font-semibold">Total Spend</th>
                <th className="pb-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {segments.slice(0, 10).map((s: any) => (
                <tr key={s._id} className="hover:bg-slate-50">
                  <td className="py-4 font-mono text-xs">{s._id}</td>
                  <td className="py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      s.segment === 'High Spender' ? 'bg-green-100 text-green-700' :
                      s.segment === 'Frequent Buyer' ? 'bg-blue-100 text-blue-700' :
                      'bg-orange-100 text-orange-700'
                    }`}>
                      {s.segment}
                    </span>
                  </td>
                  <td className="py-4">{s.orderCount}</td>
                  <td className="py-4 font-semibold text-slate-800">${s.totalSpend.toFixed(2)}</td>
                  <td className="py-4"><i className="fas fa-circle text-green-500 text-[10px] mr-2"></i>Active</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const ProductView: React.FC<{ data: any }> = ({ data }) => {
  const popular = data.analysis.getPopularProducts(15);
  const baskets = data.analysis.getMarketBasketAnalysis();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-white p-6 rounded-2xl border">
        <h3 className="text-lg font-bold mb-6">Most Purchased Products</h3>
        <div className="h-80 w-full">
          <ResponsiveContainer>
            <BarChart data={popular}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" angle={-15} textAnchor="end" height={60} tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl border">
          <h3 className="text-lg font-bold mb-4">Market Basket Analysis</h3>
          <p className="text-sm text-slate-500 mb-6 italic">Association mining for "Bought Together" patterns</p>
          <div className="space-y-4">
            {baskets.map((b, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="text-slate-400 font-bold">#{idx + 1}</div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{b.pair[0]} + {b.pair[1]}</p>
                    <p className="text-xs text-slate-500">Confidence: {(b.confidence * 100).toFixed(1)}%</p>
                  </div>
                </div>
                <div className="bg-blue-600 text-white text-xs px-3 py-1 rounded-full font-bold">
                  {b.frequency} Orders
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl text-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <i className="fas fa-lightbulb"></i>
            </div>
            <h3 className="text-xl font-bold">Smart Inventory Tip</h3>
          </div>
          <p className="text-slate-400 leading-relaxed mb-6">
            Based on current Market Basket patterns, bundling <span className="text-blue-400 font-bold">{baskets[0]?.pair[0]}</span> with 
            <span className="text-blue-400 font-bold"> {baskets[0]?.pair[1]}</span> could increase cross-sell conversion by up to 15%. 
            Consider physical shelf proximity or "Frequently Bought Together" prompts at checkout.
          </p>
          <div className="border-t border-slate-800 pt-6">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-slate-800 p-4 rounded-xl">
                <p className="text-xs text-slate-500 uppercase">Co-Occurrence Rate</p>
                <p className="text-2xl font-bold text-green-400">High</p>
              </div>
              <div className="bg-slate-800 p-4 rounded-xl">
                <p className="text-xs text-slate-500 uppercase">Inventory Health</p>
                <p className="text-2xl font-bold text-amber-400">Stable</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const JsonHighlighter: React.FC<{ json: any }> = ({ json }) => {
  const formatValue = (val: any) => {
    if (typeof val === 'string') return <span className="text-green-400">"{val}"</span>;
    if (typeof val === 'number') return <span className="text-orange-300">{val}</span>;
    if (typeof val === 'boolean') return <span className="text-purple-400">{val.toString()}</span>;
    if (val === null) return <span className="text-slate-500">null</span>;
    return JSON.stringify(val);
  };

  const renderObj = (obj: any, indent = 0) => {
    const keys = Object.keys(obj);
    return (
      <div style={{ paddingLeft: `${indent * 20}px` }}>
        <span className="text-slate-400">{Array.isArray(obj) ? '[' : '{'}</span>
        {keys.map((key, i) => {
          const val = obj[key];
          const isLast = i === keys.length - 1;
          const isComplex = typeof val === 'object' && val !== null;
          
          return (
            <div key={key} className="ml-4">
              <span className="text-blue-300">"{key}"</span>
              <span className="text-slate-400">: </span>
              {isComplex ? renderObj(val, indent + 1) : formatValue(val)}
              {!isLast && <span className="text-slate-400">,</span>}
            </div>
          );
        })}
        <span className="text-slate-400">{Array.isArray(obj) ? ']' : '}'}</span>
      </div>
    );
  };

  return (
    <div className="font-mono text-sm leading-6">
      {renderObj(json)}
    </div>
  );
};

const NoSqlArchitecture: React.FC<{ data: any }> = ({ data }) => {
  const [collection, setCollection] = useState<'Orders' | 'Products' | 'Customers'>('Orders');
  
  const currentCollectionData = useMemo(() => {
    if (collection === 'Orders') return data.ordersStore.findAll().slice(0, 3);
    if (collection === 'Products') return data.productsStore.findAll().slice(0, 3);
    return data.customersStore.findAll().slice(0, 3);
  }, [collection, data]);

  const schemaMeta = {
    Orders: { 
      pk: "_id (Order GUID)", 
      shard: "customerId (Hash Partitioning)", 
      strategy: "Embedded Items (Atomicity)",
      stats: `${data.ordersStore.findAll().length} Docs` 
    },
    Products: { 
      pk: "_id (SKU)", 
      shard: "category (Broadcast)", 
      strategy: "Referential / Denormalized",
      stats: `${data.productsStore.findAll().length} Docs` 
    },
    Customers: { 
      pk: "_id (CID)", 
      shard: "_id (Range Based)", 
      strategy: "Flat Profile Document",
      stats: `${data.customersStore.findAll().length} Docs` 
    }
  }[collection];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-white p-8 rounded-2xl border shadow-sm">
        <h3 className="text-2xl font-bold text-slate-800 mb-6">Schema-less Document Modeling</h3>
        <p className="text-slate-600 mb-8 max-w-3xl">
          Each transaction is stored as a rich, self-contained JSON document. This eliminates the need for complex joins during real-time analytics, scaling horizontally across Big Data clusters.
        </p>

        <div className="flex flex-wrap gap-4 mb-8">
          {(['Orders', 'Products', 'Customers'] as const).map(c => (
            <button 
              key={c}
              onClick={() => setCollection(c)}
              className={`px-6 py-2 rounded-xl font-semibold transition-all flex items-center gap-2 ${collection === c ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              <i className={`fas ${c === 'Orders' ? 'fa-receipt' : c === 'Products' ? 'fa-box' : 'fa-users'}`}></i>
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main JSON Explorer */}
          <div className="lg:col-span-2 bg-slate-900 rounded-3xl p-8 relative shadow-2xl overflow-hidden min-h-[500px]">
            <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-4">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
              </div>
              <span className="text-xs text-slate-500 font-mono tracking-widest uppercase">
                {collection.toLowerCase()}.cluster.01.local
              </span>
            </div>
            
            <div className="overflow-x-auto">
              {currentCollectionData.map((doc: any, i: number) => (
                <div key={i} className="mb-10 last:mb-0">
                  <div className="text-[10px] text-slate-600 mb-1 font-mono uppercase tracking-tighter">Document Cluster {i + 1}</div>
                  <JsonHighlighter json={doc} />
                </div>
              ))}
            </div>
          </div>

          {/* Technical Metadata Panel */}
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-100 p-6 rounded-3xl">
              <h4 className="text-blue-800 font-bold mb-4 flex items-center gap-2">
                <i className="fas fa-microchip"></i> Technical Metadata
              </h4>
              <div className="space-y-4">
                <MetaItem label="Primary Key" value={schemaMeta.pk} />
                <MetaItem label="Sharding Key" value={schemaMeta.shard} />
                <MetaItem label="Modeling Strategy" value={schemaMeta.strategy} />
                <div className="pt-4 border-t border-blue-200">
                  <p className="text-[10px] text-blue-400 uppercase font-bold tracking-widest mb-1">Collection Volume</p>
                  <p className="text-2xl font-black text-blue-900">{schemaMeta.stats}</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 p-6 rounded-3xl text-white">
              <h4 className="font-bold mb-3 flex items-center gap-2">
                <i className="fas fa-terminal text-blue-400"></i> Query Plan
              </h4>
              <code className="text-xs text-blue-300 block bg-slate-800 p-3 rounded-lg border border-slate-700 font-mono">
                db.{collection.toLowerCase()}.find({"{"} <br/>
                &nbsp;&nbsp;active: true <br/>
                {"}"}).hint("shard_key_idx")
              </code>
            </div>
          </div>
        </div>
      </div>

      {/* Dataset Lineage Section */}
      <div className="bg-white p-8 rounded-2xl border shadow-sm border-l-4 border-l-blue-600">
        <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <i className="fas fa-university text-blue-600"></i>
          Data Lineage & Academic Sources
        </h3>
        <p className="text-sm text-slate-600 mb-6">
          While this application generates high-velocity synthetic data for runtime performance, the data schema and association logic are meticulously modeled after the following open-access academic datasets:
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-slate-800 mb-2">UCI: Online Retail II</h4>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Provides the basis for our transactional fields: <b>InvoiceNo, StockCode, Quantity, and CustomerID</b>. Used to model the temporal revenue trends and customer clustering logic.
            </p>
            <a 
              href="https://archive.ics.uci.edu/dataset/502/online+retail+ii" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 text-xs font-bold hover:underline flex items-center gap-1"
            >
              View Dataset <i className="fas fa-external-link-alt text-[10px]"></i>
            </a>
          </div>

          <div className="p-5 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-slate-800 mb-2">Instacart Market Basket</h4>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              The blueprint for our "Frequently Bought Together" algorithm. This competition-grade dataset's sequence-based ordering informed our association confidence scoring system.
            </p>
            <a 
              href="https://www.kaggle.com/competitions/instacart-market-basket-analysis/data" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 text-xs font-bold hover:underline flex items-center gap-1"
            >
              View Data Source <i className="fas fa-external-link-alt text-[10px]"></i>
            </a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ArchitectureFeature title="Eventual Consistency" desc="Optimized for huge write throughput with background syncing across distributed nodes." icon="fa-sync" />
        <ArchitectureFeature title="Horizontal Sharding" desc="Data is partitioned across custer nodes by CustomerID for balanced load distribution." icon="fa-server" />
        <ArchitectureFeature title="Aggregation Pipelines" desc="Native map-reduce style operations for heavy analytical computations." icon="fa-filter" />
      </div>
    </div>
  );
};

const MetaItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-[10px] text-blue-400 uppercase font-bold tracking-widest">{label}</p>
    <p className="text-sm text-blue-900 font-medium">{value}</p>
  </div>
);

const ArchitectureFeature: React.FC<{ title: string; desc: string; icon: string }> = ({ title, desc, icon }) => (
  <div className="bg-white p-6 rounded-2xl border hover:border-blue-300 transition-colors cursor-default">
    <i className={`fas ${icon} text-blue-600 text-xl mb-4`}></i>
    <h4 className="font-bold text-slate-800 mb-2">{title}</h4>
    <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
  </div>
);

const AiInsightView: React.FC<{ insight: string | null; loading: boolean; onGenerate: () => void }> = ({ insight, loading, onGenerate }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
    {!insight && !loading && (
      <div className="bg-white p-12 rounded-3xl border shadow-sm w-full">
        <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center text-3xl text-blue-600 mx-auto mb-6">
          <i className="fas fa-magic"></i>
        </div>
        <h3 className="text-2xl font-bold mb-4">Gemini Intelligence Layer</h3>
        <p className="text-slate-500 mb-8 px-12">
          Leverage Large Language Models to interpret complex purchasing patterns and generate actionable business strategies from raw transactional data.
        </p>
        <button 
          onClick={onGenerate}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-10 rounded-2xl shadow-xl shadow-blue-200 transition-all flex items-center gap-3 mx-auto"
        >
          <i className="fas fa-sparkles"></i> Generate AI Audit
        </button>
      </div>
    )}

    {loading && (
      <div className="flex flex-col items-center gap-6">
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <div className="space-y-2">
          <p className="text-xl font-bold text-slate-800">Processing Statistical Matrices...</p>
          <p className="text-slate-500 animate-pulse">Consulting Gemini for executive patterns</p>
        </div>
      </div>
    )}

    {insight && !loading && (
      <div className="bg-white p-10 rounded-3xl border shadow-xl w-full text-left relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -mr-16 -mt-16"></div>
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white">
            <i className="fas fa-robot text-xl"></i>
          </div>
          <h3 className="text-2xl font-bold">Executive Insights</h3>
        </div>
        <div className="prose prose-blue max-w-none text-slate-700 leading-relaxed space-y-4">
          {insight.split('\n').map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <button 
          onClick={onGenerate}
          className="mt-10 text-blue-600 font-bold hover:text-blue-800 transition-colors flex items-center gap-2"
        >
          <i className="fas fa-redo"></i> Regenerate Analysis
        </button>
      </div>
    )}
  </div>
);

export default App;
