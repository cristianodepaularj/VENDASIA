import React, { useState } from 'react';
import { Database, Compra } from './types';
import { generateId, getCurrentDate, updateEstoque } from './database';
import { Plus, Archive, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { syncWithGoogleSheets } from './sync';

interface StockManagerProps {
  db: Database;
  onUpdate: (newDb: Database) => void;
}

const DEFAULT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyJXYdptFeR-gSMi3nRYc883m1iEfn5X-zeRo6bl5y_M2132d5InhN8rJ5I1cXBZNqD/exec";

const StockManager: React.FC<StockManagerProps> = ({ db, onUpdate }) => {
  const [activeView, setActiveView] = useState<'estoque' | 'compras'>('estoque');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Form
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qtde, setQtde] = useState('');
  const [tipo, setTipo] = useState('UN');

  const handleAddPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !qtde) return;

    setIsSyncing(true);

    const qtyNum = parseInt(qtde, 10);
    const prodName = db.produtos.find(p => p.idProduto === selectedProduct)?.produto || 'Desconhecido';

    const novaCompra: Compra = {
      idCompra: generateId(),
      data: getCurrentDate(),
      produto: prodName,
      qtde: qtyNum,
      tipo: tipo
    };

    // Update Compras List
    const newCompras = [novaCompra, ...db.compras];
    
    // Update Estoque Automatically
    const newEstoque = updateEstoque(db, prodName, qtyNum, tipo);

    const newDb = {
      ...db,
      compras: newCompras,
      estoque: newEstoque
    };

    onUpdate(newDb);
    
    // Auto sync
    const scriptUrl = localStorage.getItem('google_script_url') || DEFAULT_SCRIPT_URL;
    try {
      await syncWithGoogleSheets(scriptUrl, newDb);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncing(false);
      setIsModalOpen(false);
      setQtde('');
      setSelectedProduct('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toggles */}
      <div className="flex p-1 bg-gray-100 rounded-xl">
        <button 
          onClick={() => setActiveView('estoque')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition ${activeView === 'estoque' ? 'bg-white shadow text-brand-600' : 'text-gray-500'}`}
        >
          Estoque Atual
        </button>
        <button 
          onClick={() => setActiveView('compras')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition ${activeView === 'compras' ? 'bg-white shadow text-brand-600' : 'text-gray-500'}`}
        >
          Registro de Compras
        </button>
      </div>

      {activeView === 'estoque' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
            <h3 className="font-bold text-gray-700 flex items-center gap-2">
              Inventário Físico
              {isSyncing && <Loader2 className="w-4 h-4 animate-spin text-brand-600" />}
            </h3>
            <span className="text-xs text-gray-400 bg-white border border-gray-200 px-2 py-1 rounded">Total: {db.estoque.length} skus</span>
          </div>
          <div className="divide-y divide-gray-100">
            {db.estoque.map(item => (
              <div key={item.idEstoque} className="p-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${item.qtde < 10 ? 'bg-red-500' : 'bg-green-500'}`} />
                  <span className="font-medium text-gray-900">{item.produto}</span>
                </div>
                <div className="text-right">
                  <span className={`text-lg font-bold ${item.qtde < 10 ? 'text-red-600' : 'text-gray-900'}`}>
                    {item.qtde}
                  </span>
                  <span className="text-xs text-gray-500 ml-1">{item.tipo}</span>
                </div>
              </div>
            ))}
            {db.estoque.length === 0 && <div className="p-6 text-center text-gray-400">Estoque vazio. Registre uma compra.</div>}
          </div>
        </div>
      )}

      {activeView === 'compras' && (
        <div className="space-y-4">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full py-3 bg-brand-600 text-white rounded-xl font-medium shadow-sm hover:bg-brand-700 transition flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" /> Registrar Nova Compra
          </button>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="divide-y divide-gray-100">
              {db.compras.length === 0 ? (
                <div className="p-6 text-center text-gray-400">Nenhuma compra registrada.</div>
              ) : (
                db.compras.map(compra => (
                  <div key={compra.idCompra} className="p-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                    <div>
                      <h4 className="font-bold text-gray-900">{compra.produto}</h4>
                      <p className="text-xs text-gray-500">{new Date(compra.data).toLocaleDateString('pt-BR')} • ID: {compra.idCompra.slice(0,4)}</p>
                    </div>
                    <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full w-fit">
                      <ChevronUp className="w-4 h-4" />
                      <span className="font-bold">+{compra.qtde} {compra.tipo}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Purchase Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Entrada de Estoque</h3>
            <form onSubmit={handleAddPurchase} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Produto</label>
                <select 
                  required
                  value={selectedProduct}
                  onChange={e => setSelectedProduct(e.target.value)}
                  className="w-full p-3 rounded-lg border border-gray-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 bg-white"
                >
                  <option value="">Selecione um produto...</option>
                  {db.produtos.map(p => (
                    <option key={p.idProduto} value={p.idProduto}>{p.produto}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantidade</label>
                  <input 
                    required
                    type="number"
                    min="1"
                    value={qtde}
                    onChange={e => setQtde(e.target.value)}
                    className="w-full p-3 rounded-lg border border-gray-200 focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select 
                    value={tipo}
                    onChange={e => setTipo(e.target.value)}
                    className="w-full p-3 rounded-lg border border-gray-200 bg-white"
                  >
                    <option value="UN">UN</option>
                    <option value="CX">CX</option>
                    <option value="KG">KG</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 bg-gray-100 rounded-lg text-gray-700 font-medium">Cancelar</button>
                <button type="submit" disabled={isSyncing} className="flex-1 py-3 bg-brand-600 rounded-lg text-white font-medium hover:bg-brand-700 flex justify-center items-center gap-2">
                  {isSyncing ? 'Salvando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockManager;