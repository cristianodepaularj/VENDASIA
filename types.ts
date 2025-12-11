// Mapeamento exato das colunas da planilha

export interface Produto {
  idProduto: string;
  produto: string; // Nome
  valor: number;
}

export interface Compra {
  idCompra: string;
  data: string;
  produto: string;
  qtde: number;
  tipo: string; // Unidade, Caixa, etc.
}

export interface Estoque {
  idEstoque: string;
  produto: string;
  qtde: number;
  tipo: string;
}

export interface Venda {
  idVenda: string;
  data: string;
  total: number;
  formaPgto: string; // Dinheiro, Cartão, PIX
}

export interface CarrinhoItem {
  idCarrinho: string;
  idVenda: string;
  data: string;
  produto: string;
  qtde: number;
  valor: number;
  total: number;
}

// Interface para o estado global do banco de dados simulado
export interface Database {
  produtos: Produto[];
  compras: Compra[];
  estoque: Estoque[];
  vendas: Venda[];
  carrinho: CarrinhoItem[];
}