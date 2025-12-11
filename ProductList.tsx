import React, { useState } from 'react';
import { Database, Produto } from './types';
import { Plus, Trash, Search, Edit2, X, Save, Loader2 } from 'lucide-react';
import { generateId } from './database';
import { syncWithGoogleSheets } from './sync';

interface ProductListProps {
  db: Database;
  onUpdate: (newDb: Database) => void;
}

const DEFAULT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyJXYdptFeR-gSMi3nRYc883m1iEfn5X-zeRo6bl5y_M2132d5InhN8rJ5I1cXBZNqD/exec";

const ProductList: React.FC<ProductListProps> = ({ db, onUpdate }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Form State
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');

  const filteredProducts = db.produtos.filter(p => 
    p.produto.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const performSync = async (newDb: Database) => {
    setIsSyncing(true);
    onUpdate(newDb); // Atualiza local primeiro
    const scriptUrl = localStorage.getItem('google_script_url') || DEFAULT_SCRIPT_URL;
    try {
      await syncWithGoogleSheets(scriptUrl, newDb);
    } catch(e) {
      console.error("Sync error", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const price = parseFloat(formPrice.replace(',', '.'));
    if (!formName || isNaN(price)) return;

    let newProducts = [...db.produtos];

    if (editingId) {
      // Edit
      const idx = newProducts.findIndex(p => p.idProduto === editingId);
      if (idx >= 0) {
        newProducts[idx] = { ...newProducts[idx], produto: formName, valor: price };
      }
    } else {
      // Add
      newProducts.push({
        idProduto: generateId(),
        produto: formName,
        valor: price
      });
    }

    resetForm();
    await performSync({ ...db, produtos: newProducts });
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
      const newProducts = db.produtos.filter(p => p.idProduto !== id);
      await performSync({ ...db, produtos: newProducts });
    }
  };

  const startEdit = (prod: Produto) => {
    setEditingId(prod.idProduto);
    setFormName(prod.produto);
    setFormPrice(prod.valor.toString());
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setFormName('');
    setFormPrice('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          Meus Produtos
          {isSyncing && <Loader2 className="w-4 h-4 text-brand-600 animate-spin" />}
        </h2>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm hover:bg-brand-700 transition"
        >
          <Plus className="w-4 h-4" /> Novo
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Buscar produtos..." 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none transition"
        />
      </div>

      {/* List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum produto encontrado.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredProducts.map((item) => (
              <div key={item.idProduto} className="p-4 flex items-center justify-between hover:bg-gray-50 transition">
                <div>
                  <h3 className="font-medium text-gray-900">{item.produto}</h3>
                  <p className="text-brand-600 font-bold">
                    {item.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => startEdit(item)} className="p-2 text-gray-400 hover:text-brand-600 bg-gray-50 rounded-lg">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(item.idProduto)} className="p-2 text-gray-400 hover:text-red-600 bg-gray-50 rounded-lg">
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900">{editingId ? 'Editar Produto' : 'Novo Produto'}</h3>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Produto</label>
                <input 
                  required
                  type="text" 
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  className="w-full p-3 rounded-lg border border-gray-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                  placeholder="Ex: Camiseta Branca"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Valor Unitário (R$)</label>
                <input 
                  required
                  type="number" 
                  step="0.01"
                  value={formPrice}
                  onChange={e => setFormPrice(e.target.value)}
                  className="w-full p-3 rounded-lg border border-gray-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                  placeholder="0,00"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={resetForm}
                  className="flex-1 py-3 text-gray-600 font-medium bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={isSyncing}
                  className="flex-1 py-3 text-white font-medium bg-brand-600 rounded-lg hover:bg-brand-700 transition flex justify-center items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductList;