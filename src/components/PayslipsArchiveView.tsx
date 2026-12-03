import { useState } from 'react';
import { Check, Download, Eye, FileSpreadsheet, Search } from 'lucide-react';
import {
  exportAllPayslipsPDF,
  exportPayrollWorkbookExcel,
  exportPayslipPDF,
} from '../lib/exportEngine.ts';
import { formatCOP, formatShortDate } from '../lib/payrollEngine.ts';
import type { PayrollDatabase, PayrollPeriod, Payslip } from '../types/payroll.ts';
import { StatusIndicator } from './StatusBadge.tsx';

interface PayslipsArchiveViewProps {
  db: PayrollDatabase;
  period: PayrollPeriod;
  onPreviewPayslip: (payslip: Payslip) => void;
  onMarkPayslipPaid: (periodKey: string, payslipId: string) => Promise<void>;
}

export function PayslipsArchiveView({
  db,
  period,
  onPreviewPayslip,
  onMarkPayslipPaid,
}: PayslipsArchiveViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Pagado' | 'Pendiente'>('Todos');

  const filtered = period.payslips.filter((p) => {
    const matchesSearch =
      p.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      p.receiptNumber.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'Todos' || p.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142044]">
            Desprendibles de Pago — {period.label}
          </h1>
          <p className="text-sm text-[#68799E] mt-1">
            Comprobantes individuales en PDF generados automáticamente por cada liquidación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportPayrollWorkbookExcel(db, period)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#142044] bg-white border border-[#E1E6F5] rounded-lg hover:bg-[#F4F6FF] cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#3425F5]" />
            <span>Exportar Excel</span>
          </button>
          <button
            type="button"
            onClick={() => exportAllPayslipsPDF(period, db.company)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3425F5] rounded-lg hover:bg-[#2A1DD4] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Descargar Todos en PDF</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E1E6F5] rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-[#E1E6F5]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-[#94A3BD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por folio o trabajador..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E1E6F5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#3425F5]"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#EEF0FF] rounded-lg self-start">
            {(['Todos', 'Pagado', 'Pendiente'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white text-[#142044] shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)]'
                    : 'text-[#68799E] hover:text-[#142044]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E6F5] bg-[#F4F6FF] text-xs font-medium text-[#68799E]">
                <th className="py-3 px-4 whitespace-nowrap">Comprobante</th>
                <th className="py-3 px-4 whitespace-nowrap">Trabajador</th>
                <th className="py-3 px-4 whitespace-nowrap">Cuenta Abono</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Devengado</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Deducciones</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Neto Pagado</th>
                <th className="py-3 px-4 whitespace-nowrap">Emisión</th>
                <th className="py-3 px-4 whitespace-nowrap">Estado</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E6F5] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 px-4 text-center text-[#68799E]">
                    No hay desprendibles de pago en este período.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F4F6FF]/80">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-[#142044] whitespace-nowrap">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#142044] whitespace-nowrap">
                        {p.employeeName}
                      </div>
                      <div className="text-xs text-[#68799E] whitespace-nowrap">
                        {p.department} · {p.employeeRole}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#68799E] whitespace-nowrap">
                      {p.bankName} {p.bankAccountMasked}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#142044] whitespace-nowrap">
                      {formatCOP(p.grossPay)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F45CA5] whitespace-nowrap">
                      -{formatCOP(p.totalDeductions)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#142044] whitespace-nowrap">
                      {formatCOP(p.netPay)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#68799E] whitespace-nowrap">
                      {formatShortDate(p.generatedAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusIndicator status={p.paymentStatus} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {p.paymentStatus === 'Pendiente' && (
                          <button
                            type="button"
                            onClick={() => onMarkPayslipPaid(period.periodKey, p.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#3425F5] bg-white border border-[#E1E6F5] rounded hover:bg-[#EEF0FF] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Pagar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onPreviewPayslip(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#142044] bg-white border border-[#E1E6F5] rounded hover:bg-[#F4F6FF] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Vista</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => exportPayslipPDF(p, db.company)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#101B3A] rounded hover:bg-[#17264A] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      </div>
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
}
