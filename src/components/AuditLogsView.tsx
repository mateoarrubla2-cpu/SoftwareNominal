import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { formatShortDate } from '../lib/payrollEngine.ts';
import type { AuditAction, AuditLogEntry } from '../types/payroll.ts';

interface AuditLogsViewProps {
  logs: AuditLogEntry[];
}

export function AuditLogsView({ logs }: AuditLogsViewProps) {
  const [actionFilter, setActionFilter] = useState<'TODAS' | AuditAction>('TODAS');

  const filtered = logs.filter((l) =>
    actionFilter === 'TODAS' ? true : l.accion === actionFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142044]">
            Bitácora Inmutable de Auditoría
          </h1>
          <p className="text-sm text-[#68799E] mt-1">
            Registro automático de trazabilidad por usuario, rol, entidad afectada, IP de origen y cambios de estado.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[#3425F5] bg-[#EEF0FF] border border-[#E1E6F5] px-3 py-2 rounded-md self-start">
          <ShieldCheck className="w-4 h-4 text-[#3425F5] shrink-0" />
          <span>Registro inmutable · Cuentas bancarias enmascaradas en vistas</span>
        </div>
      </div>

      <div className="bg-white border border-[#E1E6F5] rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-[#E1E6F5]">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EEF0FF] rounded-lg">
            {(['TODAS', 'CREATE', 'UPDATE', 'DELETE', 'LIQUIDATE', 'EMIT'] as const).map(
              (act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setActionFilter(act)}
                  className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                    actionFilter === act
                      ? 'bg-white text-[#142044] shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)]'
                      : 'text-[#68799E] hover:text-[#142044]'
                  }`}
                >
                  {act}
                </button>
              ),
            )}
          </div>
          <span className="text-xs font-mono text-[#68799E]">
            {filtered.length} eventos registrados
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E6F5] bg-[#F4F6FF] text-xs font-medium text-[#68799E]">
                <th className="py-3 px-4 whitespace-nowrap">Fecha / Hora</th>
                <th className="py-3 px-4 whitespace-nowrap">Usuario y Rol</th>
                <th className="py-3 px-4 whitespace-nowrap">Acción</th>
                <th className="py-3 px-4 whitespace-nowrap">Entidad Afectada</th>
                <th className="py-3 px-4 whitespace-nowrap">Datos Anteriores → Nuevos</th>
                <th className="py-3 px-4 whitespace-nowrap">IP Origen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E6F5] text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-[#68799E]">
                    Aún no hay movimientos registrados en la bitácora de auditoría de este espacio.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F4F6FF]/80">
                    <td className="py-3 px-4 font-mono text-[#68799E] tabular-nums whitespace-nowrap">
                      {formatShortDate(log.timestamp)} ·{' '}
                      {log.timestamp.slice(11, 19)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-[#142044]">{log.usuario}</div>
                      <div className="font-mono text-[#68799E]">{log.rol}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#3425F5] whitespace-nowrap">
                      {log.accion}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#142044] whitespace-nowrap">
                      {log.entidadAfectada}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#68799E] max-w-md">
                      <div className="truncate" title={log.datosAnteriores}>
                        Ant: {log.datosAnteriores}
                      </div>
                      <div className="truncate text-[#142044]" title={log.datosNuevos}>
                        Nvo: {log.datosNuevos}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#68799E] whitespace-nowrap">
                      {log.ipOrigen}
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
