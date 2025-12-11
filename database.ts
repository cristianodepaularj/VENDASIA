import { Database, Produto, Compra, Estoque, Venda, CarrinhoItem } from './types';

const DB_KEY = 'app_estoque_data_v1';

const initialData: Database = {
  produtos: [
    { idProduto: '1', produto: 'Camiseta Básica', valor: 29.90 },
    { idProduto: '2', produto: 'Calça Jeans', valor: 89.90 },
    { idProduto: '3', produto: 'Tênis Esportivo', valor: 159.90 },
  ],
  compras: [],
  estoque: [
    { idEstoque: '1', produto: 'Camiseta Básica', qtde: 50, tipo: 'UN' },
    { idEstoque: '2', produto: 'Calça Jeans', qtde: 20, tipo: 'UN' },
    { idEstoque: '3', produto: 'Tênis Esportivo', qtde: 15, tipo: 'PAR' },
  ],
  vendas: [],
  carrinho: []
};

// Carrega dados do localStorage ou inicia com dados de exemplo
export const loadDatabase = (): Database => {
  const stored = localStorage.getItem(DB_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  return initialData;
};

export const saveDatabase = (db: Database) => {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
};

// Funções Auxiliares de Gerador de ID
export const generateId = () => Math.random().toString(36).substr(2, 9);
export const getCurrentDate = () => new Date().toISOString().split('T')[0];

// Atualiza o estoque baseado em uma venda ou compra
// NOTA: Na planilha real, isso seria feito via fórmulas ou script. Aqui fazemos via lógica de JS.
export const updateEstoque = (currentDb: Database, produtoNome: string, qtdeChange: number, tipo: string): Estoque[] => {
  const existingIndex = currentDb.estoque.findIndex(e => e.produto === produtoNome);
  let newEstoque = [...currentDb.estoque];

  if (existingIndex >= 0) {
    newEstoque[existingIndex] = {
      ...newEstoque[existingIndex],
      qtde: newEstoque[existingIndex].qtde + qtdeChange
    };
  } else if (qtdeChange > 0) {
    // Se não existe e estamos adicionando, cria novo
    newEstoque.push({
      idEstoque: generateId(),
      produto: produtoNome,
      qtde: qtdeChange,
      tipo: tipo || 'UN'
    });
  }
  
  return newEstoque;
};