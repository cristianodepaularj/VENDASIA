import React, { useState, useMemo } from 'react';
import { Database, Produto, Venda, CarrinhoItem } from './types';
import { generateId, getCurrentDate, updateEstoque } from './database';
import { ShoppingCart, Plus, Minus, Trash2, CheckCircle, CreditCard, Banknote, QrCode, Loader2, AlertCircle } from 'lucide-react';
import { syncWithGoogleSheets } from './sync';

interface POSProps {
  db: Database;
  onUpdate: (newDb: Database) => void;
  onSaleComplete: () => void;
}

const DEFAULT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyJXYdptFeR-gSMi3nRYc883m1iEfn5X-zeRo6bl5y_M2132d5InhN8rJ5I1cXBZNqD/exec";

const POS: React.FC<POSProps> = ({ db, onUpdate, onSaleComplete }) => {
  const [cart, setCart] = useState<{product: Produto, qty: number}[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('Dinheiro');
  const [status, setStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');

  const cartTotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + (item.product.valor * item.qty), 0);
  }, [cart]);

  const addToCart = (product: Produto) => {
    setCart(prev => {
      const existing = prev.find(p => p.product.idProduto === product.idProduto);
      if (existing) {
        return prev.map(p => p.product.idProduto === product.idProduto ? { ...p, qty: p.qty + 1 } : p);
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.idProduto === id) {
        return { ...item, qty: Math.max(1, item.qty + delta) };
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.product.idProduto !== id));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    setStatus('syncing');

    const saleId = generateId();
    const date = getCurrentDate();

    // 1. Criar Venda
    const newVenda: Venda = {
      idVenda: saleId,
      data: date,
      total: cartTotal,
      formaPgto: paymentMethod
    };

    // 2. Criar Itens do Carrinho
    const newCarrinhoItems: CarrinhoItem[] = cart.map(item => ({
      idCarrinho: generateId(),
      idVenda: saleId,
      data: date,
      produto: item.product.produto,
      qtde: item.qty,
      valor: item.product.valor,
      total: item.product.valor * item.qty
    }));

    // 3. Atualizar Estoque Local
    let currentDb = { ...db };
    cart.forEach(item => {
      currentDb.estoque = updateEstoque(currentDb, item.product.produto, -item.qty, 'UN');
    });

    const newDb = {
      ...currentDb,
      vendas: [...currentDb.vendas, newVenda],
      carrinho: [...currentDb.carrinho, ...newCarrinhoItems]
    };

    // 4. Salvar Localmente
    onUpdate(newDb);

    // 5. Sincronizar com Google Sheets
    const scriptUrl = localStorage.getItem('google_script_url') || DEFAULT_SCRIPT_URL;
    
    try {
      await syncWithGoogleSheets(scriptUrl, newDb);
      setStatus('success');
      setTimeout(() => {
        setStatus('idle');
        setCart([]);
        onSaleComplete();
      }, 2000);
    } catch (error) {
      console.error("Erro no auto-sync:", error);
      setStatus('error');
      // Não limpa o carrinho imediatamente no erro para o usuário decidir
    }
  };

  if (status === 'success' || status === 'syncing' || status === 'error') {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-300">
        {status === 'syncing' && (
          <>
            <Loader2 className="w-20 h-20 text-brand-600 animate-spin mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Processando...</h2>
            <p className="text-gray-500">Enviando dados para a planilha...</p>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Sucesso!</h2>
            <p className="text-gray-500">Venda registrada e planilha atualizada.</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6">
              <AlertCircle className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Salvo APENAS no Celular</h2>
            <p className="text-gray-500 mb-6">A venda foi salva no histórico do app, mas houve um erro ao enviar para a planilha.</p>
            
            <button 
              onClick={() => {
                setStatus('idle');
                setCart([]);
                onSaleComplete();
              }}
              className="px-6 py-3 bg-brand-600 text-white rounded-xl font-bold shadow hover:bg-brand-700"
            >
              Continuar Mesmo Assim
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
      {/* Product Selection Area */}
      <div className="lg:col-span-2 overflow-y-auto pr-2 pb-20 lg:pb-0">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Selecionar Produtos</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {db.produtos.map(prod => (
            <button
              key={prod.idProduto}
              onClick={() => addToCart(prod)}
              className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:border-brand-500 hover:shadow-md transition text-left flex flex-col justify-between h-32 group"
            >
              <span className="font-medium text-gray-800 line-clamp-2 group-hover:text-brand-600 transition">{prod.produto}</span>
              <span className="text-lg font-bold text-brand-600 block mt-2">
                {prod.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </button>
          ))}
          {/* Add Product Shortcut */}
          <button className="border-2 border-dashed border-gray-200 p-4 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-brand-400 hover:text-brand-600 transition h-32">
            <Plus className="w-6 h-6 mb-1" />
            <span className="text-sm font-medium">Novo Produto</span>
          </button>
        </div>
      </div>

      {/* Cart / Checkout Sidebar */}
      <div className="fixed bottom-16 left-0 right-0 lg:static lg:h-full bg-white lg:rounded-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.1)] lg:shadow-xl lg:border border-gray-100 flex flex-col z-10">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 lg:rounded-t-2xl">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-brand-600" />
            <span className="font-bold text-gray-800">Carrinho Atual</span>
          </div>
          <span className="text-xs font-medium bg-brand-100 text-brand-700 px-2 py-1 rounded-full">{cart.length} itens</span>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[40vh] lg:max-h-full">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 py-8">
              <ShoppingCart className="w-12 h-12 mb-3 opacity-20" />
              <p>Carrinho vazio</p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 line-clamp-1">{item.product.produto}</p>
                  <p className="text-xs text-brand-600 font-medium">
                    {item.product.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-white rounded-lg shadow-sm border border-gray-200">
                    <button onClick={() => updateQty(item.product.idProduto, -1)} className="p-1 hover:bg-gray-100 rounded-l text-gray-600"><Minus className="w-3 h-3" /></button>
                    <span className="w-6 text-center text-sm font-bold">{item.qty}</span>
                    <button onClick={() => updateQty(item.product.idProduto, 1)} className="p-1 hover:bg-gray-100 rounded-r text-gray-600"><Plus className="w-3 h-3" /></button>
                  </div>
                  <button onClick={() => removeFromCart(item.product.idProduto)} className="text-gray-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals & Checkout Actions */}
        <div className="p-4 border-t border-gray-100 bg-white lg:rounded-b-2xl">
          <div className="flex justify-between items-end mb-4">
            <span className="text-gray-500 text-sm font-medium">Total a Pagar</span>
            <span className="text-2xl font-bold text-gray-900">
              {cartTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>
          
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Método de Pagamento</label>
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => setPaymentMethod('Dinheiro')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border ${paymentMethod === 'Dinheiro' ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600'}`}
              >
                <Banknote className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-bold">Dinheiro</span>
              </button>
              <button 
                onClick={() => setPaymentMethod('Cartão')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border ${paymentMethod === 'Cartão' ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600'}`}
              >
                <CreditCard className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-bold">Cartão</span>
              </button>
              <button 
                onClick={() => setPaymentMethod('PIX')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border ${paymentMethod === 'PIX' ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600'}`}
              >
                <QrCode className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-bold">PIX</span>
              </button>
            </div>
          </div>

          <button 
            disabled={cart.length === 0}
            onClick={handleCheckout}
            className="w-full py-4 bg-brand-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-bold text-lg shadow-lg shadow-brand-200 hover:shadow-brand-300 hover:-translate-y-0.5 transition active:translate-y-0"
          >
            Finalizar Venda
          </button>
        </div>
      </div>
    </div>
  );
};

export default POS;