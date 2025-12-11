import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Package, ShoppingCart, History, Settings, Menu, Cloud, CloudLightning, X, Download, Save } from 'lucide-react';
import { Database } from './types';
import { syncWithGoogleSheets, fetchFromGoogleSheets } from './sync';
import { saveDatabase } from './database';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  db?: Database;
  onUpdateDb?: (newDb: Database) => void;
}

// URL fornecida pelo usuário
const DEFAULT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyJXYdptFeR-gSMi3nRYc883m1iEfn5X-zeRo6bl5y_M2132d5InhN8rJ5I1cXBZNqD/exec";

const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange, db, onUpdateDb }) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [scriptUrl, setScriptUrl] = useState('');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [importStatus, setImportStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const navItems = [
    { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
    { id: 'vendas', label: 'Vender', icon: ShoppingCart },
    { id: 'produtos', label: 'Produtos', icon: Package },
    { id: 'compras', label: 'Compras', icon: Menu }, 
    { id: 'historico', label: 'Histórico', icon: History },
  ];

  useEffect(() => {
    const savedUrl = localStorage.getItem('google_script_url');
    if (savedUrl) {
      setScriptUrl(savedUrl);
    } else {
      setScriptUrl(DEFAULT_SCRIPT_URL);
      localStorage.setItem('google_script_url', DEFAULT_SCRIPT_URL);
    }
  }, []);

  const handleSaveUrl = () => {
    localStorage.setItem('google_script_url', scriptUrl);
    alert('URL salva com sucesso!');
  };

  const handleSync = async () => {
    if (!db || !scriptUrl) return;
    
    setSyncStatus('loading');
    try {
      await syncWithGoogleSheets(scriptUrl, db);
      setSyncStatus('success');
      setTimeout(() => setSyncStatus('idle'), 3000);
    } catch (e) {
      console.error(e);
      setSyncStatus('error');
    }
  };

  const handleImport = async () => {
    if (!scriptUrl || !onUpdateDb) return;

    if (!confirm('ATENÇÃO: Isso irá substituir os dados do aplicativo pelos dados da planilha. Se você tiver vendas não sincronizadas aqui, elas serão PERDIDAS. Deseja continuar?')) {
      return;
    }

    setImportStatus('loading');
    try {
      const newData = await fetchFromGoogleSheets(scriptUrl);
      onUpdateDb(newData); // Atualiza estado do App
      saveDatabase(newData); // Atualiza LocalStorage
      setImportStatus('success');
      setTimeout(() => {
        setImportStatus('idle');
        setIsSettingsOpen(false);
      }, 1500);
    } catch (e) {
      console.error(e);
      setImportStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-brand-600 p-2 rounded-lg">
              <Package className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Estoque<span className="text-brand-600">App</span></h1>
          </div>
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 text-gray-400 hover:text-brand-600 transition"
          >
            <Settings className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24">
        {children}
      </main>

      {/* Bottom Navigation (Mobile First) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-30 pb-safe">
        <div className="flex justify-around items-center h-16 max-w-7xl mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
                  isActive ? 'text-brand-600' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <Icon className={`w-6 h-6 ${isActive ? 'fill-current opacity-20' : ''}`} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Settings/Sync Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 animate-in fade-in zoom-in duration-200 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Cloud className="w-6 h-6 text-brand-600" /> Configuração Nuvem
              </h3>
              <button onClick={() => setIsSettingsOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL do Google Apps Script</label>
                <input 
                  type="text" 
                  value={scriptUrl}
                  onChange={e => setScriptUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/..."
                  className="w-full p-3 rounded-lg border border-gray-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Certifique-se de implantar o script com permissões "Qualquer pessoa" para funcionar.
                </p>
              </div>

              <button 
                onClick={handleSaveUrl}
                className="w-full py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition text-sm mb-4"
              >
                Salvar URL
              </button>

              <div className="border-t border-gray-100 pt-4 space-y-3">
                
                {/* Send Data */}
                <div className="bg-brand-50 p-4 rounded-xl border border-brand-100">
                  <h4 className="font-bold text-brand-900 mb-1 text-sm">Enviar para Planilha</h4>
                  <p className="text-xs text-brand-600 mb-3">Substitui os dados da planilha pelos dados deste celular.</p>
                  <button 
                    onClick={handleSync}
                    disabled={syncStatus === 'loading' || !scriptUrl}
                    className={`w-full py-3 rounded-lg font-bold text-white flex items-center justify-center gap-2 transition ${
                      syncStatus === 'loading' ? 'bg-brand-400 cursor-wait' :
                      syncStatus === 'success' ? 'bg-green-500' :
                      syncStatus === 'error' ? 'bg-red-500' :
                      'bg-brand-600 hover:bg-brand-700 shadow-md'
                    }`}
                  >
                    {syncStatus === 'loading' && 'Enviando...'}
                    {syncStatus === 'success' && 'Enviado!'}
                    {syncStatus === 'error' && 'Erro'}
                    {syncStatus === 'idle' && (
                      <>
                        <CloudLightning className="w-4 h-4" /> Enviar Dados
                      </>
                    )}
                  </button>
                </div>

                {/* Import Data */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <h4 className="font-bold text-gray-900 mb-1 text-sm">Baixar da Planilha</h4>
                  <p className="text-xs text-gray-500 mb-3">Atualiza este celular com novos produtos cadastrados na planilha. Cuidado: substitui dados locais.</p>
                  <button 
                    onClick={handleImport}
                    disabled={importStatus === 'loading' || !scriptUrl}
                    className={`w-full py-3 rounded-lg font-bold text-white flex items-center justify-center gap-2 transition ${
                      importStatus === 'loading' ? 'bg-gray-400 cursor-wait' :
                      importStatus === 'success' ? 'bg-green-500' :
                      importStatus === 'error' ? 'bg-red-500' :
                      'bg-gray-800 hover:bg-gray-900 shadow-md'
                    }`}
                  >
                    {importStatus === 'loading' && 'Baixando...'}
                    {importStatus === 'success' && 'Atualizado!'}
                    {importStatus === 'error' && 'Erro'}
                    {importStatus === 'idle' && (
                      <>
                        <Download className="w-4 h-4" /> Importar Dados
                      </>
                    )}
                  </button>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;