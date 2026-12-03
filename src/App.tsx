import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Eye,
  FileBarChart2,
  FileCheck2,
  FileCode2,
  Gift,
  GraduationCap,
  HardDrive,
  Layers,
  LogOut,
  Menu,
  Receipt,
  RotateCcw,
  Settings,
  ShieldAlert,
  UserMinus,
  Users,
  X,
} from 'lucide-react';

import { Chatbot } from './components/Chatbot.jsx';
import { Login } from './pages/Login.tsx';
import { useAuth } from './contexts/AuthContext.tsx';
import { AppLayout } from './components/layout/AppLayout';
import { AdminSenaView } from './components/AdminSenaView.tsx';
import { AuditLogsView } from './components/AuditLogsView.tsx';
import { CalendarView } from './components/CalendarView.tsx';
import { CompanySettingsModal } from './components/CompanySettingsModal.tsx';
import { ElectronicPayrollView } from './components/ElectronicPayrollView.tsx';
import { EmployeesView } from './components/EmployeesView.tsx';
import { EventualitiesView } from './components/EventualitiesView.tsx';
import { GoogleWorkspaceView } from './components/GoogleWorkspaceView.tsx';
import { InstructorPanelView } from './components/InstructorPanelView.tsx';
import { LegislationView } from './components/LegislationView.tsx';
import { PayrollView } from './components/PayrollView.tsx';
import { PayslipPreviewModal } from './components/PayslipPreviewModal.tsx';
import { PayslipsArchiveView } from './components/PayslipsArchiveView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { SeveranceView } from './components/SeveranceView.tsx';
import { SocialBenefitsView } from './components/SocialBenefitsView.tsx';
import { VacationsView } from './components/VacationsView.tsx';
import { createBlankPayrollWorkspace } from './data/seedData.ts';
import { setExportDriveNotifier } from './lib/exportEngine.ts';
import type {
  BenefitPlan,
  CompanyConfig,
  Employee,
  EventualityImpact,
  EventualityStatus,
  EventualityType,
  LegislationParams,
  PayrollDatabase,
  PayrollFrequency,
  Payslip,
  PeriodAdjustment,
  ScopedPlatformResponse,
  SenaFicha,
  SenaGlobalStats,
  SenaInstructor,
  SenaPlatformState,
  SenaStudent,
  TerminationCause,
  UserRole,
  VacationStatus,
  VacationType,
} from './types/payroll.ts';

type PayrollTab =
  | 'pagas'
  | 'desprendibles'
  | 'prestaciones'
  | 'vacaciones'
  | 'eventualidades'
  | 'calendario'
  | 'despidos'
  | 'electronica'
  | 'legislacion'
  | 'empleados'
  | 'reportes'
  | 'drive'
  | 'auditoria';

type AppTab = 'admin-sena' | 'instructor-fichas' | PayrollTab;

const PAYROLL_NAV: { id: PayrollTab; label: string; icon: typeof Receipt }[] = [
  { id: 'pagas', label: 'Pagas y Nómina', icon: Receipt },
  { id: 'desprendibles', label: 'Desprendibles PDF', icon: FileCheck2 },
  { id: 'prestaciones', label: 'Prestaciones y Beneficios', icon: Gift },
  { id: 'vacaciones', label: 'Vacaciones', icon: CalendarDays },
  { id: 'eventualidades', label: 'Eventualidades', icon: ClipboardList },
  { id: 'calendario', label: 'Calendario Laboral', icon: CalendarRange },
  { id: 'despidos', label: 'Despidos y Liquidación', icon: UserMinus },
  { id: 'electronica', label: 'Nómina Electrónica XML', icon: FileCode2 },
  { id: 'legislacion', label: 'Legislación Actual', icon: RotateCcw },
  { id: 'empleados', label: 'Trabajadores', icon: Users },
  { id: 'reportes', label: 'Reportes PDF / Excel', icon: FileBarChart2 },
  { id: 'drive', label: 'Google Workspace', icon: HardDrive },
  { id: 'auditoria', label: 'Bitácora de Auditoría', icon: ShieldAlert },
];

const PAYROLL_TABS_BY_ROLE: Record<UserRole, PayrollTab[]> = {
  ADMINISTRADOR: PAYROLL_NAV.map((item) => item.id),
  INSTRUCTOR: [
    'pagas', 'desprendibles', 'prestaciones', 'vacaciones', 'eventualidades',
    'calendario', 'despidos', 'electronica', 'legislacion', 'empleados',
    'reportes', 'drive', 'auditoria',
  ],
  ESTUDIANTE: [
    'pagas', 'desprendibles', 'prestaciones', 'vacaciones', 'eventualidades',
    'calendario', 'empleados', 'reportes',
  ],
  PERSONA_NATURAL: [
    'pagas', 'desprendibles', 'prestaciones', 'vacaciones', 'eventualidades',
    'calendario', 'empleados', 'reportes',
  ],
};

const EMPTY_FALLBACK_WORKSPACE: PayrollDatabase = createBlankPayrollWorkspace();

export default function App() {
  const auth = useAuth();
  const role: UserRole = auth.state.user?.role ?? 'ADMINISTRADOR';
  const actorId = auth.state.user?.id ?? 'ADMIN';
  const isPersonalRole = role === 'ESTUDIANTE' || role === 'PERSONA_NATURAL';
  const [platform, setPlatform] = useState<ScopedPlatformResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('admin-sena');
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>('');
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string>('2026-11');

  const [previewPayslip, setPreviewPayslip] = useState<Payslip | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [calendarEventualityDate, setCalendarEventualityDate] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  }

  async function fetchPlatform(targetWorkspaceId: string = selectedWorkspaceId) {
    try {
      setError(null);
      const params = new URLSearchParams();
      if (targetWorkspaceId && !isPersonalRole) {
        params.set('workspaceId', targetWorkspaceId);
      }

      const res = await fetch(`/api/platform?${params.toString()}`, {
        headers: {
          ...(targetWorkspaceId && !isPersonalRole
            ? { 'x-workspace-id': targetWorkspaceId }
            : {}),
        },
      });
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error ?? 'No se pudo cargar la plataforma SENA');
      }
      const data = (await res.json()) as ScopedPlatformResponse;
      setPlatform(data);

      const effectiveWsId =
        data.activeWorkspaceId || Object.keys(data.workspaces)[0] || '';
      setSelectedWorkspaceId(effectiveWsId);

      const wsDb = data.workspaces[effectiveWsId];
      if (wsDb && wsDb.periods.length > 0) {
        if (!wsDb.periods.some((p) => p.periodKey === selectedPeriodKey)) {
          setSelectedPeriodKey(wsDb.periods[0].periodKey);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (auth.state.isLoading) return;
    setMobileMenuOpen(false);
    if (!auth.state.user) {
      setPlatform(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setActiveTab(
      auth.state.user.role === 'ADMINISTRADOR'
        ? 'admin-sena'
        : auth.state.user.role === 'INSTRUCTOR'
          ? 'instructor-fichas'
          : 'pagas',
    );
    setPreviewPayslip(null);
    void fetchPlatform('');
  }, [auth.state.user?.id, auth.state.isLoading]);

  useEffect(() => {
    setExportDriveNotifier((msg) => showToast(msg));
    return () => setExportDriveNotifier(null);
  }, []);

  async function mutate(
    url: string,
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    body?: unknown,
    successToast?: string,
    overrideWorkspaceId?: string,
  ) {
    const workspaceId = overrideWorkspaceId ?? selectedWorkspaceId;

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-workspace-id': workspaceId,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      const errMsg = payload.error ?? 'Error al procesar operación';
      showToast(errMsg);
      throw new Error(errMsg);
    }

    const updated = (await res.json()) as ScopedPlatformResponse;
    setPlatform(updated);

    const nextWsId =
      updated.activeWorkspaceId || Object.keys(updated.workspaces)[0] || '';
    if (nextWsId) {
      setSelectedWorkspaceId(nextWsId);
    }

    const activeWsDb = updated.workspaces[nextWsId];
    if (previewPayslip && activeWsDb) {
      const p = activeWsDb.periods.find(
        (per) => per.periodKey === previewPayslip.periodKey,
      );
      const s = p?.payslips.find((sl) => sl.id === previewPayslip.id);
      if (s) setPreviewPayslip(s);
    }

    if (successToast) showToast(successToast);
  }

  if (auth.state.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6FF] text-base font-medium text-[#142044]">
        Validando sesión…
      </div>
    );
  }

  if (!auth.state.isAuthenticated || !auth.state.user) {
    return <Login />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6FF] flex items-center justify-center">
        <div className="text-sm text-[#68799E] font-medium">
          Cargando Plataforma SENA de Formación en Nómina...
        </div>
      </div>
    );
  }

  if (error || !platform) {
    return (
      <div className="min-h-screen bg-[#F4F6FF] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E1E6F5] rounded-xl p-6 text-center space-y-4">
          <h1 className="text-lg font-semibold text-[#142044]">
            Error de Conexión
          </h1>
          <p className="text-sm text-[#68799E]">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchPlatform();
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-[#3425F5] rounded-md cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const db =
    platform.workspaces[selectedWorkspaceId] ??
    platform.workspaces[platform.activeWorkspaceId] ??
    Object.values(platform.workspaces)[0] ??
    EMPTY_FALLBACK_WORKSPACE;

  const activePeriod =
    db.periods.find((p) => p.periodKey === selectedPeriodKey) ?? db.periods[0];
  const activeLegislation =
    db.legislation.find((l) => l.year === activePeriod?.year) ?? db.legislation[0];

  const pendingVacationsCount = db.vacations.filter(
    (v) => v.status === 'Pendiente',
  ).length;
  const activeEventualitiesCount = (db.eventualities ?? []).filter(
    (e) => e.status !== 'Cerrada',
  ).length;

  const activeInstructor = platform.instructors.find(
    (i) => i.id === actorId,
  ) ?? platform.instructors[0];

  const activeStudent = platform.students.find(
    (s) => s.id === actorId,
  ) ?? platform.students[0];

  const selectedFichaId = selectedWorkspaceId.startsWith('ficha:')
    ? selectedWorkspaceId.slice('ficha:'.length)
    : platform.fichas[0]?.id ?? '';

  const isInstructorSupervisingStudent =
    role === 'INSTRUCTOR' && selectedWorkspaceId.startsWith('student:');
  const supervisedStudent = isInstructorSupervisingStudent
    ? platform.students.find(
        (s) => `student:${s.id}` === selectedWorkspaceId,
      )
    : undefined;

  const isViewingPayrollWorkspace =
    activeTab !== 'admin-sena' && activeTab !== 'instructor-fichas';

  const activeTabLabel =
    activeTab === 'admin-sena'
      ? 'Panel Informativo'
      : activeTab === 'instructor-fichas'
        ? 'Mis Fichas y Estudiantes'
        : PAYROLL_NAV.find((i) => i.id === activeTab)?.label ?? 'Pagas y Nómina';

  const roleSubtitle =
    role === 'ADMINISTRADOR'
      ? auth.state.user.full_name
      : role === 'INSTRUCTOR'
        ? activeInstructor?.fullName ?? 'Instructor SENA'
        : role === 'PERSONA_NATURAL'
          ? auth.state.user.full_name
          : activeStudent?.fullName ?? 'Estudiante SENA';
  const visiblePayrollNav = PAYROLL_NAV.filter((item) =>
    PAYROLL_TABS_BY_ROLE[role].includes(item.id),
  );

  const handleSetActiveTab = (tab: string) => {
    setActiveTab(tab as AppTab);
  };

  const navItems = [
    ...(role === 'ADMINISTRADOR'
      ? [{ id: 'admin-sena', label: 'Panel Informativo', icon: Layers }]
      : []),
    ...(role === 'INSTRUCTOR'
      ? [{ id: 'instructor-fichas', label: 'Mis Fichas y Estudiantes', icon: GraduationCap }]
      : []),
    ...visiblePayrollNav,
  ];

  return (
    <AppLayout
      activeTab={activeTab}
      setActiveTab={handleSetActiveTab}
      navItems={navItems}
      breadcrumb={activeTabLabel}
    >
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#101B3A]/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="w-full min-w-0">
        {activeTab === 'admin-sena' && role === 'ADMINISTRADOR' && (
          <AdminSenaView
            stats={platform.globalStats}
            instructors={platform.instructors}
            fichas={platform.fichas}
            students={platform.students}
            naturalPersons={platform.naturalPersons ?? []}
            workspaceSummaries={platform.workspaceSummaries}
            onCreateInstructor={(payload: Omit<SenaInstructor, 'id' | 'createdAt'>) =>
              mutate(
                '/api/sena/instructors',
                'POST',
                payload,
                'Instructor registrado en el centro SENA',
              )
            }
            onUpdateInstructor={(id, patch) =>
              mutate(
                `/api/sena/instructors/${id}`,
                'PUT',
                patch,
                'Datos del instructor actualizados',
              )
            }
            onDeleteInstructor={(id) =>
              mutate(
                `/api/sena/instructors/${id}`,
                'DELETE',
                undefined,
                'Instructor eliminado',
              )
            }
            onCreateFicha={(payload) =>
              mutate(
                '/api/sena/fichas',
                'POST',
                payload,
                'Grupo / ficha creada con su panel de nómina',
              )
            }
            onUpdateFicha={(id, patch: Partial<SenaFicha>) =>
              mutate(
                `/api/sena/fichas/${id}`,
                'PUT',
                patch,
                'Grupo / ficha actualizada',
              )
            }
            onDeleteFicha={(id) =>
              mutate(
                `/api/sena/fichas/${id}`,
                'DELETE',
                undefined,
                'Grupo / ficha eliminada',
              )
            }
            onCreateStudent={(payload) =>
              mutate(
                '/api/sena/students',
                'POST',
                payload,
                'Estudiante creado con su panel en blanco',
              )
            }
            onUpdateStudent={(id, patch: Partial<SenaStudent>) =>
              mutate(
                `/api/sena/students/${id}`,
                'PUT',
                patch,
                'Estudiante actualizado',
              )
            }
            onDeleteStudent={(id) =>
              mutate(
                `/api/sena/students/${id}`,
                'DELETE',
                undefined,
                'Estudiante eliminado',
              )
            }
            onInspectWorkspace={(workspaceId) => {
              setSelectedWorkspaceId(workspaceId);
              setActiveTab('pagas');
            }}
          />
        )}

        {activeTab === 'instructor-fichas' && role === 'INSTRUCTOR' && (
          <InstructorPanelView
            instructor={activeInstructor}
            fichas={platform.fichas}
            students={platform.students}
            selectedFichaId={selectedFichaId}
            workspaceSummaries={platform.workspaceSummaries}
            onSelectFicha={(fichaId) =>
              setSelectedWorkspaceId(`ficha:${fichaId}`)
            }
            onOpenFichaPayrollPanel={(fichaId) => {
              setSelectedWorkspaceId(`ficha:${fichaId}`);
              setActiveTab('pagas');
            }}
            onInspectStudentWorkspace={(studentId) => {
              setSelectedWorkspaceId(`student:${studentId}`);
              setActiveTab('pagas');
            }}
            onCreateFicha={(payload) =>
              mutate(
                '/api/sena/fichas',
                'POST',
                payload,
                'Nueva ficha / clase creada con su panel de nómina',
              )
            }
            onUpdateFicha={(id, patch) =>
              mutate(
                `/api/sena/fichas/${id}`,
                'PUT',
                patch,
                'Ficha actualizada',
              )
            }
            onDeleteFicha={(id) =>
              mutate(
                `/api/sena/fichas/${id}`,
                'DELETE',
                undefined,
                'Ficha eliminada',
              )
            }
            onCreateStudent={(payload) =>
              mutate(
                '/api/sena/students',
                'POST',
                payload,
                'Estudiante agregado con su panel en blanco',
              )
            }
            onUpdateStudent={(id, patch) =>
              mutate(
                `/api/sena/students/${id}`,
                'PUT',
                patch,
                'Estudiante actualizado',
              )
            }
            onDeleteStudent={(id) =>
              mutate(
                `/api/sena/students/${id}`,
                'DELETE',
                undefined,
                'Estudiante eliminado',
              )
            }
          />
        )}

        {isViewingPayrollWorkspace && (
          <>
            {activeTab === 'pagas' && (
              <PayrollView
                db={db}
                period={activePeriod}
                onSelectPeriod={setSelectedPeriodKey}
                onCreatePeriod={(periodKey, frequency: PayrollFrequency) =>
                  mutate(
                    '/api/payroll/periods',
                    'POST',
                    { periodKey, frequency },
                    'Nuevo período creado',
                  )
                }
                onChangeFrequency={(periodKey, frequency: PayrollFrequency) =>
                  mutate(
                    `/api/payroll/${periodKey}/frequency`,
                    'PATCH',
                    { frequency },
                    `Periodicidad cambiada a ${frequency}`,
                  )
                }
                onSaveAdjustment={(periodKey, employeeId, adjustment: PeriodAdjustment) =>
                  mutate(
                    `/api/payroll/${periodKey}/adjustment`,
                    'PATCH',
                    { employeeId, adjustment },
                    'Novedades y horas extras recalculadas',
                  )
                }
                onProcessPeriod={(periodKey, markPaid) =>
                  mutate(
                    `/api/payroll/${periodKey}/process`,
                    'POST',
                    { markPaid },
                    markPaid
                      ? 'Nómina liquidada y desprendibles pagados'
                      : 'Desprendibles generados automáticamente',
                  )
                }
                onPreviewPayslip={setPreviewPayslip}
              />
            )}

            {activeTab === 'desprendibles' && (
              <PayslipsArchiveView
                db={db}
                period={activePeriod}
                onPreviewPayslip={setPreviewPayslip}
                onMarkPayslipPaid={(periodKey, payslipId) =>
                  mutate(
                    `/api/payroll/${periodKey}/payslips/${payslipId}/pay`,
                    'PATCH',
                    undefined,
                    'Desprendible marcado como pagado',
                  ).catch(() => {})
                }
              />
            )}

            {activeTab === 'prestaciones' && (
              <SocialBenefitsView
                employees={db.employees}
                benefits={db.benefits}
                legislation={activeLegislation}
                company={db.company}
                onCreateBenefit={(b: Omit<BenefitPlan, 'id'>) =>
                  mutate('/api/benefits', 'POST', b, 'Beneficio creado')
                }
                onUpdateBenefit={(id, patch) =>
                  mutate(`/api/benefits/${id}`, 'PUT', patch, 'Beneficio actualizado')
                }
                onUpdateEmployeeBenefits={(empId, benefitIds) =>
                  mutate(
                    `/api/employees/${empId}`,
                    'PUT',
                    { benefitIds },
                    'Asignación de beneficios actualizada',
                  ).catch(() => {})
                }
              />
            )}

            {activeTab === 'vacaciones' && (
              <VacationsView
                employees={db.employees}
                vacations={db.vacations}
                legislation={activeLegislation}
                company={db.company}
                onCreateVacation={(req: {
                  employeeId: string;
                  startDate: string;
                  endDate: string;
                  type: VacationType;
                  status: VacationStatus;
                  compensatedDays?: number;
                  notes: string;
                }) =>
                  mutate('/api/vacations', 'POST', req, 'Solicitud registrada')
                }
                onUpdateVacationStatus={(id: string, status: VacationStatus) =>
                  mutate(
                    `/api/vacations/${id}`,
                    'PATCH',
                    { status },
                    `Solicitud ${status.toLowerCase()}`,
                  ).catch(() => {})
                }
              />
            )}

            {activeTab === 'eventualidades' && (
              <EventualitiesView
                employees={db.employees}
                eventualities={db.eventualities ?? []}
                initialDateForModal={calendarEventualityDate}
                onClearInitialDate={() => setCalendarEventualityDate(null)}
                onCreateEventuality={(payload: {
                  employeeId: string;
                  type: EventualityType;
                  startDate: string;
                  endDate: string;
                  payrollImpact: EventualityImpact;
                  amount: number;
                  status: EventualityStatus;
                  description: string;
                }) =>
                  mutate(
                    '/api/eventualities',
                    'POST',
                    payload,
                    'Eventualidad registrada y sincronizada con nómina',
                  )
                }
                onUpdateStatus={(id, status: EventualityStatus) =>
                  mutate(
                    `/api/eventualities/${id}`,
                    'PATCH',
                    { status },
                    `Eventualidad marcada como ${status}`,
                  ).catch(() => {})
                }
                onDeleteEventuality={(id) =>
                  mutate(
                    `/api/eventualities/${id}`,
                    'DELETE',
                    undefined,
                    'Eventualidad eliminada',
                  ).catch(() => {})
                }
              />
            )}

            {activeTab === 'calendario' && (
              <CalendarView
                db={db}
                restrictedEmployeeId={isPersonalRole ? actorId : undefined}
                onQuickAddEventuality={(dateStr) => {
                  setCalendarEventualityDate(dateStr);
                  setActiveTab('eventualidades');
                }}
              />
            )}

            {activeTab === 'despidos' && (
              <SeveranceView
                employees={db.employees}
                severances={db.severances}
                legislation={activeLegislation}
                company={db.company}
                onCreateSeverance={(payload: {
                  employeeId: string;
                  terminationDate: string;
                  cause: TerminationCause;
                  pendingSalaryDays: number;
                  markRetired: boolean;
                }) =>
                  mutate(
                    '/api/severances',
                    'POST',
                    payload,
                    'Liquidación definitiva calculada y guardada',
                  )
                }
              />
            )}

            {activeTab === 'electronica' && (
              <ElectronicPayrollView
                docs={db.electronicDocs}
                period={activePeriod}
                onEmitDoc={(docId, simulateReject) =>
                  mutate(
                    `/api/electronic-payroll/${docId}/emit`,
                    'POST',
                    { simulateReject },
                    simulateReject
                      ? 'Rechazo DIAN simulado (listo para reintento)'
                      : 'Documento XML aprobado por DIAN',
                  ).catch(() => {})
                }
                onEmitAllPeriod={(periodKey) =>
                  mutate(
                    `/api/electronic-payroll/period/${periodKey}/emit-all`,
                    'POST',
                    undefined,
                    'Lote de Nómina Electrónica transmitido a DIAN',
                  )
                }
              />
            )}

            {activeTab === 'legislacion' && (
              <LegislationView
                legislationList={db.legislation}
                onSaveLegislation={(year, patch: Partial<LegislationParams>) =>
                  mutate(
                    `/api/legislation/${year}`,
                    'PUT',
                    patch,
                    `Parámetros legales ${year} actualizados en toda la nómina`,
                  )
                }
              />
            )}

            {activeTab === 'empleados' && (
              <EmployeesView
                employees={db.employees}
                benefits={db.benefits}
                legislation={activeLegislation}
                onCreateEmployee={(emp: Omit<Employee, 'id'>) =>
                  mutate('/api/employees', 'POST', emp, 'Trabajador registrado')
                }
                onUpdateEmployee={(id, patch) =>
                  mutate(`/api/employees/${id}`, 'PUT', patch, 'Trabajador actualizado')
                }
                onDeleteEmployee={(id) =>
                  mutate(`/api/employees/${id}`, 'DELETE', undefined, 'Trabajador eliminado').catch(
                    () => {},
                  )
                }
              />
            )}

            {activeTab === 'reportes' && (
              <ReportsView
                db={db}
                period={activePeriod}
                legislation={activeLegislation}
                onOpenGoogleDrive={() => setActiveTab('drive')}
              />
            )}

            {activeTab === 'drive' && (
              <GoogleWorkspaceView
                db={db}
                period={activePeriod}
                legislation={activeLegislation}
                onNotify={showToast}
              />
            )}

            {activeTab === 'auditoria' && (
              <AuditLogsView logs={db.auditLogs} />
            )}
          </>
        )}
      </div>

      {/* Preview Modal */}
      <PayslipPreviewModal
        payslip={previewPayslip}
        company={db.company}
        onClose={() => setPreviewPayslip(null)}
        onMarkPaid={
          !isInstructorSupervisingStudent
            ? (slip) =>
                mutate(
                  `/api/payroll/${slip.periodKey}/payslips/${slip.id}/pay`,
                  'PATCH',
                  undefined,
                  'Pago confirmado en desprendible',
                ).catch(() => {})
            : undefined
        }
      />

      <CompanySettingsModal
        open={settingsOpen}
        company={db.company}
        onClose={() => setSettingsOpen(false)}
        onSave={(patch: Partial<CompanyConfig>) =>
          mutate('/api/company', 'PUT', patch, 'Datos del espacio guardados')
        }
      />

      <Chatbot />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#101B3A] text-white text-sm font-medium rounded-md shadow-[0_8px_32px_-8px_rgba(16,27,58,.08)] border border-[#17264A]"
        >
          {toastMessage}
        </div>
      )}
    </AppLayout>
  );
}
