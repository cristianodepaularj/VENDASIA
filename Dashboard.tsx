import React from 'react';
import { Database } from './types';
import { DollarSign, Package, TrendingUp, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  db: Database;
}

const Dashboard: React.FC<DashboardProps> = ({ db }) => {
  // Calculations
  const totalSales = db.vendas.reduce((acc, curr) => acc + curr.total, 0);
  const totalItemsInStock = db.estoque.reduce((acc, curr) => acc + curr.qtde, 0);
  const lowStockItems = db.estoque.filter(item => item.qtde < 10).length;
  const recentSales = db.vendas.slice(-5).reverse();

  // Chart Data: Sales by Product (aggregated from Carrinho)
  const salesByProduct = db.carrinho.reduce((acc: Record<string, number>, item) => {
    const currentTotal = acc[item.produto] || 0;
    acc[item.produto] = currentTotal + item.total;
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(salesByProduct)
    .map(([name, value]) => ({ name, value: Number(value) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5); // Top 5

  const COLORS = ['#4f46e5', '#818cf8', '#c7d2fe', '#e0e7ff', '#6366f1'];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Sales */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <DollarSign className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Vendas Totais</span>
          </div>
          <span className="text-2xl font-bold text-gray-900">
            {totalSales.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </span>
        </div>

        {/* Card 2: Stock Count */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Package className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Em Estoque</span>
          </div>
          <span className="text-2xl font-bold text-gray-900">{totalItemsInStock} itens</span>
        </div>

        {/* Card 3: Low Stock */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center gap-2 text-orange-500 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider text-orange-600">Estoque Baixo</span>
          </div>
          <span className="text-2xl font-bold text-orange-600">{lowStockItems} alertas</span>
        </div>
        
         {/* Card 4: Last Sale */}
         <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center gap-2 text-green-500 mb-2">
            <TrendingUp className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider text-green-600">Última Venda</span>
          </div>
          <span className="text-2xl font-bold text-green-600">
            {recentSales[0]?.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) || 'R$ 0,00'}
          </span>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Top Produtos por Faturamento</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
              <Tooltip 
                formatter={(value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                cursor={{fill: 'transparent'}}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Transactions List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="text-sm font-bold text-gray-700 uppercase">Vendas Recentes</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {recentSales.length === 0 ? (
            <div className="p-4 text-center text-gray-500">Nenhuma venda registrada.</div>
          ) : (
            recentSales.map((sale) => (
              <div key={sale.idVenda} className="p-4 flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-900">Venda #{sale.idVenda.slice(0,6)}</p>
                  <p className="text-xs text-gray-500">{new Date(sale.data).toLocaleDateString('pt-BR')} • {sale.formaPgto}</p>
                </div>
                <span className="font-bold text-brand-600">
                  {sale.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;