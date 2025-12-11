import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ProductList from './components/ProductList';
import StockManager from './components/StockManager';
import POS from './components/POS';
import SalesHistory from './components/SalesHistory';
import { Database } from './types';
import { loadDatabase, saveDatabase } from './services/database';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [db, setDb] = useState<Database | null>(null);

  // Load initial data
  useEffect(() => {
    const data = loadDatabase();
    setDb(data);
  }, []);

  // Persist data whenever it changes
  useEffect(() => {
    if (db) {
      saveDatabase(db);
    }
  }, [db]);

  const handleUpdateDb = (newDb: Database) => {
    setDb(newDb);
  };

  if (!db) return <div className="flex h-screen items-center justify-center bg-gray-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div></div>;

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard db={db} />;
      case 'produtos':
        return <ProductList db={db} onUpdate={handleUpdateDb} />;
      case 'compras':
        return <StockManager db={db} onUpdate={handleUpdateDb} />;
      case 'vendas':
        return <POS db={db} onUpdate={handleUpdateDb} onSaleComplete={() => setActiveTab('dashboard')} />;
      case 'historico':
        return <SalesHistory db={db} />;
      default:
        return <Dashboard db={db} />;
    }
  };

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab} db={db}>
      {renderContent()}
    </Layout>
  );
};

export default App;