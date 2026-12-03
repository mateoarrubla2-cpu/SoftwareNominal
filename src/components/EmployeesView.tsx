import { useRef, useState, type FormEvent } from 'react';
import { Download, FileSpreadsheet, FileUp, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { CiiuSelector, type CiiuActivity } from './CiiuSelector.tsx';
import {
  calculateAccruedVacationDays,
  formatCOP,
  formatShortDate,
  maskBankAccount,
  maskDocumentId,
} from '../lib/payrollEngine.ts';
import type {
  ArlRiskLevel,
  BenefitPlan,
  ContractType,
  Department,
  Employee,
  EmployeeStatus,
  LegislationParams,
} from '../types/payroll.ts';
import { StatusIndicator } from './StatusBadge.tsx';

interface EmployeesViewProps {
  employees: Employee[];
  benefits: BenefitPlan[];
  legislation: LegislationParams;
  onCreateEmployee: (emp: Omit<Employee, 'id'>) => Promise<void>;
  onUpdateEmployee: (id: string, patch: Partial<Employee>) => Promise<void>;
  onDeleteEmployee: (id: string) => Promise<void>;
}

const DEPARTMENTS: Department[] = [
  'Investigación Textil',
  'Diseño y Patronaje',
  'Confección Avanzada',
  'Innovación y Materiales',
  'Gestión Administrativa',
  'Calidad y Metrología',
];

export function EmployeesView({
  employees,
  benefits,
  legislation,
  onCreateEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
}: EmployeesViewProps) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'Todos' | Department>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImportDropTarget, setIsImportDropTarget] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [role, setRole] = useState('');
  const [ciiuActivity, setCiiuActivity] = useState<CiiuActivity | null>(null);
  const [department, setDepartment] = useState<Department>('Investigación Textil');
  const [contractType, setContractType] = useState<ContractType>('Término Indefinido');
  const [hireDate, setHireDate] = useState('2026-01-15');
  const [contractEndDate, setContractEndDate] = useState('');
  const [baseSalary, setBaseSalary] = useState('3200000');
  const [arlRiskLevel, setArlRiskLevel] = useState<ArlRiskLevel>(1);
  const [bankName, setBankName] = useState('Bancolombia');
  const [bankAccountNumber, setBankAccountNumber] = useState('23400001234');
  const [status, setStatus] = useState<EmployeeStatus>('Activo');
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>(['BEN-01']);

  const filtered = employees.filter((e) => {
    const matchesSearch =
      e.fullName.toLowerCase().includes(search.toLowerCase()) ||
      e.role.toLowerCase().includes(search.toLowerCase()) ||
      (e.ciiuCode ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (e.ciiuActivity ?? '').toLowerCase().includes(search.toLowerCase()) ||
      e.documentId.includes(search);
    const matchesDept = deptFilter === 'Todos' || e.department === deptFilter;
    return matchesSearch && matchesDept;
  });

  function openNewModal() {
    setEditingEmployee(null);
    setFullName('');
    setEmail('');
    setDocumentId('');
    setRole('');
    setCiiuActivity(null);
    setDepartment('Investigación Textil');
    setContractType('Término Indefinido');
    setHireDate(new Date().toISOString().split('T')[0]);
    setContractEndDate('');
    setBaseSalary('3200000');
    setArlRiskLevel(1);
    setBankName('Bancolombia');
    setBankAccountNumber('23400001234');
    setStatus('Activo');
    setSelectedBenefits(['BEN-01']);
    setModalOpen(true);
  }

  function openEditModal(emp: Employee) {
    setEditingEmployee(emp);
    setFullName(emp.fullName);
    setEmail(emp.email);
    setDocumentId(emp.documentId);
    setRole(emp.role);
    setCiiuActivity(emp.ciiuCode && emp.ciiuActivity ? {
      code: emp.ciiuCode,
      description: emp.ciiuActivity,
      function: emp.ciiuActivity,
    } : null);
    setDepartment(emp.department);
    setContractType(emp.contractType);
    setHireDate(emp.hireDate);
    setContractEndDate(emp.contractEndDate ?? '');
    setBaseSalary(String(emp.baseSalary));
    setArlRiskLevel(emp.arlRiskLevel);
    setBankName(emp.bankName);
    setBankAccountNumber(emp.bankAccountNumber);
    setStatus(emp.status);
    setSelectedBenefits(emp.benefitIds);
    setModalOpen(true);
  }

  function toggleBenefit(id: string) {
    setSelectedBenefits((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Omit<Employee, 'id'> = {
        fullName: fullName.trim(),
        email: email.trim(),
        documentId: documentId.trim(),
        role: role.trim(),
        ciiuCode: ciiuActivity?.code,
        ciiuActivity: ciiuActivity?.description,
        department,
        contractType,
        hireDate,
        contractEndDate:
          contractType === 'Término Fijo' && contractEndDate
            ? contractEndDate
            : null,
        baseSalary: Math.max(0, Number(baseSalary) || 0),
        arlRiskLevel,
        bankName: bankName.trim() || 'Bancolombia',
        bankAccountNumber: bankAccountNumber.trim() || '0000',
        usedVacationDays: editingEmployee?.usedVacationDays ?? 0,
        compensatedVacationDays: editingEmployee?.compensatedVacationDays ?? 0,
        status,
        benefitIds: selectedBenefits,
      };
      if (editingEmployee) {
        await onUpdateEmployee(editingEmployee.id, payload);
      } else {
        await onCreateEmployee(payload);
      }
      setModalOpen(false);
    } catch {
      // El toast global muestra el mensaje de error
    } finally {
      setSaving(false);
    }
  }

  async function handleExcelImport(file: File) {
    setImporting(true);
    setImportMessage(null);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) throw new Error('El archivo no contiene hojas.');
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName], { defval: '' });
      if (!rows.length) throw new Error('La hoja seleccionada está vacía.');

      let imported = 0;
      let rejected = 0;
      for (const row of rows) {
        const fullNameValue = String(row.nombre ?? row.Nombre ?? row.fullName ?? row.full_name ?? '').trim();
        const documentValue = String(row.documento ?? row.Documento ?? row.documentId ?? row.cedula ?? '').trim();
        if (!fullNameValue || !documentValue) {
          rejected += 1;
          continue;
        }

        const payload: Omit<Employee, 'id'> = {
          fullName: fullNameValue,
          email: String(row.correo ?? row.email ?? '').trim() || `${documentValue}@soy.sena.edu.co`,
          documentId: documentValue,
          role: String(row.cargo ?? row.role ?? 'Trabajador').trim(),
          department: DEPARTMENTS.includes(String(row.area ?? row.department) as Department)
            ? (String(row.area ?? row.department) as Department)
            : 'Gestión Administrativa',
          contractType: 'Término Indefinido',
          hireDate: String(row.fecha_ingreso ?? row.hireDate ?? new Date().toISOString().split('T')[0]).slice(0, 10),
          contractEndDate: null,
          baseSalary: Math.max(0, Number(row.salario_base ?? row.salario ?? row.baseSalary ?? 0) || 0),
          arlRiskLevel: 1,
          bankName: 'Bancolombia',
          bankAccountNumber: '0000',
          usedVacationDays: 0,
          compensatedVacationDays: 0,
          status: String(row.estado ?? row.status ?? 'Activo').toLowerCase().includes('inactiv') ? 'Retirado' : 'Activo',
          benefitIds: ['BEN-01'],
          ciiuCode: String(row.ciiu ?? row.ciiuCode ?? row.codigo_ciiu ?? '').trim() || undefined,
          ciiuActivity: String(row.actividad_ciiu ?? row.ciiuActivity ?? '').trim() || undefined,
        };

        await onCreateEmployee(payload);
        imported += 1;
      }

      setImportMessage(`${imported} trabajador(es) importado(s)${rejected ? ` · ${rejected} fila(s) omitida(s)` : ''}.`);
      setImportFile(null);
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : 'No fue posible importar el archivo.');
    } finally {
      setImporting(false);
    }
  }

  function downloadImportTemplate() {
    const sheet = XLSX.utils.aoa_to_sheet([[
      'nombre', 'documento', 'correo', 'cargo', 'ciiu', 'actividad_ciiu',
      'area', 'salario_base', 'fecha_ingreso', 'estado',
    ]]);
    sheet['!cols'] = [
      { wch: 28 }, { wch: 16 }, { wch: 32 }, { wch: 28 }, { wch: 12 },
      { wch: 52 }, { wch: 28 }, { wch: 16 }, { wch: 16 }, { wch: 14 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Trabajadores');
    XLSX.writeFile(workbook, 'plantilla-trabajadores-inamoc.xlsx');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142044]">
            Directorio de Trabajadores y Contratos
          </h1>
          <p className="text-sm text-[#68799E] mt-1">
            Gestión de personal INAMOD · SENA, nivel de riesgo ARL, cuentas enmascaradas y beneficios asignados.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="sr-only"
            onChange={(event) => {
              setImportFile(event.target.files?.[0] ?? null);
              setImportMessage(null);
              event.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1E6F5] bg-white px-3 py-2 text-sm font-medium text-[#142044] transition-colors hover:bg-[#F4F6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Upload className="w-4 h-4" />
            Importar Excel
          </button>
          <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3425F5] rounded-lg hover:bg-[#2A1DD4] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Trabajador</span>
        </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E1E6F5] bg-white" aria-labelledby="employee-import-title">
        <div className="flex flex-col gap-3 border-b border-[#E1E6F5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="employee-import-title" className="text-base font-semibold text-[#142044]">Importar trabajadores</h2>
            <p className="mt-1 text-sm text-[#68799E]">Carga varios registros desde una hoja de cálculo y revisa el resultado antes de continuar.</p>
          </div>
          <button
            type="button"
            onClick={downloadImportTemplate}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg border border-[#E1E6F5] bg-white px-3 py-2 text-sm font-medium text-[#142044] hover:bg-[#F4F6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:self-auto"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Descargar plantilla
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <div
            onDragEnter={(event) => { event.preventDefault(); setIsImportDropTarget(true); }}
            onDragOver={(event) => { event.preventDefault(); setIsImportDropTarget(true); }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsImportDropTarget(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsImportDropTarget(false);
              const file = event.dataTransfer.files?.[0];
              if (file) {
                setImportFile(file);
                setImportMessage(null);
              }
            }}
            className={`flex min-h-44 flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors sm:min-h-48 ${isImportDropTarget ? 'border-[#3425F5] bg-[#EEF0FF]' : 'border-[#E1E6F5] bg-[#F4F6FF]/70 hover:border-[#3425F5] hover:bg-[#EEF0FF]/50'}`}
          >
            {importFile ? (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#C9F5EA] text-[#0A7A63]">
                  <FileSpreadsheet className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="max-w-full break-all text-sm font-semibold text-[#142044]">{importFile.name}</p>
                <p className="mt-1 text-sm text-[#68799E]">{(importFile.size / (1024 * 1024)).toFixed(2)} MB · Listo para importar</p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="min-h-10 rounded-lg border border-[#E1E6F5] bg-white px-3 py-2 text-sm font-medium text-[#142044] hover:bg-[#F4F6FF]"
                  >
                    Cambiar archivo
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExcelImport(importFile)}
                    disabled={importing}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#3425F5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2A1DD4] disabled:cursor-wait disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    {importing ? 'Importando…' : 'Importar trabajadores'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportFile(null)}
                    disabled={importing}
                    aria-label="Quitar archivo seleccionado"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E1E6F5] bg-white text-[#68799E] hover:bg-[#F4F6FF] disabled:opacity-50"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${isImportDropTarget ? 'bg-[#3425F5] text-white' : 'bg-white text-[#3425F5] shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)] ring-1 ring-[#E1E6F5]'}`}>
                  <FileUp className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-base font-semibold text-[#142044]">{isImportDropTarget ? 'Suelta la hoja de cálculo aquí' : 'Arrastra tu archivo aquí'}</p>
                <p className="mt-1 text-sm text-[#68799E]">o selecciónalo desde tu dispositivo</p>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="mt-3 min-h-10 rounded-lg border border-[#E1E6F5] bg-white px-4 py-2 text-sm font-semibold text-[#142044] hover:bg-[#F4F6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Seleccionar archivo
                </button>
                <p className="mt-3 text-xs text-[#68799E]">Ningún archivo seleccionado · Excel (.xlsx, .xls) o CSV</p>
              </>
            )}
          </div>
          <p className="mt-3 text-xs leading-5 text-[#68799E]">
            Columnas requeridas: <span className="font-medium text-[#142044]">nombre y documento</span>. También puedes incluir cargo, CIIU, actividad económica, correo, área, salario base, fecha de ingreso y estado.
          </p>
          {importMessage && (
            <div className="mt-3 rounded-lg border border-[#E1E6F5] bg-white px-4 py-3 text-sm text-[#142044]" role="status">
              {importMessage}
            </div>
          )}
        </div>
      </section>

      <div className="bg-white border border-[#E1E6F5] rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b border-[#E1E6F5]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-[#94A3BD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, cédula o cargo..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E1E6F5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#3425F5]"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as 'Todos' | Department)}
            className="px-3 py-2 text-sm border border-[#E1E6F5] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3425F5]"
          >
            <option value="Todos">Todas las áreas</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <div className="sm:ml-auto text-xs text-[#68799E] font-mono tabular-nums">
            {filtered.length} de {employees.length} trabajadores
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E6F5] bg-[#F4F6FF] text-xs font-medium text-[#68799E]">
                <th className="py-3 px-4 whitespace-nowrap">Trabajador</th>
                <th className="py-3 px-4 whitespace-nowrap">Contrato / Área</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Salario Básico</th>
                <th className="py-3 px-4 whitespace-nowrap">ARL / Cuenta</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Vac. Disponibles</th>
                <th className="py-3 px-4 whitespace-nowrap">Estado</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E6F5] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-[#68799E]">
                    {employees.length === 0
                      ? 'Este panel está en blanco. Haz clic en "Nuevo Trabajador" para registrar tu primer trabajador de práctica.'
                      : 'No hay trabajadores que coincidan con el filtro seleccionado.'}
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const accrued = calculateAccruedVacationDays(
                    emp.hireDate,
                    '2026-11-17',
                    legislation.vacacionesDiasPorAno,
                  );
                  const avail = Math.max(
                    0,
                    Math.round(
                      (accrued - emp.usedVacationDays - emp.compensatedVacationDays) * 10,
                    ) / 10,
                  );
                  return (
                    <tr key={emp.id} className="hover:bg-[#F4F6FF]/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#142044] whitespace-nowrap">
                          {emp.fullName}
                        </div>
                        <div className="text-xs text-[#68799E]">
                          <span className="font-mono">C.C. {maskDocumentId(emp.documentId)}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{emp.role}</span>
                        </div>
                        {(emp.ciiuCode || emp.ciiuActivity) && (
                          <div className="mt-1 max-w-md text-xs leading-5 text-[#68799E]">
                            {emp.ciiuCode && <span className="font-mono font-semibold text-[#3425F5]">CIIU {emp.ciiuCode}</span>}
                            {emp.ciiuCode && emp.ciiuActivity && <span aria-hidden="true"> · </span>}
                            {emp.ciiuActivity && <span>{emp.ciiuActivity}</span>}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-[#142044]">{emp.department}</div>
                        <div className="text-xs text-[#68799E]">
                          {emp.contractType} · {formatShortDate(emp.hireDate)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#142044] whitespace-nowrap">
                        {formatCOP(emp.baseSalary)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-mono text-[#142044]">
                          Riesgo ARL N.{emp.arlRiskLevel} ({legislation.arlRates[emp.arlRiskLevel]}%)
                        </div>
                        <div className="text-xs font-mono text-[#68799E]">
                          {emp.bankName} {maskBankAccount(emp.bankAccountNumber)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#3425F5] whitespace-nowrap">
                        {avail} d
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusIndicator status={emp.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(emp)}
                            className="p-1.5 text-[#68799E] hover:text-[#142044] border border-[#E1E6F5] rounded hover:bg-[#F4F6FF] cursor-pointer"
                            title="Editar trabajador"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEmployee(emp.id)}
                            className="p-1.5 text-[#F45CA5] hover:text-[#D93B87] border border-[#E1E6F5] rounded hover:bg-[#FDE7F1] cursor-pointer"
                            title="Eliminar trabajador"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3A]/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white border border-[#E1E6F5] rounded-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E1E6F5]">
              <h2 className="text-base font-semibold text-[#142044]">
                {editingEmployee
                  ? `Editar Trabajador · ${editingEmployee.id}`
                  : 'Registrar Nuevo Trabajador'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#68799E] hover:text-[#142044] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Nombre Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Cédula de Ciudadanía
                  </label>
                  <input
                    type="text"
                    required
                    value={documentId}
                    onChange={(e) => setDocumentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E1E6F5] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Correo Institucional
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Cargo / ocupación del trabajador
                  </label>
                  <input
                    type="text"
                    required
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Ej. Auxiliar contable, analista de nómina…"
                    className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md"
                  />
                </div>
                <div className="sm:col-span-2 rounded-xl border border-[#E1E6F5] bg-[#F4F6FF]/70 p-4">
                  <CiiuSelector
                    value={ciiuActivity}
                    onChange={setCiiuActivity}
                    label="Actividad económica CIIU de la empresa"
                    hint="Clasifica la actividad de la empresa y no reemplaza el cargo individual. Busca por código o nombre en el catálogo de Positiva publicado en Datos Abiertos Colombia (referencias DANE/DIAN)."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Área / Línea INAMOD
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as Department)}
                    className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Tipo de Contrato
                  </label>
                  <select
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value as ContractType)}
                    className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md bg-white"
                  >
                    <option value="Término Indefinido">Término Indefinido</option>
                    <option value="Término Fijo">Término Fijo</option>
                    <option value="Obra o Labor">Obra o Labor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Fecha de Ingreso
                  </label>
                  <input
                    type="date"
                    required
                    value={hireDate}
                    onChange={(e) => setHireDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E1E6F5] rounded-md"
                  />
                </div>
                {contractType === 'Término Fijo' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#142044] mb-1">
                      Vencimiento Contrato
                    </label>
                    <input
                      type="date"
                      value={contractEndDate}
                      onChange={(e) => setContractEndDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E1E6F5] rounded-md"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#142044] mb-1">
                      Estado
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as EmployeeStatus)}
                      className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md bg-white"
                    >
                      <option value="Activo">Activo</option>
                      <option value="Vacaciones">Vacaciones</option>
                      <option value="Retirado">Retirado</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Salario Básico Mensual (COP)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E1E6F5] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Nivel de Riesgo ARL
                  </label>
                  <select
                    value={arlRiskLevel}
                    onChange={(e) => setArlRiskLevel(Number(e.target.value) as ArlRiskLevel)}
                    className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md bg-white"
                  >
                    {([1, 2, 3, 4, 5] as ArlRiskLevel[]).map((n) => (
                      <option key={n} value={n}>
                        Nivel {n} ({legislation.arlRates[n]}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Banco
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E1E6F5] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142044] mb-1">
                    Número de Cuenta
                  </label>
                  <input
                    type="text"
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E1E6F5] rounded-md"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E1E6F5]">
                <p className="text-xs font-semibold text-[#142044] mb-2">
                  Beneficios Adicionales Asignados
                </p>
                {benefits.length === 0 ? (
                  <p className="text-xs text-[#68799E]">
                    No hay beneficios adicionales creados aún (puedes crearlos luego en Prestaciones y Beneficios).
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {benefits.map((b) => (
                      <label
                        key={b.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-[#E1E6F5] text-sm cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={selectedBenefits.includes(b.id)}
                            onChange={() => toggleBenefit(b.id)}
                            className="accent-teal-700"
                          />
                          <span className="truncate">{b.name}</span>
                        </span>
                        <span className="font-mono text-xs text-[#68799E] shrink-0">
                          {formatCOP(b.monthlyAmount)}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E1E6F5]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#142044] bg-white border border-[#E1E6F5] rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#3425F5] rounded-lg hover:bg-[#2A1DD4] cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Guardar Trabajador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
