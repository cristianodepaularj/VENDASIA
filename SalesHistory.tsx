import React, { useState, useMemo } from 'react';
import { Database } from './types';
import { FileText, Calendar, CreditCard, Filter, TrendingUp, DollarSign, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface SalesHistoryProps {
  db: Database;
}

const SalesHistory: React.FC<SalesHistoryProps> = ({ db }) => {
  // Define datas iniciais (padrão: primeiros dia do mês até hoje)
  const today = new Date().toISOString().split('T')[0];
  const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(today);

  // Filtra as vendas baseado no intervalo
  const filteredSales = useMemo(() => {
    return db.vendas
      .filter(v => v.data >= startDate && v.data <= endDate)
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
  }, [db.vendas, startDate, endDate]);

  // Cálculos do Relatório
  const stats = useMemo(() => {
    const totalRevenue = filteredSales.reduce((acc, curr) => acc + curr.total, 0);
    const totalCount = filteredSales.length;
    const averageTicket = totalCount > 0 ? totalRevenue / totalCount : 0;
    
    // Agrupar por Método de Pagamento
    const byPayment = filteredSales.reduce((acc: Record<string, number>, curr) => {
      acc[curr.formaPgto] = (acc[curr.formaPgto] || 0) + curr.total;
      return acc;
    }, {});

    return { totalRevenue, totalCount, averageTicket, byPayment };
  }, [filteredSales]);

  // Dados para o Gráfico (Agrupado por dia)
  const chartData = useMemo(() => {
    const dailyData: Record<string, number> = {};
    
    // Inicializa o mapa com as datas filtradas (opcional, aqui simplificado apenas com dados existentes)
    filteredSales.forEach(sale => {
      // Formata data para DD/MM
      const dateObj = new Date(sale.data);
      // Ajuste de fuso horário simples para visualização correta
      const dateKey = `${dateObj.getUTCDate().toString().padStart(2, '0')}/${(dateObj.getUTCMonth() + 1).toString().padStart(2, '0')}`;
      dailyData[dateKey] = (dailyData[dateKey] || 0) + sale.total;
    });

    // Converte para array e inverte para ficar cronológico (pois filteredSales está decrescente)
    return Object.entries(dailyData)
      .map(([date, total]) => ({ date, total }))
      .reverse();
  }, [filteredSales]);

  return (
    <div className="space-y-6">
       {/* Header e Filtros */}
       <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
         <div>
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FileText className="w-5 h-5 text-brand-600" />
              Relatórios & Histórico
            </h2>
            <p className="text-sm text-gray-500">Analise o desempenho de vendas</p>
         </div>
         
         <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border border-gray-200">
            <div className="flex flex-col">
              <label className="text-[10px] uppercase font-bold text-gray-500 pl-1">De</label>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-sm font-medium text-gray-800 outline-none p-1"
              />
            </div>
            <div className="h-8 w-px bg-gray-300 mx-1"></div>
            <div className="flex flex-col">
              <label className="text-[10px] uppercase font-bold text-gray-500 pl-1">Até</label>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-sm font-medium text-gray-800 outline-none p-1"
              />
            </div>
            <button className="bg-brand-600 text-white p-2 rounded-md hover:bg-brand-700 ml-2">
              <Filter className="w-4 h-4" />
            </button>
         </div>
       </div>

       {/* Cards de Resumo */}
       <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
         <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-2">
              <div className="p-2 bg-green-100 rounded-lg text-green-600">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-400 bg-gray-50 px-2 py-1 rounded-full">PERÍODO</span>
            </div>
            <p className="text-sm text-gray-500 font-medium">Faturamento Total</p>
            <h3 className="text-2xl font-bold text-gray-900">
              {stats.totalRevenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </h3>
         </div>

         <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-2">
              <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
            <p className="text-sm text-gray-500 font-medium">Quantidade de Vendas</p>
            <h3 className="text-2xl font-bold text-gray-900">{stats.totalCount}</h3>
         </div>

         <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-2">
              <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <p className="text-sm text-gray-500 font-medium">Ticket Médio</p>
            <h3 className="text-2xl font-bold text-gray-900">
              {stats.averageTicket.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </h3>
         </div>
       </div>

       {/* Gráfico */}
       {chartData.length > 0 && (
         <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 h-64">
           <h3 className="text-sm font-bold text-gray-700 mb-4">Evolução Diária</h3>
           <ResponsiveContainer width="100%" height="100%">
             <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
               <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
               <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 12, fill: '#9ca3af'}} 
                  dy={10}
               />
               <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 12, fill: '#9ca3af'}}
                  tickFormatter={(value) => `R$${value}`}
               />
               <Tooltip 
                 cursor={{fill: '#f3f4f6'}}
                 contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                 formatter={(value: number) => [value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), 'Vendas']}
               />
               <Bar dataKey="total" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={40} />
             </BarChart>
           </ResponsiveContainer>
         </div>
       )}

       {/* Tabela Detalhada */}
       <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
         <div className="p-4 border-b border-gray-100 bg-gray-50">
            <h3 className="text-sm font-bold text-gray-700">Detalhes das Transações</h3>
         </div>
         <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-white border-b border-gray-100 text-xs uppercase font-medium text-gray-500">
              <tr>
                <th className="px-6 py-4">ID / Data</th>
                <th className="px-6 py-4">Pagamento</th>
                <th className="px-6 py-4 text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center">
                      <Filter className="w-8 h-8 mb-2 opacity-50" />
                      <p>Nenhuma venda encontrada neste período.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.idVenda} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4">
                      <div className="font-mono text-xs text-gray-400 mb-1">#{sale.idVenda.slice(0, 6)}</div>
                      <div className="flex items-center gap-2 text-gray-900 font-medium">
                         <Calendar className="w-3 h-3 text-gray-400" />
                         {new Date(sale.data).toLocaleDateString('pt-BR')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                        <CreditCard className="w-3 h-3" />
                        {sale.formaPgto}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-bold text-gray-900 text-base">
                        {sale.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
         </div>
       </div>
    </div>
  );
};

export default SalesHistory;