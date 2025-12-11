import { Database, Produto, Compra, Estoque, Venda, CarrinhoItem } from './types';

export const syncWithGoogleSheets = async (scriptUrl: string, db: Database) => {
  // Transforma os objetos em arrays de valores na ordem das colunas da planilha
  const payload = {
    // Aba PRODUTOS: ID, Produto, Valor
    produtos: db.produtos.map(p => [p.idProduto, p.produto, p.valor]),
    
    // Aba COMPRAS: ID, Data, Produto, Qtde, Tipo
    compras: db.compras.map(c => [c.idCompra, c.data, c.produto, c.qtde, c.tipo]),
    
    // Aba ESTOQUE: ID, Produto, Qtde, Tipo
    estoque: db.estoque.map(e => [e.idEstoque, e.produto, e.qtde, e.tipo]),
    
    // Aba VENDAS: ID, Data, Total, FormaPgto
    vendas: db.vendas.map(v => [v.idVenda, v.data, v.total, v.formaPgto]),
    
    // Aba CARRINHO: ID, ID Venda, Data, Produto, Qtde, Valor, Total
    carrinho: db.carrinho.map(c => [c.idCarrinho, c.idVenda, c.data, c.produto, c.qtde, c.valor, c.total])
  };

  try {
    // Usamos text/plain para evitar problemas de CORS (Preflight) com o Google Apps Script
    const response = await fetch(scriptUrl, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error('Falha na comunicação com a planilha');
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Erro ao sincronizar:', error);
    throw error;
  }
};

export const fetchFromGoogleSheets = async (scriptUrl: string): Promise<Database> => {
  try {
    const response = await fetch(scriptUrl, {
      method: 'GET',
      mode: 'cors'
    });

    if (!response.ok) {
      throw new Error('Falha ao baixar dados da planilha');
    }

    const data = await response.json();

    // Mapeia os Arrays recebidos (Rows) de volta para Objetos
    // É crucial que a ordem das colunas na planilha corresponda a esta ordem de índices
    
    const produtos: Produto[] = (data.produtos || []).map((row: any[]) => ({
      idProduto: String(row[0]),
      produto: String(row[1]),
      valor: Number(row[2])
    }));

    const compras: Compra[] = (data.compras || []).map((row: any[]) => ({
      idCompra: String(row[0]),
      data: String(row[1]), // O Google pode retornar data formatada, idealmente use strings ISO na planilha
      produto: String(row[2]),
      qtde: Number(row[3]),
      tipo: String(row[4])
    }));

    const estoque: Estoque[] = (data.estoque || []).map((row: any[]) => ({
      idEstoque: String(row[0]),
      produto: String(row[1]),
      qtde: Number(row[2]),
      tipo: String(row[3])
    }));

    const vendas: Venda[] = (data.vendas || []).map((row: any[]) => ({
      idVenda: String(row[0]),
      data: String(row[1]),
      total: Number(row[2]),
      formaPgto: String(row[3])
    }));

    const carrinho: CarrinhoItem[] = (data.carrinho || []).map((row: any[]) => ({
      idCarrinho: String(row[0]),
      idVenda: String(row[1]),
      data: String(row[2]),
      produto: String(row[3]),
      qtde: Number(row[4]),
      valor: Number(row[5]),
      total: Number(row[6])
    }));

    return {
      produtos,
      compras,
      estoque,
      vendas,
      carrinho
    };

  } catch (error) {
    console.error('Erro ao importar:', error);
    throw error;
  }
};