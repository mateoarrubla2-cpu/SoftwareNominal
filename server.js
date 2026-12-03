// server.ts
import fs from "node:fs";
import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import express from "express";
import Database from "better-sqlite3";

// src/lib/payrollEngine.ts
var EMPTY_OVERTIME = {
  extraDiurna: 0,
  extraNocturna: 0,
  extraDominicalDiurna: 0,
  extraDominicalNocturna: 0,
  recargoNocturno: 0
};
function formatShortDate(isoDate) {
  if (!isoDate) return "\u2014";
  const parts = isoDate.split("T")[0].split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
function maskBankAccount(account) {
  const clean = account.replace(/\s+/g, "");
  if (clean.length <= 4) return `****${clean}`;
  return `****${clean.slice(-4)}`;
}
function round0(n) {
  return Math.round(n);
}
function calculateBusinessDays(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const start = /* @__PURE__ */ new Date(`${startDate}T00:00:00`);
  const end = /* @__PURE__ */ new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}
function calculateCalendarDaysInclusive(startDate, endDate) {
  const start = /* @__PURE__ */ new Date(`${startDate}T00:00:00`);
  const end = /* @__PURE__ */ new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  return Math.floor((end.getTime() - start.getTime()) / (1e3 * 60 * 60 * 24)) + 1;
}
function calculateAccruedVacationDays(hireDate, referenceDate, daysPerYear = 15) {
  const daysWorked = calculateCalendarDaysInclusive(hireDate, referenceDate);
  if (daysWorked <= 0) return 0;
  return Math.round(daysWorked / 365 * daysPerYear * 10) / 10;
}
function calculateOvertimeAmount(monthlySalary, overtime) {
  const hourlyRate = monthlySalary / 220;
  const total = overtime.extraDiurna * hourlyRate * 1.25 + overtime.extraNocturna * hourlyRate * 1.75 + overtime.extraDominicalDiurna * hourlyRate * 2 + overtime.extraDominicalNocturna * hourlyRate * 2.5 + overtime.recargoNocturno * hourlyRate * 0.35;
  return round0(total);
}
function calculateRetefuenteColombia(taxableMonthlyIncome, uvtValue, umbralUvt) {
  if (uvtValue <= 0 || taxableMonthlyIncome <= 0) return 0;
  const netTaxable = taxableMonthlyIncome * 0.75;
  const uvtAmount = netTaxable / uvtValue;
  if (uvtAmount <= umbralUvt) return 0;
  let taxUvt = 0;
  if (uvtAmount <= 150) {
    taxUvt = (uvtAmount - 95) * 0.19;
  } else if (uvtAmount <= 360) {
    taxUvt = (uvtAmount - 150) * 0.28 + 10.45;
  } else if (uvtAmount <= 640) {
    taxUvt = (uvtAmount - 360) * 0.33 + 69.25;
  } else {
    taxUvt = (uvtAmount - 640) * 0.35 + 161.65;
  }
  return round0(Math.max(0, taxUvt * uvtValue));
}
function getVacationDaysInPeriod(employeeId, periodKey, vacations2) {
  const [yStr, mStr] = periodKey.split("-");
  const year = Number(yStr);
  const month = Number(mStr) - 1;
  if (Number.isNaN(year) || Number.isNaN(month)) return 0;
  const periodStart = new Date(year, month, 1);
  const periodEnd = new Date(year, month + 1, 0);
  let total = 0;
  for (const vac of vacations2) {
    if (vac.employeeId !== employeeId || vac.status !== "Aprobada" || vac.type === "Compensaci\xF3n en Dinero") {
      continue;
    }
    const vacStart = /* @__PURE__ */ new Date(`${vac.startDate}T00:00:00`);
    const vacEnd = /* @__PURE__ */ new Date(`${vac.endDate}T00:00:00`);
    const overlapStart = vacStart > periodStart ? vacStart : periodStart;
    const overlapEnd = vacEnd < periodEnd ? vacEnd : periodEnd;
    if (overlapEnd >= overlapStart) {
      const cursor = new Date(overlapStart);
      while (cursor <= overlapEnd) {
        const d = cursor.getDay();
        if (d !== 0 && d !== 6) total += 1;
        cursor.setDate(cursor.getDate() + 1);
      }
    }
  }
  return total;
}
function getEventualityImpactInPeriod(employeeId, periodKey, eventualities) {
  let bonus = 0;
  let deduction = 0;
  for (const ev of eventualities) {
    if (ev.employeeId !== employeeId || ev.status === "Cerrada") continue;
    const overlapsMonth = ev.startDate.slice(0, 7) <= periodKey && ev.endDate.slice(0, 7) >= periodKey;
    if (!overlapsMonth) continue;
    if (ev.payrollImpact === "Bonificaci\xF3n") {
      bonus += ev.amount;
    } else if (ev.payrollImpact === "Descuento") {
      deduction += ev.amount;
    }
  }
  return { bonus: round0(bonus), deduction: round0(deduction) };
}
function buildPayslipForEmployee(params) {
  const {
    employee,
    index,
    periodKey,
    periodLabel,
    frequency,
    legislation: legislation2,
    benefits: benefits2,
    vacations: vacations2,
    eventualities = [],
    adjustment,
    existingPayslip,
    forcePaid
  } = params;
  const factor = frequency === "Quincenal" ? 0.5 : 1;
  const baseSalaryPeriod = round0(employee.baseSalary * factor);
  const getsTransportAux = employee.baseSalary <= legislation2.smmlv * 2;
  const auxilioTransporte = getsTransportAux ? round0(legislation2.auxilioTransporte * factor) : 0;
  const activeBenefits = benefits2.filter(
    (b) => b.active && employee.benefitIds.includes(b.id)
  );
  const benefitsBreakdown = activeBenefits.map((b) => ({
    id: b.id,
    name: b.name,
    amount: round0(b.monthlyAmount * factor),
    salarialFactor: b.salarialFactor
  }));
  const benefitsTotal = benefitsBreakdown.reduce((s, b) => s + b.amount, 0);
  const salarialBenefits = benefitsBreakdown.filter((b) => b.salarialFactor).reduce((s, b) => s + b.amount, 0);
  const evImpact = getEventualityImpactInPeriod(
    employee.id,
    periodKey,
    eventualities
  );
  const overtimeDetail = adjustment?.overtime ?? EMPTY_OVERTIME;
  const overtimeAmount = calculateOvertimeAmount(employee.baseSalary, overtimeDetail);
  const performanceBonus = round0((adjustment?.performanceBonus ?? 0) + evImpact.bonus);
  const otherDeductions = round0((adjustment?.otherDeductions ?? 0) + evImpact.deduction);
  const grossPay = baseSalaryPeriod + auxilioTransporte + overtimeAmount + performanceBonus + benefitsTotal;
  const ibc = baseSalaryPeriod + overtimeAmount + performanceBonus + salarialBenefits;
  const saludDeduction = round0(ibc * (legislation2.saludEmpleadoPct / 100));
  const pensionDeduction = round0(ibc * (legislation2.pensionEmpleadoPct / 100));
  const fspDeduction = employee.baseSalary >= legislation2.smmlv * legislation2.fspUmbralSmmlv ? round0(ibc * (legislation2.fspPct / 100)) : 0;
  const monthlyEquivalentTaxable = (ibc - saludDeduction - pensionDeduction - fspDeduction) / factor;
  const monthlyRetefuente = calculateRetefuenteColombia(
    monthlyEquivalentTaxable,
    legislation2.uvt,
    legislation2.retefuenteUmbralUvt
  );
  const retefuenteDeduction = round0(monthlyRetefuente * factor);
  const totalDeductions = saludDeduction + pensionDeduction + fspDeduction + retefuenteDeduction + otherDeductions;
  const netPay = Math.max(0, grossPay - totalDeductions);
  const employerHealth = round0(ibc * (legislation2.saludEmpleadorPct / 100));
  const employerPension = round0(ibc * (legislation2.pensionEmpleadorPct / 100));
  const arlRate = legislation2.arlRates[employee.arlRiskLevel] ?? 0.522;
  const employerArl = round0(ibc * (arlRate / 100));
  const parafiscalesTotal = round0(
    ibc * ((legislation2.cajaCompensacionPct + legislation2.senaPct + legislation2.icbfPct) / 100)
  );
  const compactPeriod = periodKey.replace("-", "");
  const seq = String(index + 1).padStart(3, "0");
  const receiptNumber = existingPayslip?.receiptNumber ?? `INAM-${compactPeriod}-${seq}`;
  const isPaid = forcePaid || existingPayslip?.paymentStatus === "Pagado";
  return {
    id: existingPayslip?.id ?? `PAY-${compactPeriod}-${employee.id}`,
    receiptNumber,
    periodKey,
    periodLabel,
    frequency,
    employeeId: employee.id,
    employeeName: employee.fullName,
    employeeDocumentId: employee.documentId,
    employeeRole: employee.role,
    department: employee.department,
    bankName: employee.bankName,
    bankAccountMasked: maskBankAccount(employee.bankAccountNumber),
    baseSalaryPeriod,
    auxilioTransporte,
    overtimeAmount,
    overtimeDetail,
    performanceBonus,
    benefitsBreakdown,
    benefitsTotal,
    grossPay,
    saludDeduction,
    pensionDeduction,
    fspDeduction,
    retefuenteDeduction,
    otherDeductions,
    totalDeductions,
    netPay,
    employerHealth,
    employerPension,
    employerArl,
    parafiscalesTotal,
    vacationDaysTaken: getVacationDaysInPeriod(employee.id, periodKey, vacations2),
    paymentStatus: isPaid ? "Pagado" : "Pendiente",
    generatedAt: existingPayslip?.generatedAt ?? (/* @__PURE__ */ new Date()).toISOString(),
    paidAt: isPaid ? existingPayslip?.paidAt ?? (/* @__PURE__ */ new Date()).toISOString() : null
  };
}
function recalculateDraftPeriod(period, employees2, benefits2, vacations2, legislationList, eventualities = []) {
  if (period.status === "Pagada") return period;
  const leg = legislationList.find((l) => l.year === period.year) ?? legislationList[0];
  const eligible = employees2.filter((e) => e.status !== "Retirado");
  const existingMap = new Map(period.payslips.map((p) => [p.employeeId, p]));
  const payslips = eligible.map(
    (emp, idx) => buildPayslipForEmployee({
      employee: emp,
      index: idx,
      periodKey: period.periodKey,
      periodLabel: period.label,
      frequency: period.frequency,
      legislation: leg,
      benefits: benefits2,
      vacations: vacations2,
      eventualities,
      adjustment: period.adjustments[emp.id],
      existingPayslip: existingMap.get(emp.id)
    })
  );
  return {
    ...period,
    payslips
  };
}
function calculateSeveranceLiquidation(params) {
  const { id, employee, terminationDate, cause, pendingSalaryDays, legislation: legislation2 } = params;
  const year = Number(terminationDate.split("-")[0]) || legislation2.year;
  const yearStart = `${year}-01-01`;
  const semesterStart = Number(terminationDate.split("-")[1]) >= 7 ? `${year}-07-01` : `${year}-01-01`;
  const effectiveYearStart = employee.hireDate > yearStart ? employee.hireDate : yearStart;
  const effectiveSemesterStart = employee.hireDate > semesterStart ? employee.hireDate : semesterStart;
  const daysWorkedTotal = Math.max(
    1,
    calculateCalendarDaysInclusive(employee.hireDate, terminationDate)
  );
  const daysYear = Math.min(
    360,
    Math.max(1, calculateCalendarDaysInclusive(effectiveYearStart, terminationDate))
  );
  const daysSemester = Math.min(
    180,
    Math.max(
      1,
      calculateCalendarDaysInclusive(effectiveSemesterStart, terminationDate)
    )
  );
  const getsTransport = employee.baseSalary <= legislation2.smmlv * 2;
  const aux = getsTransport ? legislation2.auxilioTransporte : 0;
  const basePrestacional = employee.baseSalary + aux;
  const dailySalary = employee.baseSalary / 30;
  const pendingSalaryAmount = round0(
    (employee.baseSalary + aux) / 30 * Math.max(0, pendingSalaryDays)
  );
  const primaProporcional = round0(basePrestacional * daysSemester / 360);
  const cesantiasProporcional = round0(basePrestacional * daysYear / 360);
  const interesesCesantias = round0(
    cesantiasProporcional * daysYear * (legislation2.interesesCesantiasPct / 100) / 360
  );
  const accruedVacations = calculateAccruedVacationDays(
    employee.hireDate,
    terminationDate,
    legislation2.vacacionesDiasPorAno
  );
  const vacacionesPendientesDias = Math.max(
    0,
    Math.round(
      (accruedVacations - employee.usedVacationDays - employee.compensatedVacationDays) * 10
    ) / 10
  );
  const vacacionesPendientesAmount = round0(
    dailySalary * vacacionesPendientesDias
  );
  let indemnizacionAmount = 0;
  let indemnizacionFormulaNote = "No aplica indemnizaci\xF3n para esta causal.";
  if (cause === "Despido sin Justa Causa") {
    if (employee.contractType === "T\xE9rmino Fijo" && employee.contractEndDate) {
      const remainingDays = Math.max(
        15,
        calculateCalendarDaysInclusive(terminationDate, employee.contractEndDate)
      );
      indemnizacionAmount = round0(dailySalary * remainingDays);
      indemnizacionFormulaNote = `Art. 64 CST (T\xE9rmino Fijo): ${remainingDays} d\xEDas faltantes hasta vencimiento (${formatShortDate(employee.contractEndDate)}).`;
    } else {
      const yearsWorked = daysWorkedTotal / 365;
      const underTenSmmlv = employee.baseSalary < legislation2.smmlv * 10;
      const firstYearDays = underTenSmmlv ? 30 : 20;
      const extraYearDays = underTenSmmlv ? 20 : 15;
      const indemnDays = yearsWorked <= 1 ? firstYearDays : firstYearDays + (yearsWorked - 1) * extraYearDays;
      indemnizacionAmount = round0(dailySalary * indemnDays);
      indemnizacionFormulaNote = `Art. 64 CST (T\xE9rmino Indefinido ${underTenSmmlv ? "< 10 SMMLV" : "\u2265 10 SMMLV"}): ${indemnDays.toFixed(1)} d\xEDas equivalentes.`;
    }
  }
  const totalLiquidation = pendingSalaryAmount + primaProporcional + cesantiasProporcional + interesesCesantias + vacacionesPendientesAmount + indemnizacionAmount;
  return {
    id,
    employeeId: employee.id,
    employeeName: employee.fullName,
    employeeDocumentId: employee.documentId,
    employeeRole: employee.role,
    department: employee.department,
    contractType: employee.contractType,
    hireDate: employee.hireDate,
    terminationDate,
    cause,
    baseSalary: employee.baseSalary,
    auxilioTransporte: aux,
    daysWorkedTotal,
    pendingSalaryDays,
    pendingSalaryAmount,
    primaProporcional,
    cesantiasProporcional,
    interesesCesantias,
    vacacionesPendientesDias,
    vacacionesPendientesAmount,
    indemnizacionAmount,
    indemnizacionFormulaNote,
    totalLiquidation,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function generatePseudoCune(receiptNumber, documentId, netPay, periodKey) {
  const raw = `${receiptNumber}|${documentId}|${netPay}|${periodKey}|DIAN-INAMOD`;
  let h1 = 2166136261;
  let h2 = 2654435769;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ ch + i, 2246822507) >>> 0;
  }
  const part = `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
  return `${part}${part}${part}`.slice(0, 48).toUpperCase();
}
function buildElectronicPayrollXML(payslip, company2, cune) {
  const issueDate = payslip.generatedAt.split("T")[0];
  return `<?xml version="1.0" encoding="UTF-8"?>
<NominaIndividual xmlns="dian:gov:co:facturaelectronica:NominaIndividual" SchemaLocation="NominaIndividualElectronica.xsd">
  <Novedad CUNE="${cune}">false</Novedad>
  <Periodo FechaIngreso="${issueDate}" FechaLiquidacionInicio="${payslip.periodKey}-01" FechaLiquidacionFin="${payslip.periodKey}-28" TiempoLaborado="30" FechaGen="${issueDate}" />
  <NumeroSecuenciaXML Prefijo="INAM" Consecutivo="${payslip.receiptNumber}" Numero="${payslip.receiptNumber}" />
  <LugarGeneracionXML Pais="CO" DepartamentoEstado="05" MunicipioCiudad="05001" Idioma="es" />
  <ProveedorXML NIT="${company2.nit}" SoftwareID="INAMOD-NE-2026" />
  <Empleador RazonSocial="${company2.name}" NIT="${company2.nit}" Pais="CO" DepartamentoEstado="Antioquia" MunicipioCiudad="Medell\xEDn" Direccion="${company2.address}" />
  <Trabajador TipoTrabajador="01" SubTipoTrabajador="00" AltoRiesgoPension="false" TipoDocumento="13" NumeroDocumento="${payslip.employeeDocumentId}" PrimerNombre="${payslip.employeeName}" Cargo="${payslip.employeeRole}" Sueldo="${payslip.baseSalaryPeriod}" />
  <Pago Forma="1" Metodo="47" Banco="${payslip.bankName}" NumeroCuenta="${payslip.bankAccountMasked}" />
  <Devengados>
    <Basico DiasTrabajados="30" SueldoTrabajado="${payslip.baseSalaryPeriod}" />
    <Transporte AuxilioTransporte="${payslip.auxilioTransporte}" />
    <HorasExtras Total="${payslip.overtimeAmount}" />
    <Bonificaciones Total="${payslip.performanceBonus + payslip.benefitsTotal}" />
    <DevengadosTotal>${payslip.grossPay}</DevengadosTotal>
  </Devengados>
  <Deducciones>
    <Salud Porcentaje="4.00" Deduccion="${payslip.saludDeduction}" />
    <FondoPension Porcentaje="4.00" Deduccion="${payslip.pensionDeduction}" />
    <FondoSP Deduccion="${payslip.fspDeduction}" />
    <RetencionFuente Valor="${payslip.retefuenteDeduction}" />
    <OtrasDeducciones Valor="${payslip.otherDeductions}" />
    <DeduccionesTotal>${payslip.totalDeductions}</DeduccionesTotal>
  </Deducciones>
  <ComprobanteTotal>${payslip.netPay}</ComprobanteTotal>
</NominaIndividual>`;
}
function buildElectronicDocFromPayslip(payslip, company2, existing) {
  const cune = existing?.cune ?? generatePseudoCune(
    payslip.receiptNumber,
    payslip.employeeDocumentId,
    payslip.netPay,
    payslip.periodKey
  );
  return {
    id: existing?.id ?? `NE-${payslip.receiptNumber}`,
    payslipId: payslip.id,
    receiptNumber: payslip.receiptNumber,
    periodKey: payslip.periodKey,
    periodLabel: payslip.periodLabel,
    employeeId: payslip.employeeId,
    employeeName: payslip.employeeName,
    employeeDocumentId: payslip.employeeDocumentId,
    cune,
    status: existing?.status ?? "PENDIENTE",
    dianMessage: existing?.dianMessage ?? "Documento XML generado listo para transmisi\xF3n DIAN.",
    retryCount: existing?.retryCount ?? 0,
    xmlContent: buildElectronicPayrollXML(payslip, company2, cune),
    netPay: payslip.netPay,
    grossPay: payslip.grossPay,
    updatedAt: existing?.updatedAt ?? (/* @__PURE__ */ new Date()).toISOString()
  };
}
function getPeriodLabel(periodKey) {
  const months = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre"
  ];
  const [yStr, mStr] = periodKey.split("-");
  const mIdx = Number(mStr) - 1;
  return `${months[mIdx] ?? "Mes"} ${yStr}`;
}

// src/data/seedData.ts
var company = {
  name: "Grupo de Investigaci\xF3n INAMOD \xB7 SENA",
  nit: "899.999.034-1",
  address: "Calle 63 No. 58B-03, Centro de Dise\xF1o, Confecci\xF3n y Moda",
  city: "Itag\xFC\xED, Antioquia",
  activeYear: 2026,
  defaultFrequency: "Mensual"
};
var legislation = [
  {
    year: 2026,
    smmlv: 152e4,
    auxilioTransporte: 215e3,
    uvt: 52400,
    saludEmpleadoPct: 4,
    saludEmpleadorPct: 8.5,
    pensionEmpleadoPct: 4,
    pensionEmpleadorPct: 12,
    fspUmbralSmmlv: 4,
    fspPct: 1,
    arlRates: {
      1: 0.522,
      2: 1.044,
      3: 2.436,
      4: 4.35,
      5: 6.96
    },
    cajaCompensacionPct: 4,
    senaPct: 2,
    icbfPct: 3,
    vacacionesDiasPorAno: 15,
    interesesCesantiasPct: 12,
    retefuenteUmbralUvt: 95
  },
  {
    year: 2025,
    smmlv: 1423500,
    auxilioTransporte: 2e5,
    uvt: 49799,
    saludEmpleadoPct: 4,
    saludEmpleadorPct: 8.5,
    pensionEmpleadoPct: 4,
    pensionEmpleadorPct: 12,
    fspUmbralSmmlv: 4,
    fspPct: 1,
    arlRates: {
      1: 0.522,
      2: 1.044,
      3: 2.436,
      4: 4.35,
      5: 6.96
    },
    cajaCompensacionPct: 4,
    senaPct: 2,
    icbfPct: 3,
    vacacionesDiasPorAno: 15,
    interesesCesantiasPct: 12,
    retefuenteUmbralUvt: 95
  }
];
var benefits = [
  {
    id: "BEN-01",
    name: "Auxilio de Alimentaci\xF3n",
    category: "Alimentaci\xF3n",
    monthlyAmount: 24e4,
    salarialFactor: false,
    description: "Bono mensual no constitutivo de salario para alimentaci\xF3n en sede.",
    active: true
  },
  {
    id: "BEN-02",
    name: "Plan Complementario de Salud",
    category: "Salud",
    monthlyAmount: 195e3,
    salarialFactor: false,
    description: "Cobertura m\xE9dica complementaria EPS para el investigador.",
    active: true
  },
  {
    id: "BEN-03",
    name: "Bono de Conectividad e Investigaci\xF3n",
    category: "Bienestar",
    monthlyAmount: 15e4,
    salarialFactor: false,
    description: "Apoyo mensual para herramientas digitales e internet.",
    active: true
  },
  {
    id: "BEN-04",
    name: "Est\xEDmulo por Publicaci\xF3n / Patente",
    category: "Formaci\xF3n",
    monthlyAmount: 35e4,
    salarialFactor: true,
    description: "Bonificaci\xF3n salarial por productividad acad\xE9mica registrada.",
    active: true
  }
];
var employees = [
  {
    id: "EMP-001",
    fullName: "Elena Vargas Restrepo",
    email: "elena.vargas@inamod.sena.edu.co",
    documentId: "1037612845",
    role: "Investigadora Principal Textil",
    department: "Investigaci\xF3n Textil",
    contractType: "T\xE9rmino Indefinido",
    hireDate: "2022-03-15",
    contractEndDate: null,
    baseSalary: 685e4,
    arlRiskLevel: 1,
    bankName: "Bancolombia",
    bankAccountNumber: "23409184821",
    usedVacationDays: 28,
    compensatedVacationDays: 0,
    status: "Activo",
    benefitIds: ["BEN-01", "BEN-02", "BEN-04"]
  },
  {
    id: "EMP-002",
    fullName: "Carlos Navarro Ospina",
    email: "carlos.navarro@inamod.sena.edu.co",
    documentId: "71389452",
    role: "Coordinador Administrativo y Financiero",
    department: "Gesti\xF3n Administrativa",
    contractType: "T\xE9rmino Indefinido",
    hireDate: "2021-02-01",
    contractEndDate: null,
    baseSalary: 82e5,
    arlRiskLevel: 1,
    bankName: "Davivienda",
    bankAccountNumber: "48102939104",
    usedVacationDays: 45,
    compensatedVacationDays: 5,
    status: "Activo",
    benefitIds: ["BEN-01", "BEN-02"]
  },
  {
    id: "EMP-003",
    fullName: "Camila Bedoya Montoya",
    email: "camila.bedoya@inamod.sena.edu.co",
    documentId: "1017245980",
    role: "Patronista Industrial Senior",
    department: "Dise\xF1o y Patronaje",
    contractType: "T\xE9rmino Indefinido",
    hireDate: "2023-06-10",
    contractEndDate: null,
    baseSalary: 285e4,
    arlRiskLevel: 2,
    bankName: "Bancolombia",
    bankAccountNumber: "51902343370",
    usedVacationDays: 18,
    compensatedVacationDays: 0,
    status: "Activo",
    benefitIds: ["BEN-01", "BEN-03"]
  },
  {
    id: "EMP-004",
    fullName: "Mateo Rojas Giraldo",
    email: "mateo.rojas@inamod.sena.edu.co",
    documentId: "1036954120",
    role: "T\xE9cnico de Confecci\xF3n y Prototipado",
    department: "Confecci\xF3n Avanzada",
    contractType: "T\xE9rmino Fijo",
    hireDate: "2024-02-01",
    contractEndDate: "2027-01-31",
    baseSalary: 235e4,
    arlRiskLevel: 3,
    bankName: "Banco de Bogot\xE1",
    bankAccountNumber: "00491827712",
    usedVacationDays: 10,
    compensatedVacationDays: 0,
    status: "Vacaciones",
    benefitIds: ["BEN-01"]
  },
  {
    id: "EMP-005",
    fullName: "Sof\xEDa Dom\xEDnguez Arango",
    email: "sofia.dominguez@inamod.sena.edu.co",
    documentId: "1152448912",
    role: "Especialista en Materiales Sostenibles",
    department: "Innovaci\xF3n y Materiales",
    contractType: "T\xE9rmino Indefinido",
    hireDate: "2023-08-01",
    contractEndDate: null,
    baseSalary: 495e4,
    arlRiskLevel: 2,
    bankName: "Bancolombia",
    bankAccountNumber: "23481926058",
    usedVacationDays: 15,
    compensatedVacationDays: 0,
    status: "Activo",
    benefitIds: ["BEN-01", "BEN-02", "BEN-03"]
  },
  {
    id: "EMP-006",
    fullName: "Andr\xE9s Felipe V\xE9lez Cano",
    email: "andres.velez@inamod.sena.edu.co",
    documentId: "1020456789",
    role: "Auxiliar de Laboratorio de Metrolog\xEDa",
    department: "Calidad y Metrolog\xEDa",
    contractType: "T\xE9rmino Fijo",
    hireDate: "2025-05-15",
    contractEndDate: "2027-05-14",
    baseSalary: 195e4,
    arlRiskLevel: 3,
    bankName: "Nequi / Bancolombia",
    bankAccountNumber: "31048211593",
    usedVacationDays: 0,
    compensatedVacationDays: 0,
    status: "Activo",
    benefitIds: ["BEN-01"]
  }
];
var vacations = [
  {
    id: "VAC-2026-01",
    employeeId: "EMP-004",
    startDate: "2026-11-16",
    endDate: "2026-11-20",
    businessDays: 5,
    type: "Vacaciones Anuales",
    status: "Aprobada",
    compensatedAmount: 0,
    notes: "Per\xEDodo ordinario aprobado con entrega de prototipos.",
    createdAt: "2026-10-28T10:15:00.000Z"
  },
  {
    id: "VAC-2026-02",
    employeeId: "EMP-001",
    startDate: "2026-12-21",
    endDate: "2026-12-28",
    businessDays: 5,
    type: "Vacaciones Anuales",
    status: "Pendiente",
    compensatedAmount: 0,
    notes: "Cierre de vigencia investigativa 2026.",
    createdAt: "2026-11-12T14:30:00.000Z"
  },
  {
    id: "VAC-2026-03",
    employeeId: "EMP-003",
    startDate: "2026-12-07",
    endDate: "2026-12-11",
    businessDays: 5,
    type: "Vacaciones Anuales",
    status: "Pendiente",
    compensatedAmount: 0,
    notes: "Solicitud de descanso programado.",
    createdAt: "2026-11-14T09:20:00.000Z"
  },
  {
    id: "VAC-2026-04",
    employeeId: "EMP-002",
    startDate: "2026-10-05",
    endDate: "2026-10-09",
    businessDays: 5,
    type: "Compensaci\xF3n en Dinero",
    status: "Aprobada",
    compensatedAmount: 1366667,
    notes: "Compensaci\xF3n parcial de 5 d\xEDas h\xE1biles aprobada por Gerencia.",
    createdAt: "2026-10-01T15:00:00.000Z"
  }
];
function buildSeedPeriod(params) {
  const { periodKey, label, year, status, processedAt, paidAt, adjustments } = params;
  const leg = legislation.find((l) => l.year === year) ?? legislation[0];
  const forcePaid = status === "Pagada";
  const payslips = employees.map((emp, idx) => {
    const p = buildPayslipForEmployee({
      employee: emp,
      index: idx,
      periodKey,
      periodLabel: label,
      frequency: "Mensual",
      legislation: leg,
      benefits,
      vacations,
      adjustment: adjustments[emp.id],
      forcePaid
    });
    if (processedAt) p.generatedAt = processedAt;
    if (paidAt) p.paidAt = paidAt;
    return p;
  });
  return {
    periodKey,
    label,
    year,
    frequency: "Mensual",
    status,
    processedAt,
    paidAt,
    adjustments,
    payslips
  };
}
function createInitialSeedData(overrides) {
  const customCompany = overrides?.companyName ? { ...company, name: overrides.companyName } : { ...company };
  const octPeriod = buildSeedPeriod({
    periodKey: "2026-10",
    label: "Octubre 2026",
    year: 2026,
    status: "Pagada",
    processedAt: "2026-10-27T16:40:00.000Z",
    paidAt: "2026-10-30T10:15:00.000Z",
    adjustments: {
      "EMP-003": {
        overtime: { ...EMPTY_OVERTIME, extraDiurna: 6 },
        performanceBonus: 25e4,
        otherDeductions: 0
      },
      "EMP-006": {
        overtime: { ...EMPTY_OVERTIME, extraDiurna: 8, extraNocturna: 2 },
        performanceBonus: 0,
        otherDeductions: 0
      }
    }
  });
  const novPeriod = buildSeedPeriod({
    periodKey: "2026-11",
    label: "Noviembre 2026",
    year: 2026,
    status: "Borrador",
    processedAt: null,
    paidAt: null,
    adjustments: {
      "EMP-003": {
        overtime: { ...EMPTY_OVERTIME, extraDiurna: 4, extraDominicalDiurna: 3 },
        performanceBonus: 0,
        otherDeductions: 0
      },
      "EMP-006": {
        overtime: { ...EMPTY_OVERTIME, extraDiurna: 6 },
        performanceBonus: 18e4,
        otherDeductions: 0
      }
    }
  });
  const electronicDocs = [
    ...octPeriod.payslips.map((p, idx) => {
      const doc = buildElectronicDocFromPayslip(p, customCompany);
      doc.status = idx === 3 ? "RECHAZADO" : "APROBADO";
      doc.dianMessage = idx === 3 ? "Regla DIAN NIE142: Validar c\xF3digo de municipio en nodo LugarGeneracionXML (listo para reintento)." : "Validado exitosamente por DIAN \xB7 Documento Soporte de N\xF3mina Electr\xF3nica aceptado.";
      doc.retryCount = idx === 3 ? 1 : 0;
      doc.updatedAt = "2026-10-30T11:05:00.000Z";
      return doc;
    }),
    ...novPeriod.payslips.map((p) => buildElectronicDocFromPayslip(p, customCompany))
  ];
  const sampleSeverance = calculateSeveranceLiquidation({
    id: "LIQ-2026-01",
    employee: employees[5],
    terminationDate: "2026-11-15",
    cause: "Despido sin Justa Causa",
    pendingSalaryDays: 15,
    legislation: legislation[0]
  });
  const auditLogs = [
    {
      id: "AUD-001",
      usuario: "admin.rrhh@inamod.sena.edu.co",
      rol: "ADMINISTRADOR",
      accion: "LIQUIDATE",
      entidadAfectada: "NominaPeriodo:2026-10",
      datosAnteriores: '{"estado":"Borrador"}',
      datosNuevos: '{"estado":"Pagada","recibos":6}',
      ipOrigen: "190.85.142.18",
      timestamp: "2026-10-30T10:15:00.000Z"
    },
    {
      id: "AUD-002",
      usuario: "admin.rrhh@inamod.sena.edu.co",
      rol: "ADMINISTRADOR",
      accion: "EMIT",
      entidadAfectada: "NominaElectronica:2026-10",
      datosAnteriores: '{"estado":"PENDIENTE"}',
      datosNuevos: '{"aprobados":5,"rechazados":1}',
      ipOrigen: "190.85.142.18",
      timestamp: "2026-10-30T11:05:00.000Z"
    },
    {
      id: "AUD-003",
      usuario: "laura.gomez@soy.sena.edu.co",
      rol: "ESTUDIANTE",
      accion: "CREATE",
      entidadAfectada: "Vacacion:VAC-2026-02",
      datosAnteriores: "null",
      datosNuevos: '{"diasHabiles":5,"inicio":"2026-12-21"}',
      ipOrigen: "181.132.90.44",
      timestamp: "2026-11-12T14:30:00.000Z"
    },
    {
      id: "AUD-004",
      usuario: "admin.rrhh@inamod.sena.edu.co",
      rol: "ADMINISTRADOR",
      accion: "UPDATE",
      entidadAfectada: "LegislacionAnual:2026",
      datosAnteriores: '{"smmlv":1423500}',
      datosNuevos: '{"smmlv":1520000,"auxilioTransporte":215000}',
      ipOrigen: "190.85.142.18",
      timestamp: "2026-11-15T08:45:00.000Z"
    }
  ];
  const eventualities = [
    {
      id: "EVE-2026-01",
      employeeId: "EMP-005",
      type: "Incapacidad M\xE9dica (EPS/ARL)",
      startDate: "2026-11-10",
      endDate: "2026-11-12",
      days: 3,
      payrollImpact: "Incapacidad EPS/ARL",
      amount: 0,
      status: "Aplicada en N\xF3mina",
      description: "Incapacidad general EPS Sura por 3 d\xEDas con soporte m\xE9dico radicado.",
      createdAt: "2026-11-10T09:00:00.000Z"
    },
    {
      id: "EVE-2026-02",
      employeeId: "EMP-001",
      type: "Permiso Acad\xE9mico / SENA",
      startDate: "2026-11-24",
      endDate: "2026-11-25",
      days: 2,
      payrollImpact: "Sin impacto salarial",
      amount: 0,
      status: "Activa",
      description: "Ponencia Congreso Internacional de Textiles Sostenibles en Medell\xEDn.",
      createdAt: "2026-11-13T11:20:00.000Z"
    },
    {
      id: "EVE-2026-03",
      employeeId: "EMP-003",
      type: "Bonificaci\xF3n Especial",
      startDate: "2026-11-18",
      endDate: "2026-11-18",
      days: 1,
      payrollImpact: "Bonificaci\xF3n",
      amount: 32e4,
      status: "Aplicada en N\xF3mina",
      description: "Est\xEDmulo por validaci\xF3n de prototipo ergon\xF3mico INAMOD.",
      createdAt: "2026-11-14T15:10:00.000Z"
    },
    {
      id: "EVE-2026-04",
      employeeId: "EMP-006",
      type: "Calamidad Dom\xE9stica",
      startDate: "2026-11-05",
      endDate: "2026-11-06",
      days: 2,
      payrollImpact: "Sin impacto salarial",
      amount: 0,
      status: "Cerrada",
      description: "Licencia remunerada por calamidad familiar debidamente soportada.",
      createdAt: "2026-11-05T08:30:00.000Z"
    }
  ];
  return {
    schemaVersion: 4,
    company: customCompany,
    legislation: structuredClone(legislation),
    employees: structuredClone(employees),
    benefits: structuredClone(benefits),
    vacations: structuredClone(vacations),
    eventualities: structuredClone(eventualities),
    periods: [novPeriod, octPeriod],
    severances: [sampleSeverance],
    electronicDocs,
    auditLogs
  };
}
function createBlankPayrollWorkspace(options) {
  const blankCompany = {
    name: options?.companyName ?? "Pr\xE1ctica Formativa SENA \xB7 N\xF3mina",
    nit: "899.999.034-1",
    address: "Centro de Formaci\xF3n SENA Regional Antioquia",
    city: options?.city ?? "Medell\xEDn, Antioquia",
    activeYear: 2026,
    defaultFrequency: "Mensual"
  };
  const initialPeriod = {
    periodKey: "2026-11",
    label: "Noviembre 2026",
    year: 2026,
    frequency: "Mensual",
    status: "Borrador",
    processedAt: null,
    paidAt: null,
    adjustments: {},
    payslips: []
  };
  return {
    schemaVersion: 4,
    company: blankCompany,
    legislation: structuredClone(legislation),
    employees: [],
    benefits: [],
    vacations: [],
    eventualities: [],
    periods: [initialPeriod],
    severances: [],
    electronicDocs: [],
    auditLogs: []
  };
}
function createInitialSenaPlatformData() {
  const instructors = [
    {
      id: "INST-001",
      fullName: "Prof. Alejandro Restrepo Mej\xEDa",
      documentId: "71380412",
      email: "alejandro.restrepo@misena.edu.co",
      specialty: "Gesti\xF3n del Talento Humano y N\xF3mina",
      active: true,
      createdAt: "2026-02-01T08:00:00.000Z"
    },
    {
      id: "INST-002",
      fullName: "Prof. Valeria Montoya Casta\xF1o",
      documentId: "43912874",
      email: "valeria.montoya@misena.edu.co",
      specialty: "Contabilidad, Prestaciones y Legislaci\xF3n Laboral",
      active: true,
      createdAt: "2026-02-10T08:00:00.000Z"
    }
  ];
  const fichas = [
    {
      id: "FIC-001",
      code: "2847102",
      name: "Recursos Humanos Ma\xF1ana",
      schedule: "Ma\xF1ana (06:00 - 12:00)",
      program: "T\xE9cnico en Recursos Humanos",
      instructorId: "INST-001",
      createdAt: "2026-02-15T07:00:00.000Z"
    },
    {
      id: "FIC-002",
      code: "2847105",
      name: "Recursos Humanos Tarde",
      schedule: "Tarde (12:30 - 18:30)",
      program: "Tecn\xF3logo en Gesti\xF3n del Talento Humano",
      instructorId: "INST-001",
      createdAt: "2026-02-16T13:00:00.000Z"
    },
    {
      id: "FIC-003",
      code: "2910440",
      name: "N\xF3mina y Prestaciones Noche",
      schedule: "Noche (18:30 - 22:00)",
      program: "T\xE9cnico en Contabilizaci\xF3n de Operaciones Comerciales",
      instructorId: "INST-002",
      createdAt: "2026-03-01T18:30:00.000Z"
    }
  ];
  const students = [
    {
      id: "EST-001",
      fullName: "Laura Sof\xEDa G\xF3mez P\xE9rez",
      documentId: "1037654321",
      email: "laura.gomez@soy.sena.edu.co",
      fichaId: "FIC-001",
      instructorId: "INST-001",
      active: true,
      createdAt: "2026-02-20T08:00:00.000Z"
    },
    {
      id: "EST-002",
      fullName: "Juan David Ospina R\xEDos",
      documentId: "1020987654",
      email: "juan.ospina@soy.sena.edu.co",
      fichaId: "FIC-001",
      instructorId: "INST-001",
      active: true,
      createdAt: "2026-02-20T08:15:00.000Z"
    },
    {
      id: "EST-003",
      fullName: "Mariana Herrera Zapata",
      documentId: "1017882233",
      email: "mariana.herrera@soy.sena.edu.co",
      fichaId: "FIC-002",
      instructorId: "INST-001",
      active: true,
      createdAt: "2026-02-21T13:00:00.000Z"
    },
    {
      id: "EST-004",
      fullName: "Santiago Morales Londo\xF1o",
      documentId: "1036778899",
      email: "santiago.morales@soy.sena.edu.co",
      fichaId: "FIC-003",
      instructorId: "INST-002",
      active: true,
      createdAt: "2026-03-02T18:30:00.000Z"
    }
  ];
  const workspaces = {
    "ficha:FIC-001": createInitialSeedData({
      companyName: "Ficha 2847102 \xB7 Recursos Humanos Ma\xF1ana"
    }),
    "ficha:FIC-002": createBlankPayrollWorkspace({
      companyName: "Ficha 2847105 \xB7 Recursos Humanos Tarde"
    }),
    "ficha:FIC-003": createBlankPayrollWorkspace({
      companyName: "Ficha 2910440 \xB7 N\xF3mina y Prestaciones Noche"
    })
  };
  for (const st of students) {
    workspaces[`student:${st.id}`] = createBlankPayrollWorkspace({
      companyName: `Pr\xE1ctica SENA \xB7 ${st.fullName}`
    });
  }
  return {
    schemaVersion: 4,
    instructors,
    fichas,
    students,
    workspaces
  };
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var DATA_DIR = path.join(__dirname, "data");
var DB_PATH = path.join(DATA_DIR, "payroll-db.json");
var AUTH_DB_PATH = path.join(DATA_DIR, "auth.db");
var firebaseAppletConfig = (() => {
  try {
    return JSON.parse(
      fs.readFileSync(path.join(__dirname, "firebase-applet-config.json"), "utf8")
    );
  } catch {
    return {};
  }
})();
var GOOGLE_OAUTH_CLIENT_ID = firebaseAppletConfig.oAuthClientId ?? "";
var GOOGLE_PROJECT_ID = firebaseAppletConfig.projectId ?? "";
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
console.error("[Google OAuth] oAuthClientId esperado (proyecto):", GOOGLE_OAUTH_CLIENT_ID);
console.error("[Google OAuth] projectId esperado:", GOOGLE_PROJECT_ID);
var sqlDb = new Database(AUTH_DB_PATH);
sqlDb.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    document_id TEXT DEFAULT '',
    email TEXT UNIQUE NOT NULL,
    phone TEXT DEFAULT '',
    password_salt TEXT,
    password_hash TEXT,
    auth_provider TEXT DEFAULT 'password',
    role TEXT DEFAULT 'PERSONA_NATURAL',
    active INTEGER DEFAULT 1,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
`);
function stmt(sql) {
  return sqlDb.prepare(sql);
}
var insertUser = stmt(`
  INSERT OR REPLACE INTO users (id, full_name, document_id, email, phone, password_salt, password_hash, auth_provider, role, active, created_at)
  VALUES (@id, @fullName, @documentId, @email, @phone, @passwordSalt, @passwordHash, @authProvider, @role, @active, @createdAt)
`);
var deleteUser = stmt(`DELETE FROM users WHERE id = @id`);
var selectUserByEmail = stmt(`SELECT * FROM users WHERE email = @email`);
var selectUserById = stmt(`SELECT * FROM users WHERE id = @id`);
var selectAllNaturalAccounts = stmt(`SELECT * FROM users WHERE active = 1`);
var upsertSession = stmt(`
  INSERT OR REPLACE INTO sessions (token, user_id, role, actor_id, email, full_name, expires_at)
  VALUES (@token, @userId, @role, @actorId, @email, @fullName, @expiresAt)
`);
var selectSession = stmt(`SELECT * FROM sessions WHERE token = @token`);
var deleteSession = stmt(`DELETE FROM sessions WHERE token = @token`);
var deleteExpiredSessions = stmt(`DELETE FROM sessions WHERE expires_at <= @now`);
function readNaturalAccounts() {
  const rows = selectAllNaturalAccounts.all();
  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    documentId: row.document_id,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at,
    active: row.active === 1,
    role: row.role,
    passwordSalt: row.password_salt ?? "",
    passwordHash: row.password_hash ?? "",
    authProvider: row.auth_provider ?? "password"
  }));
}
function saveNaturalAccounts(accounts) {
  const existing = readNaturalAccounts();
  const existingIds = new Set(existing.map((a) => a.id));
  const incomingIds = new Set(accounts.map((a) => a.id));
  for (const id of existingIds) {
    if (!incomingIds.has(id)) {
      deleteUser.run({ id });
    }
  }
  for (const account of accounts) {
    insertUser.run({
      id: account.id,
      fullName: account.fullName,
      documentId: account.documentId,
      email: account.email,
      phone: account.phone ?? "",
      passwordSalt: account.passwordSalt,
      passwordHash: account.passwordHash,
      authProvider: account.authProvider ?? "password",
      role: account.role ?? "PERSONA_NATURAL",
      active: account.active ? 1 : 0,
      createdAt: account.createdAt
    });
  }
}
function createSession(token, actor) {
  upsertSession.run({
    token,
    userId: actor.actorId,
    role: actor.role,
    actorId: actor.actorId,
    email: actor.email,
    fullName: actor.fullName,
    expiresAt: actor.expiresAt
  });
}
function getSession(token) {
  const row = selectSession.get({ token });
  if (!row) return void 0;
  if (row.expires_at <= Date.now()) {
    deleteSession.run({ token });
    return void 0;
  }
  return {
    role: row.role,
    actorId: row.actor_id,
    email: row.email,
    fullName: row.full_name,
    expiresAt: row.expires_at
  };
}
function removeSession(token) {
  deleteSession.run({ token });
}
function publicNaturalAccount(account) {
  const { passwordSalt: _salt, passwordHash: _hash, ...publicAccount } = account;
  return publicAccount;
}
function passwordMatches(password, salt, expectedHash) {
  const actualHash = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  return actualHash.length === expected.length && timingSafeEqual(actualHash, expected);
}
var ciiuCatalogCache = null;
var ciiuCatalogRequest = null;
async function loadCiiuCatalog() {
  if (ciiuCatalogCache && ciiuCatalogCache.expiresAt > Date.now()) {
    return ciiuCatalogCache.activities;
  }
  if (ciiuCatalogRequest) return ciiuCatalogRequest;
  ciiuCatalogRequest = (async () => {
    const url = new URL("https://www.datos.gov.co/resource/nuke-fusu.json");
    url.searchParams.set("$limit", "1000");
    url.searchParams.set("$where", "status = '1'");
    url.searchParams.set("$order", "code");
    const response = await fetch(url, { signal: AbortSignal.timeout(12e3) });
    if (!response.ok) throw new Error(`El cat\xE1logo oficial respondi\xF3 HTTP ${response.status}.`);
    const rows = await response.json();
    const activities = rows.filter((row) => row.code && row.description && row.status !== "0").map((row) => ({
      code: String(row.code).trim(),
      description: String(row.description).trim().replace(/\.$/, ""),
      function: String(row.description).trim().replace(/\.$/, "")
    }));
    if (!activities.length) throw new Error("El cat\xE1logo oficial no devolvi\xF3 actividades.");
    ciiuCatalogCache = { activities, expiresAt: Date.now() + 24 * 60 * 60 * 1e3 };
    return activities;
  })();
  try {
    return await ciiuCatalogRequest;
  } finally {
    ciiuCatalogRequest = null;
  }
}
function ensurePlatformDatabase() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createInitialSenaPlatformData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    if (parsed.schemaVersion !== 4 || !Array.isArray(parsed.instructors) || !Array.isArray(parsed.fichas) || !Array.isArray(parsed.students) || !parsed.workspaces) {
      const seed = createInitialSenaPlatformData();
      fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    return parsed;
  } catch {
    const seed = createInitialSenaPlatformData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
    return seed;
  }
}
function savePlatformDatabase(state) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), "utf-8");
}
function parseActorContext(req) {
  const authenticatedActor = req.authenticatedActor;
  if (authenticatedActor) {
    return {
      role: authenticatedActor.role,
      actorId: authenticatedActor.actorId,
      requestedWorkspaceId: String(
        req.header("x-workspace-id") ?? req.query.workspaceId ?? ""
      ).trim(),
      demoUser: authenticatedActor.email
    };
  }
  const rawRole = String(
    req.header("x-demo-role") ?? req.query.role ?? "ADMINISTRADOR"
  ).toUpperCase();
  const role = rawRole === "INSTRUCTOR" ? "INSTRUCTOR" : rawRole === "ESTUDIANTE" ? "ESTUDIANTE" : "ADMINISTRADOR";
  const actorId = String(
    req.header("x-actor-id") ?? req.query.actorId ?? ""
  ).trim();
  const requestedWorkspaceId = String(
    req.header("x-workspace-id") ?? req.query.workspaceId ?? ""
  ).trim();
  const demoUser = String(req.header("x-demo-user") ?? "").trim();
  return { role, actorId, requestedWorkspaceId, demoUser };
}
function resolveEffectiveActorId(state, role, actorId) {
  if (role === "ADMINISTRADOR") return "ADMIN";
  if (role === "INSTRUCTOR") {
    if (state.instructors.some((i) => i.id === actorId)) return actorId;
    return state.instructors[0]?.id ?? "";
  }
  if (role === "PERSONA_NATURAL") return actorId;
  if (state.students.some((s) => s.id === actorId)) return actorId;
  return state.students[0]?.id ?? "";
}
function appendAudit(db, req, role, actorName, params) {
  const usuario = req.header("x-demo-user") || actorName || "usuario@sena.edu.co";
  const entry = {
    id: `AUD-${String(db.auditLogs.length + 1).padStart(3, "0")}`,
    usuario,
    rol: role,
    accion: params.accion,
    entidadAfectada: params.entidadAfectada,
    datosAnteriores: JSON.stringify(params.datosAnteriores),
    datosNuevos: JSON.stringify(params.datosNuevos),
    ipOrigen: req.ip || "127.0.0.1",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
}
function syncDraftPeriodsAndDocs(db) {
  db.periods = db.periods.map(
    (period) => period.status === "Borrador" ? recalculateDraftPeriod(
      period,
      db.employees,
      db.benefits,
      db.vacations,
      db.legislation,
      db.eventualities
    ) : period
  );
  const existingDocMap = new Map(
    db.electronicDocs.map((d) => [d.payslipId, d])
  );
  const activePayslipIds = /* @__PURE__ */ new Set();
  for (const period of db.periods) {
    for (const slip of period.payslips) {
      activePayslipIds.add(slip.id);
      const existing = existingDocMap.get(slip.id);
      if (!existing || existing.status === "PENDIENTE") {
        const updatedDoc = buildElectronicDocFromPayslip(
          slip,
          db.company,
          existing
        );
        existingDocMap.set(slip.id, updatedDoc);
      }
    }
  }
  db.electronicDocs = Array.from(existingDocMap.values()).filter((d) => activePayslipIds.has(d.payslipId)).sort((a, b) => b.periodKey.localeCompare(a.periodKey));
  return db;
}
function summarizeWorkspace(db) {
  const totalPayslips = db.periods.reduce((sum, p) => sum + p.payslips.length, 0);
  return {
    employeeCount: db.employees.length,
    payslipCount: totalPayslips,
    vacationCount: db.vacations.length,
    eventualityCount: db.eventualities.length,
    severanceCount: db.severances.length,
    latestPeriodStatus: db.periods[0]?.status ?? "Borrador"
  };
}
function canReadWorkspace(state, role, effectiveActorId, workspaceId) {
  if (!workspaceId || !state.workspaces[workspaceId]) return false;
  if (role === "ADMINISTRADOR") return true;
  if (role === "PERSONA_NATURAL") return workspaceId === `person:${effectiveActorId}`;
  if (role === "ESTUDIANTE") {
    return workspaceId === `student:${effectiveActorId}`;
  }
  if (workspaceId.startsWith("ficha:")) {
    const fichaId = workspaceId.slice("ficha:".length);
    const ficha = state.fichas.find((f) => f.id === fichaId);
    return ficha?.instructorId === effectiveActorId;
  }
  if (workspaceId.startsWith("student:")) {
    const studentId = workspaceId.slice("student:".length);
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return false;
    const ficha = state.fichas.find((f) => f.id === student.fichaId);
    return ficha?.instructorId === effectiveActorId;
  }
  return false;
}
function canWriteWorkspace(state, role, effectiveActorId, workspaceId) {
  if (!workspaceId || !state.workspaces[workspaceId]) return false;
  if (role === "ADMINISTRADOR") return true;
  if (role === "PERSONA_NATURAL") return workspaceId === `person:${effectiveActorId}`;
  if (role === "ESTUDIANTE") {
    return workspaceId === `student:${effectiveActorId}`;
  }
  if (workspaceId.startsWith("ficha:")) {
    const fichaId = workspaceId.slice("ficha:".length);
    const ficha = state.fichas.find((f) => f.id === fichaId);
    return ficha?.instructorId === effectiveActorId;
  }
  return false;
}
function resolveWorkspaceOrFail(req, res, state, mode) {
  const ctx = parseActorContext(req);
  const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
  let workspaceId = ctx.requestedWorkspaceId;
  if (ctx.role === "PERSONA_NATURAL") {
    const ownWorkspaceId = `person:${effectiveActorId}`;
    if (workspaceId && workspaceId !== ownWorkspaceId) {
      res.status(403).json({ error: "Una persona natural solo puede operar en su propio espacio." });
      return null;
    }
    workspaceId = ownWorkspaceId;
  } else if (ctx.role === "ESTUDIANTE") {
    const ownWorkspaceId = `student:${effectiveActorId}`;
    if (workspaceId && workspaceId !== ownWorkspaceId) {
      res.status(403).json({
        error: "Acceso denegado: como estudiante solo puedes operar dentro de tu propio panel en blanco."
      });
      return null;
    }
    workspaceId = ownWorkspaceId;
  } else if (!workspaceId) {
    if (ctx.role === "INSTRUCTOR") {
      const firstFicha = state.fichas.find((f) => f.instructorId === effectiveActorId);
      workspaceId = firstFicha ? `ficha:${firstFicha.id}` : "";
    } else {
      const firstFicha = state.fichas[0];
      workspaceId = firstFicha ? `ficha:${firstFicha.id}` : Object.keys(state.workspaces)[0] ?? "";
    }
  }
  const allowed = mode === "write" ? canWriteWorkspace(state, ctx.role, effectiveActorId, workspaceId) : canReadWorkspace(state, ctx.role, effectiveActorId, workspaceId);
  if (!allowed) {
    res.status(403).json({
      error: mode === "write" ? "No tienes permisos para modificar este espacio de trabajo." : "Acceso denegado: no puedes visualizar informaci\xF3n de otros instructores o estudiantes."
    });
    return null;
  }
  const db = state.workspaces[workspaceId];
  let actorLabel = "admin.sena@misena.edu.co";
  if (ctx.role === "INSTRUCTOR") {
    actorLabel = state.instructors.find((i) => i.id === effectiveActorId)?.email ?? "instructor@misena.edu.co";
  } else if (ctx.role === "ESTUDIANTE" || ctx.role === "PERSONA_NATURAL") {
    actorLabel = state.students.find((s) => s.id === effectiveActorId)?.email ?? "estudiante@soy.sena.edu.co";
  }
  return {
    role: ctx.role,
    actorId: effectiveActorId,
    actorLabel,
    workspaceId,
    db
  };
}
function buildScopedPlatformResponse(state, req, overrideWorkspaceId) {
  const ctx = parseActorContext(req);
  const role = ctx.role;
  const actorId = resolveEffectiveActorId(state, role, ctx.actorId);
  const reqWs = overrideWorkspaceId ?? ctx.requestedWorkspaceId;
  let scopedInstructors = [];
  let scopedFichas = [];
  let scopedStudents = [];
  let scopedNaturalPersons = [];
  const scopedWorkspaces = {};
  const workspaceSummaries = {};
  if (role === "ADMINISTRADOR") {
    scopedInstructors = state.instructors;
    scopedFichas = state.fichas;
    scopedStudents = state.students;
    for (const [key, ws] of Object.entries(state.workspaces)) {
      const synced = syncDraftPeriodsAndDocs(ws);
      scopedWorkspaces[key] = synced;
      workspaceSummaries[key] = summarizeWorkspace(synced);
    }
  } else if (role === "INSTRUCTOR") {
    scopedInstructors = state.instructors.filter((i) => i.id === actorId);
    scopedFichas = state.fichas.filter((f) => f.instructorId === actorId);
    const ownFichaIds = new Set(scopedFichas.map((f) => f.id));
    scopedStudents = state.students.filter((s) => ownFichaIds.has(s.fichaId));
    for (const ficha of scopedFichas) {
      const key = `ficha:${ficha.id}`;
      const ws = state.workspaces[key];
      if (ws) {
        const synced = syncDraftPeriodsAndDocs(ws);
        scopedWorkspaces[key] = synced;
        workspaceSummaries[key] = summarizeWorkspace(synced);
      }
    }
    for (const student of scopedStudents) {
      const key = `student:${student.id}`;
      const ws = state.workspaces[key];
      if (ws) {
        const synced = syncDraftPeriodsAndDocs(ws);
        scopedWorkspaces[key] = synced;
        workspaceSummaries[key] = summarizeWorkspace(synced);
      }
    }
  } else if (role === "ESTUDIANTE") {
    const selfStudent = state.students.find((s) => s.id === actorId);
    scopedStudents = selfStudent ? [selfStudent] : [];
    scopedFichas = selfStudent ? state.fichas.filter((f) => f.id === selfStudent.fichaId) : [];
    const ownFicha = scopedFichas[0];
    scopedInstructors = ownFicha ? state.instructors.filter((i) => i.id === ownFicha.instructorId) : [];
    if (selfStudent) {
      const key = `student:${selfStudent.id}`;
      const ws = state.workspaces[key];
      if (ws) {
        const synced = syncDraftPeriodsAndDocs(ws);
        scopedWorkspaces[key] = synced;
        workspaceSummaries[key] = summarizeWorkspace(synced);
      }
    }
  } else {
    const account = readNaturalAccounts().find((item) => item.id === actorId && item.active);
    if (account) {
      scopedNaturalPersons = [publicNaturalAccount(account)];
      const key = `person:${account.id}`;
      const workspace = state.workspaces[key];
      if (workspace) {
        const synced = syncDraftPeriodsAndDocs(workspace);
        scopedWorkspaces[key] = synced;
        workspaceSummaries[key] = summarizeWorkspace(synced);
      }
    }
  }
  let activeWorkspaceId = "";
  if (role === "PERSONA_NATURAL") {
    activeWorkspaceId = actorId ? `person:${actorId}` : "";
  } else if (role === "ESTUDIANTE") {
    activeWorkspaceId = actorId ? `student:${actorId}` : "";
  } else if (reqWs && scopedWorkspaces[reqWs]) {
    activeWorkspaceId = reqWs;
  } else if (role === "INSTRUCTOR") {
    const firstFicha = scopedFichas[0];
    activeWorkspaceId = firstFicha ? `ficha:${firstFicha.id}` : "";
  } else {
    const firstFicha = scopedFichas[0];
    activeWorkspaceId = firstFicha ? `ficha:${firstFicha.id}` : Object.keys(scopedWorkspaces)[0] ?? "";
  }
  const allVisibleWorkspaces = Object.values(scopedWorkspaces);
  const globalStats = {
    totalInstructors: scopedInstructors.length,
    activeInstructors: scopedInstructors.filter((i) => i.active).length,
    totalFichas: scopedFichas.length,
    totalStudents: scopedStudents.length,
    activeStudents: scopedStudents.filter((s) => s.active).length,
    totalWorkersAcrossWorkspaces: allVisibleWorkspaces.reduce(
      (sum, ws) => sum + ws.employees.length,
      0
    ),
    totalPayslipsAcrossWorkspaces: allVisibleWorkspaces.reduce(
      (sum, ws) => sum + ws.periods.reduce((ps, p) => ps + p.payslips.length, 0),
      0
    )
  };
  return {
    schemaVersion: state.schemaVersion,
    role,
    actorId,
    activeWorkspaceId,
    globalStats,
    instructors: scopedInstructors,
    fichas: scopedFichas,
    students: scopedStudents,
    naturalPersons: role === "ADMINISTRADOR" ? readNaturalAccounts().filter((account) => account.active).map(publicNaturalAccount) : scopedNaturalPersons,
    workspaces: scopedWorkspaces,
    workspaceSummaries
  };
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));
  app.post("/api/auth/login", (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    const state = ensurePlatformDatabase();
    let actor = null;
    const isProduction = process.env.NODE_ENV === "production";
    const adminPassword = process.env.ADMIN_PASSWORD ?? (isProduction ? "" : "admin123");
    const instructorDefaultPassword = process.env.INSTRUCTOR_DEMO_PASSWORD ?? (isProduction ? "" : "inst123");
    const studentDefaultPassword = process.env.STUDENT_DEMO_PASSWORD ?? (isProduction ? "" : "est123");
    let instructorPasswords = {};
    let studentPasswords = {};
    try {
      instructorPasswords = JSON.parse(process.env.INSTRUCTOR_PASSWORDS_JSON ?? "{}");
      studentPasswords = JSON.parse(process.env.STUDENT_PASSWORDS_JSON ?? "{}");
    } catch {
      res.status(500).json({ error: "La configuraci\xF3n de credenciales del servidor no es v\xE1lida." });
      return;
    }
    if (email === String(process.env.ADMIN_EMAIL ?? "admin@inamoc.edu.co").toLowerCase() && adminPassword.length > 0 && password === adminPassword) {
      actor = {
        role: "ADMINISTRADOR",
        actorId: "ADMIN",
        email,
        fullName: "Administrador del Sistema"
      };
    } else {
      const personalAccount = readNaturalAccounts().find(
        (item) => item.email.toLowerCase() === email && item.active && item.authProvider !== "google"
      );
      const instructor = state.instructors.find(
        (item) => item.email.toLowerCase() === email && item.active
      );
      const student = state.students.find(
        (item) => item.email.toLowerCase() === email && item.active
      );
      const expectedInstructorPassword = instructorPasswords[email] ?? (!isProduction ? instructorDefaultPassword : "");
      const expectedStudentPassword = studentPasswords[email] ?? (!isProduction ? studentDefaultPassword : "");
      if (personalAccount && passwordMatches(password, personalAccount.passwordSalt, personalAccount.passwordHash)) {
        actor = {
          role: "PERSONA_NATURAL",
          actorId: personalAccount.id,
          email: personalAccount.email,
          fullName: personalAccount.fullName
        };
      } else if (instructor && expectedInstructorPassword.length > 0 && password === expectedInstructorPassword) {
        actor = {
          role: "INSTRUCTOR",
          actorId: instructor.id,
          email: instructor.email,
          fullName: instructor.fullName
        };
      } else if (student && expectedStudentPassword.length > 0 && password === expectedStudentPassword) {
        actor = {
          role: "ESTUDIANTE",
          actorId: student.id,
          email: student.email,
          fullName: student.fullName
        };
      }
    }
    if (!actor) {
      res.status(401).json({ error: "Correo o contrase\xF1a incorrectos, o cuenta inactiva." });
      return;
    }
    const token = randomUUID();
    createSession(token, { ...actor, expiresAt: Date.now() + 8 * 60 * 60 * 1e3 });
    const cookieOptions = [
      `auth_session=${token}`,
      "HttpOnly",
      "SameSite=Strict",
      "Path=/",
      "Max-Age=28800",
      ...isProduction ? ["Secure"] : []
    ];
    res.setHeader("Set-Cookie", cookieOptions.join("; "));
    res.json({
      user: {
        id: actor.actorId,
        email: actor.email,
        full_name: actor.fullName,
        role: actor.role
      }
    });
  });
  app.post("/api/auth/register", (req, res) => {
    const fullName = String(req.body?.fullName ?? "").trim().replace(/\s+/g, " ");
    const documentId = String(req.body?.documentId ?? "").trim();
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const phone = String(req.body?.phone ?? "").trim();
    const password = String(req.body?.password ?? "");
    const passwordConfirmation = String(req.body?.passwordConfirmation ?? "");
    const acceptedTerms = req.body?.acceptedTerms === true;
    if (fullName.length < 3 || documentId.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Ingresa nombre completo, documento y un correo v\xE1lido." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "La contrase\xF1a debe tener al menos 8 caracteres." });
      return;
    }
    if (password !== passwordConfirmation) {
      res.status(400).json({ error: "Las contrase\xF1as no coinciden." });
      return;
    }
    if (!acceptedTerms) {
      res.status(400).json({ error: "Debes aceptar el aviso de tratamiento de datos para continuar." });
      return;
    }
    const platform = ensurePlatformDatabase();
    const accounts = readNaturalAccounts();
    const normalizedDocument = documentId.toLowerCase().replace(/[^a-z0-9]/g, "");
    const emailInUse = accounts.some((account2) => account2.email.toLowerCase() === email) || platform.instructors.some((instructor) => instructor.email.toLowerCase() === email) || platform.students.some((student) => student.email.toLowerCase() === email) || email === String(process.env.ADMIN_EMAIL ?? "admin@inamoc.edu.co").toLowerCase();
    const documentInUse = accounts.some(
      (account2) => account2.documentId.toLowerCase().replace(/[^a-z0-9]/g, "") === normalizedDocument
    );
    if (emailInUse) {
      res.status(409).json({ error: "Ya existe una cuenta registrada con ese correo." });
      return;
    }
    if (documentInUse) {
      res.status(409).json({ error: "Ya existe una cuenta registrada con ese documento." });
      return;
    }
    const id = `PN-${randomUUID()}`;
    const passwordSalt = randomBytes(16).toString("hex");
    const passwordHash = scryptSync(password, passwordSalt, 64).toString("hex");
    const account = {
      id,
      fullName,
      documentId,
      email,
      phone,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      active: true,
      role: "PERSONA_NATURAL",
      passwordSalt,
      passwordHash,
      authProvider: "password"
    };
    accounts.push(account);
    saveNaturalAccounts(accounts);
    platform.workspaces[`person:${id}`] = createBlankPayrollWorkspace({
      companyName: `Espacio personal \xB7 ${fullName}`
    });
    savePlatformDatabase(platform);
    const token = randomUUID();
    createSession(token, {
      role: "PERSONA_NATURAL",
      actorId: id,
      email,
      fullName,
      expiresAt: Date.now() + 8 * 60 * 60 * 1e3
    });
    const isProduction = process.env.NODE_ENV === "production";
    res.setHeader("Set-Cookie", [
      `auth_session=${token}`,
      "HttpOnly",
      "SameSite=Strict",
      "Path=/",
      "Max-Age=28800",
      ...isProduction ? ["Secure"] : []
    ].join("; "));
    res.status(201).json({
      user: { id, email, full_name: fullName, role: "PERSONA_NATURAL" }
    });
  });
  app.post("/api/auth/google", async (req, res) => {
    const idToken = String(req.body?.idToken ?? "").trim();
    if (!idToken) {
      res.status(400).json({ error: "Google no devolvi" + String.fromCharCode(237) + " un token de identidad." });
      return;
    }
    try {
      const apiKey = String(process.env.FIREBASE_API_KEY ?? firebaseAppletConfig.apiKey ?? "");
      if (!apiKey) {
        res.status(503).json({ error: "Falta configurar la API key de Firebase en el servidor." });
        return;
      }
      const verifyResponse = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
          signal: AbortSignal.timeout(1e4)
        }
      );
      if (!verifyResponse.ok) {
        const errorBody = await verifyResponse.text().catch(() => "");
        console.error("[Google OAuth] Firebase accounts:lookup fall\xF3:", {
          status: verifyResponse.status,
          statusText: verifyResponse.statusText,
          body: errorBody,
          idTokenPrefix: idToken.substring(0, 20) + "..."
        });
        res.status(401).json({ error: "No se pudo validar el token de Google." });
        return;
      }
      const verifyPayload = await verifyResponse.json();
      const verifiedUser = verifyPayload.users?.[0];
      if (!verifyResponse.ok || !verifiedUser?.localId || !verifiedUser.email || !verifiedUser.emailVerified) {
        res.status(401).json({ error: "Firebase no pudo validar una cuenta Google verificada." });
        return;
      }
      const hasGoogleProvider = verifiedUser?.providerUserInfo?.some(
        (provider) => provider.providerId === "google.com"
      );
      if (!hasGoogleProvider) {
        res.status(401).json({ error: "La cuenta no proviene de Google." });
        return;
      }
      const email = verifiedUser.email.trim().toLowerCase();
      if (email === String(process.env.ADMIN_EMAIL ?? "admin@inamoc.edu.co").toLowerCase()) {
        res.status(403).json({ error: "El correo administrativo debe ingresar por su m\xE9todo institucional configurado." });
        return;
      }
      const platform = ensurePlatformDatabase();
      let role = "PERSONA_NATURAL";
      let actorId = `PN-${verifiedUser.localId}`;
      let fullName = verifiedUser.displayName?.trim() || email.split("@")[0];
      const existingInstructor = platform.instructors.find((item) => item.email.toLowerCase() === email && item.active);
      const existingStudent = platform.students.find((item) => item.email.toLowerCase() === email && item.active);
      const existingNaturalAccount = readNaturalAccounts().find((item) => item.email.toLowerCase() === email && item.active);
      if (existingInstructor) {
        role = "INSTRUCTOR";
        actorId = existingInstructor.id;
        fullName = existingInstructor.fullName;
      } else if (existingStudent) {
        role = "ESTUDIANTE";
        actorId = existingStudent.id;
        fullName = existingStudent.fullName;
      } else {
        const accounts = readNaturalAccounts();
        if (existingNaturalAccount) {
          actorId = existingNaturalAccount.id;
          fullName = existingNaturalAccount.fullName;
        } else {
          const accountId = actorId;
          const randomSalt = randomBytes(16).toString("hex");
          accounts.push({
            id: accountId,
            fullName,
            documentId: "",
            email,
            phone: "",
            createdAt: (/* @__PURE__ */ new Date()).toISOString(),
            active: true,
            role: "PERSONA_NATURAL",
            authProvider: "google",
            passwordSalt: randomSalt,
            passwordHash: scryptSync(randomBytes(32).toString("hex"), randomBytes(16).toString("hex"), 64).toString("hex")
          });
          saveNaturalAccounts(accounts);
          platform.workspaces[`person:${accountId}`] = createBlankPayrollWorkspace({
            companyName: `Espacio personal \xB7 ${fullName}`
          });
          savePlatformDatabase(platform);
        }
      }
      const sessionToken = randomUUID();
      createSession(sessionToken, {
        role,
        actorId,
        email,
        fullName,
        expiresAt: Date.now() + 8 * 60 * 60 * 1e3
      });
      const isProduction = process.env.NODE_ENV === "production";
      res.setHeader("Set-Cookie", [
        `auth_session=${sessionToken}`,
        "HttpOnly",
        "SameSite=Strict",
        "Path=/",
        "Max-Age=28800",
        ...isProduction ? ["Secure"] : []
      ].join("; "));
      res.json({ user: { id: actorId, email, full_name: fullName, role } });
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? `No se pudo validar Google: ${error.message}` : "No se pudo validar la cuenta de Google."
      });
    }
  });
  app.use("/api", (req, res, next) => {
    if (req.path === "/auth/login" || req.path === "/auth/register" || req.path === "/auth/google") {
      next();
      return;
    }
    const token = String(req.headers.cookie ?? "").split(";").map((part) => part.trim()).find((part) => part.startsWith("auth_session="))?.slice("auth_session=".length) ?? "";
    const actor = getSession(token);
    if (!actor) {
      if (token) removeSession(token);
      res.status(401).json({ error: "La sesi\xF3n no es v\xE1lida o expir\xF3. Inicia sesi\xF3n nuevamente." });
      return;
    }
    req.authenticatedActor = actor;
    next();
  });
  app.get("/api/auth/session", (req, res) => {
    const actor = req.authenticatedActor;
    if (!actor) {
      res.status(401).json({ error: "Sesi\xF3n no autenticada." });
      return;
    }
    res.json({
      user: { id: actor.actorId, email: actor.email, full_name: actor.fullName, role: actor.role }
    });
  });
  app.post("/api/auth/logout", (req, res) => {
    const token = String(req.headers.cookie ?? "").split(";").map((part) => part.trim()).find((part) => part.startsWith("auth_session="))?.slice("auth_session=".length) ?? "";
    removeSession(token);
    res.setHeader("Set-Cookie", "auth_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");
    res.status(204).end();
  });
  app.use("/api/sena", (req, res, next) => {
    const actor = req.authenticatedActor;
    if (actor?.role !== "PERSONA_NATURAL") {
      next();
      return;
    }
    const match = req.path.match(/^\/workspaces\/([^/]+)\/reset-blank$/);
    const requestedWorkspace = match ? decodeURIComponent(match[1]) : "";
    if (req.method === "POST" && requestedWorkspace === `person:${actor.actorId}`) {
      next();
      return;
    }
    res.status(403).json({ error: "Esta funci\xF3n es solo para cuentas SENA de administraci\xF3n o docencia." });
  });
  app.get("/api/catalogs/ciiu", async (req, res) => {
    try {
      const activities = await loadCiiuCatalog();
      const query = String(req.query.q ?? "").trim();
      const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      const normalizedQuery = normalize(query);
      const matches = normalizedQuery ? activities.filter((activity) => {
        const codeMatch = activity.code.toLowerCase().includes(normalizedQuery);
        const description = normalize(activity.description);
        const allTermsMatch = normalizedQuery.split(/\s+/).filter(Boolean).every((term) => description.includes(term));
        return codeMatch || allTermsMatch;
      }) : activities;
      res.setHeader("Cache-Control", "private, max-age=300");
      res.json({
        source: "Datos Abiertos Colombia \xB7 Positiva \xB7 basado en cat\xE1logos DANE/DIAN",
        sourceUrl: "https://www.datos.gov.co/d/nuke-fusu",
        dataset: "nuke-fusu",
        total: matches.length,
        activities: matches.slice(0, 40)
      });
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? `No se pudo consultar el cat\xE1logo oficial CIIU: ${error.message}` : "No se pudo consultar el cat\xE1logo oficial CIIU."
      });
    }
  });
  app.get("/api/demo/actors", (req, res) => {
    if (parseActorContext(req).role !== "ADMINISTRADOR") {
      res.status(403).json({ error: "Solo el administrador puede consultar el directorio de actores." });
      return;
    }
    const state = ensurePlatformDatabase();
    res.json({
      instructors: state.instructors.map((i) => ({
        id: i.id,
        fullName: i.fullName
      })),
      students: state.students.map((s) => ({
        id: s.id,
        fullName: s.fullName
      }))
    });
  });
  app.get("/api/platform", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    if (ctx.requestedWorkspaceId) {
      if (!canReadWorkspace(state, ctx.role, effectiveActorId, ctx.requestedWorkspaceId)) {
        res.status(403).json({
          error: "Acceso denegado: no puedes acceder a espacios de trabajo de otros usuarios."
        });
        return;
      }
    }
    res.json(buildScopedPlatformResponse(state, req));
  });
  app.get("/api/state", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "read");
    if (!resolved) return;
    res.json(syncDraftPeriodsAndDocs(resolved.db));
  });
  app.post("/api/demo/reset", (req, res) => {
    const ctx = parseActorContext(req);
    if (ctx.role !== "ADMINISTRADOR") {
      res.status(403).json({
        error: "Solo el Administrador SENA puede reiniciar toda la plataforma."
      });
      return;
    }
    const seed = createInitialSenaPlatformData();
    savePlatformDatabase(seed);
    res.json(buildScopedPlatformResponse(seed, req));
  });
  app.post("/api/sena/workspaces/:workspaceId/reset-blank", (req, res) => {
    const state = ensurePlatformDatabase();
    const { workspaceId } = req.params;
    const ctx = parseActorContext(req);
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    if (!canWriteWorkspace(state, ctx.role, effectiveActorId, workspaceId)) {
      res.status(403).json({
        error: "No tienes permisos para reiniciar este panel."
      });
      return;
    }
    const existingCompanyName = state.workspaces[workspaceId]?.company.name ?? "Pr\xE1ctica Formativa SENA";
    state.workspaces[workspaceId] = createBlankPayrollWorkspace({
      companyName: existingCompanyName
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/sena/instructors", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role !== "ADMINISTRADOR") {
      res.status(403).json({
        error: "Solo el Administrador puede registrar instructores."
      });
      return;
    }
    const payload = req.body;
    if (!payload.fullName?.trim() || !payload.email?.trim()) {
      res.status(400).json({ error: "Nombre y correo son obligatorios." });
      return;
    }
    const nextNum = state.instructors.reduce((max, inst) => {
      const n = Number(inst.id.replace("INST-", ""));
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0) + 1;
    const newInstructor = {
      id: `INST-${String(nextNum).padStart(3, "0")}`,
      fullName: payload.fullName.trim(),
      documentId: String(payload.documentId ?? "").trim() || "00000000",
      email: payload.email.trim(),
      specialty: payload.specialty?.trim() || "Gesti\xF3n Humana y N\xF3mina",
      active: payload.active ?? true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    state.instructors.push(newInstructor);
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req));
  });
  app.put("/api/sena/instructors/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role !== "ADMINISTRADOR") {
      res.status(403).json({
        error: "Solo el Administrador puede editar instructores."
      });
      return;
    }
    const { id } = req.params;
    const idx = state.instructors.findIndex((i) => i.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Instructor no encontrado." });
      return;
    }
    const patch = req.body;
    state.instructors[idx] = { ...state.instructors[idx], ...patch, id };
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req));
  });
  app.delete("/api/sena/instructors/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role !== "ADMINISTRADOR") {
      res.status(403).json({
        error: "Solo el Administrador puede eliminar instructores."
      });
      return;
    }
    const { id } = req.params;
    const existing = state.instructors.find((i) => i.id === id);
    if (!existing) {
      res.status(404).json({ error: "Instructor no encontrado." });
      return;
    }
    const removedFichaIds = new Set(
      state.fichas.filter((f) => f.instructorId === id).map((f) => f.id)
    );
    const removedStudentIds = new Set(
      state.students.filter((s) => s.instructorId === id || removedFichaIds.has(s.fichaId)).map((s) => s.id)
    );
    state.instructors = state.instructors.filter((i) => i.id !== id);
    state.fichas = state.fichas.filter((f) => !removedFichaIds.has(f.id));
    state.students = state.students.filter((s) => !removedStudentIds.has(s.id));
    for (const fId of removedFichaIds) {
      delete state.workspaces[`ficha:${fId}`];
    }
    for (const sId of removedStudentIds) {
      delete state.workspaces[`student:${sId}`];
    }
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req));
  });
  app.post("/api/sena/fichas", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role === "ESTUDIANTE") {
      res.status(403).json({
        error: "Los estudiantes no pueden crear fichas ni grupos."
      });
      return;
    }
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    const payload = req.body;
    if (!payload.name?.trim()) {
      res.status(400).json({ error: "El nombre de la ficha / clase es obligatorio." });
      return;
    }
    const targetInstructorId = ctx.role === "INSTRUCTOR" ? effectiveActorId : payload.instructorId || state.instructors[0]?.id || "";
    if (!state.instructors.some((i) => i.id === targetInstructorId)) {
      res.status(404).json({ error: "Instructor asignado no encontrado." });
      return;
    }
    const nextNum = state.fichas.reduce((max, f) => {
      const n = Number(f.id.replace("FIC-", ""));
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0) + 1;
    const fichaId = `FIC-${String(nextNum).padStart(3, "0")}`;
    const code = payload.code?.trim() || String(292e4 + nextNum * 111);
    const newFicha = {
      id: fichaId,
      code,
      name: payload.name.trim(),
      schedule: payload.schedule?.trim() || "Ma\xF1ana (06:00 - 12:00)",
      program: payload.program?.trim() || "T\xE9cnico en Recursos Humanos",
      instructorId: targetInstructorId,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    state.fichas.push(newFicha);
    const workspaceId = `ficha:${newFicha.id}`;
    state.workspaces[workspaceId] = createBlankPayrollWorkspace({
      companyName: `Ficha ${newFicha.code} \xB7 ${newFicha.name}`
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.put("/api/sena/fichas/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role === "ESTUDIANTE") {
      res.status(403).json({ error: "No autorizado." });
      return;
    }
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    const { id } = req.params;
    const idx = state.fichas.findIndex((f) => f.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Ficha no encontrada." });
      return;
    }
    if (ctx.role === "INSTRUCTOR" && state.fichas[idx].instructorId !== effectiveActorId) {
      res.status(403).json({
        error: "Acceso denegado: esta ficha pertenece a otro instructor."
      });
      return;
    }
    const patch = req.body;
    const nextInstructorId = ctx.role === "INSTRUCTOR" ? effectiveActorId : patch.instructorId ?? state.fichas[idx].instructorId;
    state.fichas[idx] = {
      ...state.fichas[idx],
      ...patch,
      id,
      instructorId: nextInstructorId
    };
    if (ctx.role === "ADMINISTRADOR" && patch.instructorId) {
      for (const st of state.students) {
        if (st.fichaId === id) st.instructorId = nextInstructorId;
      }
    }
    const ws = state.workspaces[`ficha:${id}`];
    if (ws) {
      ws.company.name = `Ficha ${state.fichas[idx].code} \xB7 ${state.fichas[idx].name}`;
    }
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req));
  });
  app.delete("/api/sena/fichas/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role === "ESTUDIANTE") {
      res.status(403).json({ error: "No autorizado." });
      return;
    }
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    const { id } = req.params;
    const ficha = state.fichas.find((f) => f.id === id);
    if (!ficha) {
      res.status(404).json({ error: "Ficha no encontrada." });
      return;
    }
    if (ctx.role === "INSTRUCTOR" && ficha.instructorId !== effectiveActorId) {
      res.status(403).json({
        error: "Acceso denegado: no puedes eliminar fichas de otros profesores."
      });
      return;
    }
    const removedStudentIds = state.students.filter((s) => s.fichaId === id).map((s) => s.id);
    state.fichas = state.fichas.filter((f) => f.id !== id);
    state.students = state.students.filter((s) => s.fichaId !== id);
    delete state.workspaces[`ficha:${id}`];
    for (const sId of removedStudentIds) {
      delete state.workspaces[`student:${sId}`];
    }
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req));
  });
  app.post("/api/sena/students", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role === "ESTUDIANTE") {
      res.status(403).json({
        error: "Los estudiantes no pueden crear otros estudiantes."
      });
      return;
    }
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    const payload = req.body;
    if (!payload.fullName?.trim() || !payload.fichaId) {
      res.status(400).json({ error: "Nombre y ficha asignada son obligatorios." });
      return;
    }
    const ficha = state.fichas.find((f) => f.id === payload.fichaId);
    if (!ficha) {
      res.status(404).json({ error: "Ficha no encontrada." });
      return;
    }
    if (ctx.role === "INSTRUCTOR" && ficha.instructorId !== effectiveActorId) {
      res.status(403).json({
        error: "Acceso denegado: no puedes agregar estudiantes a fichas de otros profesores."
      });
      return;
    }
    const nextNum = state.students.reduce((max, s) => {
      const n = Number(s.id.replace("EST-", ""));
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0) + 1;
    const newStudent = {
      id: `EST-${String(nextNum).padStart(3, "0")}`,
      fullName: payload.fullName.trim(),
      documentId: String(payload.documentId ?? "").trim() || "0000000000",
      email: payload.email?.trim() || `aprendiz.${nextNum}@soy.sena.edu.co`,
      fichaId: ficha.id,
      instructorId: ficha.instructorId,
      active: payload.active ?? true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    state.students.push(newStudent);
    state.workspaces[`student:${newStudent.id}`] = createBlankPayrollWorkspace({
      companyName: `Pr\xE1ctica SENA \xB7 ${newStudent.fullName}`
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req));
  });
  app.put("/api/sena/students/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role === "ESTUDIANTE") {
      res.status(403).json({
        error: "Los estudiantes no pueden editar registros de otros compa\xF1eros."
      });
      return;
    }
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    const { id } = req.params;
    const idx = state.students.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Estudiante no encontrado." });
      return;
    }
    const currentStudent = state.students[idx];
    const currentFicha = state.fichas.find((f) => f.id === currentStudent.fichaId);
    if (ctx.role === "INSTRUCTOR" && currentFicha?.instructorId !== effectiveActorId) {
      res.status(403).json({
        error: "Acceso denegado: este estudiante pertenece a otro instructor."
      });
      return;
    }
    const patch = req.body;
    const targetFichaId = patch.fichaId ?? currentStudent.fichaId;
    const targetFicha = state.fichas.find((f) => f.id === targetFichaId);
    if (!targetFicha) {
      res.status(404).json({ error: "Ficha de destino no encontrada." });
      return;
    }
    if (ctx.role === "INSTRUCTOR" && targetFicha.instructorId !== effectiveActorId) {
      res.status(403).json({
        error: "Acceso denegado: no puedes mover un estudiante a otro instructor."
      });
      return;
    }
    state.students[idx] = {
      ...currentStudent,
      ...patch,
      id,
      fichaId: targetFicha.id,
      instructorId: targetFicha.instructorId
    };
    const ws = state.workspaces[`student:${id}`];
    if (ws && patch.fullName) {
      ws.company.name = `Pr\xE1ctica SENA \xB7 ${state.students[idx].fullName}`;
    }
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req));
  });
  app.delete("/api/sena/students/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const ctx = parseActorContext(req);
    if (ctx.role === "ESTUDIANTE") {
      res.status(403).json({
        error: "Los estudiantes no pueden eliminar a sus compa\xF1eros."
      });
      return;
    }
    const effectiveActorId = resolveEffectiveActorId(state, ctx.role, ctx.actorId);
    const { id } = req.params;
    const student = state.students.find((s) => s.id === id);
    if (!student) {
      res.status(404).json({ error: "Estudiante no encontrado." });
      return;
    }
    const ficha = state.fichas.find((f) => f.id === student.fichaId);
    if (ctx.role === "INSTRUCTOR" && ficha?.instructorId !== effectiveActorId) {
      res.status(403).json({
        error: "Acceso denegado: este estudiante pertenece a otro profesor."
      });
      return;
    }
    state.students = state.students.filter((s) => s.id !== id);
    delete state.workspaces[`student:${id}`];
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req));
  });
  app.put("/api/company", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const prev = { ...db.company };
    const patch = req.body;
    db.company = { ...db.company, ...patch };
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: "Empresa:Configuracion",
      datosAnteriores: prev,
      datosNuevos: db.company
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.put("/api/legislation/:year", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const year = Number(req.params.year);
    const idx = db.legislation.findIndex((l) => l.year === year);
    const patch = req.body;
    if (idx === -1) {
      res.status(404).json({ error: "A\xF1o fiscal no encontrado" });
      return;
    }
    const prev = { ...db.legislation[idx] };
    db.legislation[idx] = { ...db.legislation[idx], ...patch, year };
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: `LegislacionAnual:${year}`,
      datosAnteriores: {
        smmlv: prev.smmlv,
        auxilio: prev.auxilioTransporte,
        uvt: prev.uvt
      },
      datosNuevos: {
        smmlv: db.legislation[idx].smmlv,
        auxilio: db.legislation[idx].auxilioTransporte,
        uvt: db.legislation[idx].uvt
      }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/employees", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const payload = req.body;
    const nextNum = db.employees.reduce((max, emp) => {
      const n = Number(emp.id.replace("EMP-", ""));
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0) + 1;
    const newEmployee = {
      ...payload,
      id: `EMP-${String(nextNum).padStart(3, "0")}`
    };
    db.employees.push(newEmployee);
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "CREATE",
      entidadAfectada: `Empleado:${newEmployee.id}`,
      datosAnteriores: null,
      datosNuevos: { nombre: newEmployee.fullName, cargo: newEmployee.role }
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.put("/api/employees/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { id } = req.params;
    const idx = db.employees.findIndex((e) => e.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Empleado no encontrado" });
      return;
    }
    const prev = { ...db.employees[idx] };
    const patch = req.body;
    db.employees[idx] = { ...db.employees[idx], ...patch, id };
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: `Empleado:${id}`,
      datosAnteriores: { salario: prev.baseSalary, estado: prev.status },
      datosNuevos: {
        salario: db.employees[idx].baseSalary,
        estado: db.employees[idx].status
      }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.delete("/api/employees/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { id } = req.params;
    const existing = db.employees.find((e) => e.id === id);
    db.employees = db.employees.filter((e) => e.id !== id);
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "DELETE",
      entidadAfectada: `Empleado:${id}`,
      datosAnteriores: existing ? { nombre: existing.fullName } : null,
      datosNuevos: null
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/benefits", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const payload = req.body;
    const nextNum = db.benefits.reduce((max, b) => {
      const n = Number(b.id.replace("BEN-", ""));
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0) + 1;
    const newBenefit = {
      ...payload,
      id: `BEN-${String(nextNum).padStart(2, "0")}`
    };
    db.benefits.push(newBenefit);
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "CREATE",
      entidadAfectada: `Beneficio:${newBenefit.id}`,
      datosAnteriores: null,
      datosNuevos: { nombre: newBenefit.name, monto: newBenefit.monthlyAmount }
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.put("/api/benefits/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { id } = req.params;
    const idx = db.benefits.findIndex((b) => b.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Beneficio no encontrado" });
      return;
    }
    const prev = { ...db.benefits[idx] };
    db.benefits[idx] = {
      ...db.benefits[idx],
      ...req.body,
      id
    };
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: `Beneficio:${id}`,
      datosAnteriores: { monto: prev.monthlyAmount, activo: prev.active },
      datosNuevos: {
        monto: db.benefits[idx].monthlyAmount,
        activo: db.benefits[idx].active
      }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/vacations", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const payload = req.body;
    const emp = db.employees.find((e) => e.id === payload.employeeId);
    if (!emp) {
      res.status(404).json({ error: "Trabajador no encontrado" });
      return;
    }
    const isComp = payload.type === "Compensaci\xF3n en Dinero";
    const days = isComp ? Math.max(1, Number(payload.compensatedDays) || 1) : calculateBusinessDays(payload.startDate, payload.endDate);
    if (days <= 0) {
      res.status(400).json({ error: "Debe incluir al menos 1 d\xEDa h\xE1bil" });
      return;
    }
    const compensatedAmount = isComp ? Math.round(emp.baseSalary / 30 * days) : 0;
    const newReq = {
      id: `VAC-2026-${String(db.vacations.length + 1).padStart(2, "0")}`,
      employeeId: payload.employeeId,
      startDate: payload.startDate,
      endDate: payload.endDate,
      businessDays: days,
      type: payload.type,
      status: payload.status,
      compensatedAmount,
      notes: payload.notes,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.vacations.unshift(newReq);
    if (newReq.status === "Aprobada") {
      if (isComp) {
        emp.compensatedVacationDays += days;
      } else if (newReq.type === "Vacaciones Anuales") {
        emp.usedVacationDays += days;
      }
    }
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "CREATE",
      entidadAfectada: `Vacacion:${newReq.id}`,
      datosAnteriores: null,
      datosNuevos: {
        empleado: emp.fullName,
        tipo: newReq.type,
        dias: days,
        estado: newReq.status
      }
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.patch("/api/vacations/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { id } = req.params;
    const { status } = req.body;
    const vac = db.vacations.find((v) => v.id === id);
    if (!vac) {
      res.status(404).json({ error: "Solicitud no encontrada" });
      return;
    }
    const prevStatus = vac.status;
    vac.status = status;
    const emp = db.employees.find((e) => e.id === vac.employeeId);
    if (emp) {
      if (vac.type === "Vacaciones Anuales") {
        if (prevStatus !== "Aprobada" && status === "Aprobada") {
          emp.usedVacationDays += vac.businessDays;
        } else if (prevStatus === "Aprobada" && status !== "Aprobada") {
          emp.usedVacationDays = Math.max(0, emp.usedVacationDays - vac.businessDays);
        }
      } else if (vac.type === "Compensaci\xF3n en Dinero") {
        if (prevStatus !== "Aprobada" && status === "Aprobada") {
          emp.compensatedVacationDays += vac.businessDays;
        } else if (prevStatus === "Aprobada" && status !== "Aprobada") {
          emp.compensatedVacationDays = Math.max(
            0,
            emp.compensatedVacationDays - vac.businessDays
          );
        }
      }
    }
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: `Vacacion:${id}`,
      datosAnteriores: { estado: prevStatus },
      datosNuevos: { estado: status }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/eventualities", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const payload = req.body;
    const emp = db.employees.find((e) => e.id === payload.employeeId);
    if (!emp) {
      res.status(404).json({ error: "Trabajador no encontrado" });
      return;
    }
    const days = Math.max(
      1,
      calculateCalendarDaysInclusive(payload.startDate, payload.endDate)
    );
    const nextNum = db.eventualities.reduce((max, ev) => {
      const n = Number(ev.id.split("-")[2]);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0) + 1;
    const newEv = {
      id: `EVE-2026-${String(nextNum).padStart(2, "0")}`,
      employeeId: payload.employeeId,
      type: payload.type,
      startDate: payload.startDate,
      endDate: payload.endDate,
      days,
      payrollImpact: payload.payrollImpact,
      amount: Math.max(0, Number(payload.amount) || 0),
      status: payload.status,
      description: payload.description,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.eventualities.unshift(newEv);
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "CREATE",
      entidadAfectada: `Eventualidad:${newEv.id}`,
      datosAnteriores: null,
      datosNuevos: {
        empleado: emp.fullName,
        tipo: newEv.type,
        impacto: newEv.payrollImpact,
        monto: newEv.amount
      }
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.patch("/api/eventualities/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { id } = req.params;
    const ev = db.eventualities.find((e) => e.id === id);
    if (!ev) {
      res.status(404).json({ error: "Eventualidad no encontrada" });
      return;
    }
    const prev = { status: ev.status };
    const patch = req.body;
    Object.assign(ev, patch, { id });
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: `Eventualidad:${id}`,
      datosAnteriores: prev,
      datosNuevos: { status: ev.status }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.delete("/api/eventualities/:id", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { id } = req.params;
    const existing = db.eventualities.find((e) => e.id === id);
    db.eventualities = db.eventualities.filter((e) => e.id !== id);
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "DELETE",
      entidadAfectada: `Eventualidad:${id}`,
      datosAnteriores: existing ? { tipo: existing.type } : null,
      datosNuevos: null
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/payroll/periods", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { periodKey, frequency } = req.body;
    if (!/^\d{4}-\d{2}$/.test(periodKey)) {
      res.status(400).json({ error: "Formato inv\xE1lido (YYYY-MM)" });
      return;
    }
    if (db.periods.some((p) => p.periodKey === periodKey)) {
      res.status(409).json({ error: "El per\xEDodo ya existe" });
      return;
    }
    const year = Number(periodKey.split("-")[0]) || db.company.activeYear;
    const leg = db.legislation.find((l) => l.year === year) ?? db.legislation[0];
    const freq = frequency ?? db.company.defaultFrequency;
    const label = getPeriodLabel(periodKey);
    const eligible = db.employees.filter((e) => e.status !== "Retirado");
    const payslips = eligible.map(
      (emp, idx) => buildPayslipForEmployee({
        employee: emp,
        index: idx,
        periodKey,
        periodLabel: label,
        frequency: freq,
        legislation: leg,
        benefits: db.benefits,
        vacations: db.vacations,
        eventualities: db.eventualities
      })
    );
    const newPeriod = {
      periodKey,
      label,
      year,
      frequency: freq,
      status: "Borrador",
      processedAt: null,
      paidAt: null,
      adjustments: {},
      payslips
    };
    db.periods.unshift(newPeriod);
    db.periods.sort((a, b) => b.periodKey.localeCompare(a.periodKey));
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "CREATE",
      entidadAfectada: `NominaPeriodo:${periodKey}`,
      datosAnteriores: null,
      datosNuevos: { label, periodicidad: freq }
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.patch("/api/payroll/:periodKey/frequency", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { periodKey } = req.params;
    const { frequency } = req.body;
    const idx = db.periods.findIndex((p) => p.periodKey === periodKey);
    if (idx === -1) {
      res.status(404).json({ error: "Per\xEDodo no encontrado" });
      return;
    }
    if (db.periods[idx].status === "Pagada") {
      res.status(400).json({ error: "Un per\xEDodo pagado no puede cambiarse" });
      return;
    }
    const prevFreq = db.periods[idx].frequency;
    db.periods[idx].frequency = frequency;
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: `NominaPeriodo:${periodKey}`,
      datosAnteriores: { periodicidad: prevFreq },
      datosNuevos: { periodicidad: frequency }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.patch("/api/payroll/:periodKey/adjustment", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { periodKey } = req.params;
    const { employeeId, adjustment } = req.body;
    const idx = db.periods.findIndex((p) => p.periodKey === periodKey);
    if (idx === -1) {
      res.status(404).json({ error: "Per\xEDodo no encontrado" });
      return;
    }
    if (db.periods[idx].status === "Pagada") {
      res.status(400).json({ error: "Un per\xEDodo pagado no puede modificarse" });
      return;
    }
    db.periods[idx].adjustments[employeeId] = adjustment;
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "UPDATE",
      entidadAfectada: `NovedadNomina:${periodKey}:${employeeId}`,
      datosAnteriores: null,
      datosNuevos: adjustment
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/payroll/:periodKey/process", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { periodKey } = req.params;
    const { markPaid } = req.body;
    const periodIdx = db.periods.findIndex((p) => p.periodKey === periodKey);
    if (periodIdx === -1) {
      res.status(404).json({ error: "Per\xEDodo no encontrado" });
      return;
    }
    const prevStatus = db.periods[periodIdx].status;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const recalculated = recalculateDraftPeriod(
      db.periods[periodIdx],
      db.employees,
      db.benefits,
      db.vacations,
      db.legislation,
      db.eventualities
    );
    const finalPaid = Boolean(markPaid);
    recalculated.status = finalPaid ? "Pagada" : "Procesada";
    recalculated.processedAt = recalculated.processedAt ?? now;
    recalculated.paidAt = finalPaid ? now : null;
    recalculated.payslips = recalculated.payslips.map((p) => ({
      ...p,
      generatedAt: now,
      paymentStatus: finalPaid ? "Pagado" : p.paymentStatus,
      paidAt: finalPaid ? now : p.paidAt
    }));
    db.periods[periodIdx] = recalculated;
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "LIQUIDATE",
      entidadAfectada: `NominaPeriodo:${periodKey}`,
      datosAnteriores: { estado: prevStatus },
      datosNuevos: {
        estado: recalculated.status,
        recibos: recalculated.payslips.length
      }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.patch("/api/payroll/:periodKey/payslips/:payslipId/pay", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { periodKey, payslipId } = req.params;
    const period = db.periods.find((p) => p.periodKey === periodKey);
    const slip = period?.payslips.find((s) => s.id === payslipId);
    if (!period || !slip) {
      res.status(404).json({ error: "Recibo no encontrado" });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    slip.paymentStatus = "Pagado";
    slip.paidAt = now;
    if (period.payslips.every((p) => p.paymentStatus === "Pagado")) {
      period.status = "Pagada";
      period.paidAt = now;
      period.processedAt = period.processedAt ?? now;
    }
    appendAudit(db, req, role, actorLabel, {
      accion: "LIQUIDATE",
      entidadAfectada: `Desprendible:${slip.receiptNumber}`,
      datosAnteriores: { estado: "Pendiente" },
      datosNuevos: { estado: "Pagado", neto: slip.netPay }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/severances", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { employeeId, terminationDate, cause, pendingSalaryDays, markRetired } = req.body;
    const emp = db.employees.find((e) => e.id === employeeId);
    if (!emp) {
      res.status(404).json({ error: "Trabajador no encontrado" });
      return;
    }
    const year = Number(terminationDate.split("-")[0]) || db.company.activeYear;
    const leg = db.legislation.find((l) => l.year === year) ?? db.legislation[0];
    const record = calculateSeveranceLiquidation({
      id: `LIQ-2026-${String(db.severances.length + 1).padStart(2, "0")}`,
      employee: emp,
      terminationDate,
      cause,
      pendingSalaryDays: Number(pendingSalaryDays) || 0,
      legislation: leg
    });
    db.severances.unshift(record);
    if (markRetired) {
      emp.status = "Retirado";
    }
    syncDraftPeriodsAndDocs(db);
    appendAudit(db, req, role, actorLabel, {
      accion: "LIQUIDATE",
      entidadAfectada: `LiquidacionDefinitiva:${record.id}`,
      datosAnteriores: { empleado: emp.fullName },
      datosNuevos: {
        causal: cause,
        totalLiquidacion: record.totalLiquidation
      }
    });
    savePlatformDatabase(state);
    res.status(201).json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/electronic-payroll/:docId/emit", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { docId } = req.params;
    const { simulateReject } = req.body;
    const doc = db.electronicDocs.find((d) => d.id === docId);
    if (!doc) {
      res.status(404).json({ error: "Documento electr\xF3nico no encontrado" });
      return;
    }
    const prevStatus = doc.status;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (simulateReject) {
      doc.status = "RECHAZADO";
      doc.retryCount += 1;
      doc.dianMessage = "Regla DIAN NIE088 (Simulaci\xF3n): Tiempo de espera del proveedor tecnol\xF3gico o validaci\xF3n XML pendiente de reintento.";
    } else {
      doc.status = "APROBADO";
      doc.retryCount += prevStatus === "RECHAZADO" ? 1 : 0;
      doc.dianMessage = "Validado exitosamente por DIAN \xB7 Documento Soporte de N\xF3mina Electr\xF3nica aceptado con CUNE verificado.";
    }
    doc.updatedAt = now;
    appendAudit(db, req, role, actorLabel, {
      accion: "EMIT",
      entidadAfectada: `NominaElectronica:${doc.receiptNumber}`,
      datosAnteriores: { estado: prevStatus },
      datosNuevos: { estado: doc.status, cune: doc.cune }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  app.post("/api/electronic-payroll/period/:periodKey/emit-all", (req, res) => {
    const state = ensurePlatformDatabase();
    const resolved = resolveWorkspaceOrFail(req, res, state, "write");
    if (!resolved) return;
    const { db, role, actorLabel, workspaceId } = resolved;
    const { periodKey } = req.params;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    let count = 0;
    for (const doc of db.electronicDocs) {
      if (doc.periodKey === periodKey && doc.status !== "APROBADO") {
        if (doc.status === "RECHAZADO") doc.retryCount += 1;
        doc.status = "APROBADO";
        doc.dianMessage = "Validado exitosamente por DIAN \xB7 Lote de N\xF3mina Electr\xF3nica transmitido.";
        doc.updatedAt = now;
        count += 1;
      }
    }
    appendAudit(db, req, role, actorLabel, {
      accion: "EMIT",
      entidadAfectada: `NominaElectronicaLote:${periodKey}`,
      datosAnteriores: { pendientesORechazados: count },
      datosNuevos: { aprobadosEnLote: count }
    });
    savePlatformDatabase(state);
    res.json(buildScopedPlatformResponse(state, req, workspaceId));
  });
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    app.use((req, res, next) => {
      if (req.originalUrl.startsWith("/api")) return next();
      if (req.originalUrl.includes(".")) return next();
      res.status(200).sendFile(path.join(__dirname, "index.html"));
    });
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  const port = Number(process.env.PORT ?? 3e3);
  app.listen(port, "0.0.0.0", () => {
    console.log(`SENA Formaci\xF3n N\xF3mina server listening on port ${port}`);
  });
}
startServer();
