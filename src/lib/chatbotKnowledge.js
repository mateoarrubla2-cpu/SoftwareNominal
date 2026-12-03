/**
 * Chatbot Knowledge Base for SENA Nómina App
 * JavaScript version - Expanded version with comprehensive coverage
 * Contains structured information about all application features,
 * operations, Colombian payroll legal concepts, and troubleshooting
 * so the chatbot can answer almost any user question.
 */

/** ================================================================
 *  DASHBOARD - Panel de Control Principal
 *  ================================================================ */
export const DASHBOARD_INFO = {
  title: 'Panel de Control (Dashboard)',
  description: 'Vista principal que muestra el estado general de la nómina SENA',
  sections: [
    {
      id: 'stats',
      title: 'Estadísticas Principales',
      items: [
        { label: 'Empleados Activos', description: 'Total de trabajadores activos en el período actual' },
        { label: 'Pago Neto Total', description: 'Suma total de pagos netos realizados' },
        { label: 'Períodos Abiertos', description: 'Períodos de nómina aún en proceso o pendientes de pago' },
        { label: 'Recibos Pendientes', description: 'Recibos generados pero aún no procesados' }
      ]
    },
    {
      id: 'quick-actions',
      title: 'Acciones Rápidas',
      items: [
        { label: 'Empresas', description: 'Gestión de empresas o centros de formación SENA' },
        { label: 'Instructores', description: 'Registro y gestión de instructores docentes' },
        { label: 'Fichas', description: 'Administración de grupos o fichas de estudiantes' },
        { label: 'Empleados', description: 'Catálogo completo de trabajadores' },
        { label: 'Períodos', description: 'Creación y gestión de períodos de nómina' },
        { label: 'Recibos', description: 'Visión general y generación de recibos de nómina' }
      ]
    },
    {
      id: 'recent-activity',
      title: 'Actividad Reciente',
      description: 'Operaciones recientes realizadas en el sistema',
      example: 'Nuevo empleado registrado, Período procesado, Solicitud de vacaciones, Liquidación generada'
    }
  ]
};

/** ================================================================
 *  EXCEL IMPORT / EXPORT
 *  ================================================================ */
export const EXCEL_IMPORT_INFO = {
  title: 'Importación y Exportación de Excel',
  description: 'Manejo de archivos Excel para datos de nómina SENA',
  capabilities: [
    {
      name: 'Exportar Libro Integral',
      description: 'Exporta todos los datos de nómina a un archivo Excel .xlsx con múltiples hojas: nómina, prestaciones sociales y vacaciones.',
      useCase: 'Generación de reportes completos para auditoría o administración',
      format: 'xlsx'
    },
    {
      name: 'Exportar Vacaciones',
      description: 'Exporta exclusivamente las solicitudes y cálculos de vacaciones al formato Excel.',
      useCase: 'Reporte de permisos y tiempo libre de los empleados',
      format: 'xlsx'
    },
    {
      name: 'Exportar Beneficios',
      description: 'Exporta el plan de beneficios y prestaciones sociales de los empleados.',
      useCase: 'Contabilidad y gestión de prestaciones obligatorias',
      format: 'xlsx'
    },
    {
      name: 'Importar Empleados',
      description: 'Permite cargar datos de empleados desde un archivo Excel con columnas: nombre, documento, cargo, salario, ficha asignada, estado.',
      useCase: 'Carga masiva de nuevos trabajadores al sistema',
      format: 'xlsx',
      requiresMapping: true,
      columns: [
        'nombre (obligatorio)',
        'documento (obligatorio)',
        'cargo',
        'salario_base',
        'ficha_id',
        'status (activo/inactivo)'
      ]
    }
  ],
  importProcess: [
    '1. Preparar archivo Excel con las columnas requeridas',
    '2. Seleccionar "Importar Empleados" en el módulo correspondiente',
    '3. Mapear las columnas del archivo con los campos del sistema',
    '4. Revisar y validar los datos preview antes de confirmar',
    '5. Confirmar la importación masiva',
    '6. Verificar que los empleados aparezcan en el catálogo'
  ]
};

/** ================================================================
 *  SEGMENTACIÓN ADMINISTRATIVO vs OPERATIVO
 *  ================================================================ */
export const SEGMENTATION_INFO = {
  title: 'Segmentación: Administrativo vs Operativo',
  description: 'Distinción entre los roles y módulos administrativos y operativos en la nómina SENA',
  segments: [
    {
      name: 'Administrativo',
      color: 'emerald',
      description: 'Gestión centralizada, configuración y catálogos',
      features: [
        'Gestión de empresas y centros SENA',
        'Registro de instructores y personal docente',
        'Configuración de fichas y programas académicos',
        'Catálogo de empleados y trabajadores',
        'Configuración de parámetros legales (SMMLV, UVT, Auxilio Transporte)',
        'Gestión de beneficios y prestaciones sociales',
        'Configuración de legislación fiscal por año',
        'Reportes y exportaciones administrativas'
      ],
      typicalUser: 'Administrador SENA, personal de gestión humana',
      accessLevel: 'Todas las workspaces y módulos'
    },
    {
      name: 'Operativo',
      color: 'teal',
      description: 'Procesamiento diario, liquidaciones y operaciones de nómina',
      features: [
        'Creación y procesamiento de períodos de nómina',
        'Generación de desprendibles y recibos',
        'Liquidación de eventualidades (incapacidades, licencias, bonos)',
        'Cálculo de vacaciones y compensaciones',
        'Liquidaciones por despido o terminación',
        'Procesamiento de novedades y horas extras',
        'Exportación electrónica a DIAN',
        'Control de pagos y estados de recibos'
      ],
      typicalUser: 'Instructores, coordinadores de ficha, personal de nómina',
      accessLevel: 'Workspaces propias (fichas o estudiantes)'
    }
  ],
  differentiation: {
    administrative: 'Enfoque en configuración, catálogos y compliance',
    operational: 'Enfoque en procesamiento, cálculo y pagos reales',
    interaction: 'Administrativo configura, Operativo ejecuta y liquida'
  }
};

/** ================================================================
 *  EMPLEADOS - Registro, edición y gestión de trabajadores
 *  ================================================================ */
export const EMPLOYEE_INFO = {
  title: 'Gestión de Empleados / Trabajadores',
  description: 'Catálogo completo de trabajadores de la nómina SENA',
  howToRegister: [
    '1. Entrar al módulo "Empleados" desde el dashboard o menú lateral',
    '2. Hacer clic en "Nuevo Empleado" o "Crear Trabajador"',
    '3. Completar los campos: nombres, apellidos, tipo y número de documento',
    '4. Asignar correo electrónico y teléfono de contacto',
    '5. Seleccionar el cargo o puesto ocupacional',
    '6. Elegir el tipo de contrato (término fijo, indefinido, aprendizaje, prestación de servicios)',
    '7. Indicar la fecha de ingreso y el salario base mensual',
    '8. Asignar la EPS, ARL, caja de compensación y fondo de pensiones',
    '9. Asociar a una ficha o programa de formación (si aplica)',
    '10. Guardar y activar el empleado para que aparezca en nómina'
  ],
  requiredFields: [
    'Nombres y apellidos completos',
    'Tipo y número de documento de identidad',
    'Fecha de nacimiento',
    'Correo electrónico',
    'Teléfono',
    'Cargo',
    'Tipo de contrato',
    'Salario base',
    'Fecha de ingreso'
  ],
  editableFields: [
    'Información de contacto (teléfono, correo, dirección)',
    'Cargo y salario',
    'Tipo de contrato y fechas',
    'Estado laboral (activo, inactivo, suspendido, pensionado)',
    'Asignación de fichas y programas',
    'Datos de seguridad social (EPS, ARL, pensión, caja)'
  ],
  searchOptions: [
    'Búsqueda por nombre o apellido',
    'Búsqueda por número de documento',
    'Filtro por estado laboral',
    'Filtro por cargo o área',
    'Filtro por ficha o programa de formación'
  ]
};

/** ================================================================
 *  PERÍODOS DE NÓMINA - Creación, procesamiento y estados
 *  ================================================================ */
export const PAYROLL_PERIOD_INFO = {
  title: 'Períodos de Nómina',
  description: 'Creación, procesamiento y gestión de períodos de pago',
  howToCreate: [
    '1. Entrar al módulo "Períodos" o "Pagas y Nómina"',
    '2. Hacer clic en "Nuevo Período" o "Crear Período de Nómina"',
    '3. Seleccionar el mes y año del período',
    '4. Elegir la frecuencia de pago (mensual, quincenal, semanal)',
    '5. Definir las fechas de corte y pago',
    '6. Seleccionar los empleados que participarán en el período',
    '7. Guardar el período como borrador'
  ],
  states: [
    { state: 'Borrador', description: 'El período está en configuración, se pueden agregar o quitar empleados y modificar datos' },
    { state: 'En Proceso', description: 'Se están calculando los valores de nómina, no se pueden modificar datos maestros' },
    { state: 'Calculado', description: 'Los valores de nómina se calcularon, se pueden revisar antes de pagar' },
    { state: 'Pagada', description: 'Los recibos ya se pagaron, el período está cerrado y no debe modificarse' },
    { state: 'Anulada', description: 'El período se canceló por error o duplicación' }
  ],
  actionsByState: {
    Borrador: ['Agregar empleados', 'Modificar salarios', 'Eliminar el período'],
    Calculado: ['Revisar recibos', 'Generar PDF', 'Exportar a Excel', 'Marcar como Pagada'],
    Pagada: ['Ver historial', 'Descargar recibos', 'Exportar reporte']
  }
};

/** ================================================================
 *  CÁLCULOS LEGALES COLOMBIANOS DE NÓMINA
 *  ================================================================ */
export const LEGAL_CALCULATIONS_INFO = {
  title: 'Cálculos Legales de Nómina (Colombia)',
  description: 'Conceptos legales y fórmulas usadas en la nómina SENA',
  parameters: [
    {
      name: 'SMMLV',
      fullName: 'Salario Mínimo Mensual Legal Vigente',
      description: 'Valor base para calcular muchos aportes y prestaciones. Se actualiza cada año por decreto del gobierno.'
    },
    {
      name: 'Auxilio de Transporte',
      description: 'Subsidio para empleados que ganan hasta 2 SMMLV y no cuentan con transporte proporcionado por el empleador.'
    },
    {
      name: 'UVT',
      fullName: 'Unidad de Valor Tributario',
      description: 'Valor usado para calcular retenciones en la fuente y otros tributos. Se actualiza anualmente por la DIAN.'
    },
    {
      name: 'Prima de Servicios',
      description: '30 días de salario por año trabajado, pagada en dos cuotas (junio y diciembre). Fórmula: salario × días trabajados / 360.'
    },
    {
      name: 'Cesantías',
      description: 'Prestación social equivalente a un mes de salario por cada año trabajado. Se deposita en un fondo de cesantías.'
    },
    {
      name: 'Intereses sobre Cesantías',
      description: '12% anual sobre el saldo de cesantías, pagado directamente al empleado en enero de cada año.'
    },
    {
      name: 'Vacaciones',
      description: '15 días hábiles de descanso remunerado por cada año trabajado. Se pagan al tomarlas o se liquidan al finalizar el contrato.'
    },
    {
      name: 'Indemnización por Despido',
      description: 'Varía según el tipo de contrato, tiempo trabajado y causa del despido. Incluye cesantías, intereses, primas y vacaciones proporcionales.'
    }
  ],
  contributions: {
    health: 'EPS: 12.5% sobre el salario base (8.5% empleador, 4% empleado)',
    pension: 'Pensión: 16% sobre el salario base (12% empleador, 4% empleado)',
    arl: 'ARL: Varía según el nivel de riesgo (0.522% a 6.960%)',
    cajaCompensacion: 'Caja de Compensación: 4% sobre el salario base (empleador)',
    icbf: 'ICBF: 3% sobre el salario base (empleador)',
    sena: 'SENA: 2% sobre el salario base (empleador)'
  }
};

/** ================================================================
 *  RECIBOS Y DESPREADIBLES PDF
 *  ================================================================ */
export const PAYSLIP_INFO = {
  title: 'Recibos y Desprendibles de Pago',
  description: 'Generación, visualización y descarga de recibos de nómina',
  howToGenerate: [
    '1. Entrar al módulo "Recibos" o "Desprendibles PDF"',
    '2. Seleccionar el período de nómina ya procesado',
    '3. Buscar al empleado por nombre, documento o cargo',
    '4. Hacer clic en "Vista previa" para revisar el documento',
    '5. Hacer clic en "Descargar PDF" para guardar el desprendible',
    '6. El PDF muestra: devengados, deducciones, aportes, neto a pagar'
  ],
  payslipSections: [
    'Información del empleado (nombre, documento, cargo, fecha de ingreso)',
    'Información del período (mes, año, días trabajados)',
    'Devengados (salario base, horas extras, bonos, subsidios)',
    'Deducciones (ausencias, adelantos, préstamos)',
    'Aportes (salud, pensión, ARL, caja de compensación)',
    'Neto a pagar (resultado final)',
    'Firma y sello digital'
  ],
  formats: ['PDF descargable', 'Vista previa en pantalla', 'Envío por correo electrónico (opcional)']
};

/** ================================================================
 *  EVENTUALIDADES - Incapacidades, licencias, bonos
 *  ================================================================ */
export const EVENTUALITY_INFO = {
  title: 'Eventualidades y Novedades de Nómina',
  description: 'Gestión de incapacidades, licencias, bonos y otros ajustes',
  types: [
    { type: 'Incapacidad por enfermedad general', description: 'Pagada por EPS a partir del día 3, los primeros 2 días los paga el empleador' },
    { type: 'Incapacidad por accidente de trabajo', description: 'Pagada por la ARL desde el primer día' },
    { type: 'Licencia de maternidad', description: '14 semanas de descanso remunerado' },
    { type: 'Licencia de paternidad', description: '8 días hábiles de descanso remunerado' },
    { type: 'Bono o prima extraordinaria', description: 'Pago adicional voluntario o por desempeño' },
    { type: 'Horas extras', description: 'Horas trabajadas além de la jornada ordinaria con recargo' },
    { type: 'Descuento por ausencia', description: 'Descuento proporcional por días no trabajados sin justificación' }
  ],
  howToCreate: [
    '1. Entrar al módulo "Eventualidades" o "Novedades"',
    '2. Hacer clic en "Nueva Eventualidad" o "Agregar Novedad"',
    '3. Seleccionar el tipo de eventualidad',
    '4. Asignar al empleado afectado',
    '5. Seleccionar el período de nómina correspondiente',
    '6. Definir fechas de inicio y fin (para incapacidades o licencias)',
    '7. Indicar el monto o la duración',
    '8. Revisar el impacto en el cálculo de nómina',
    '9. Guardar y aplicar al período'
  ]
};

/** ================================================================
 *  LIQUIDACIONES Y DESPIDOS
 *  ================================================================ */
export const LIQUIDATION_INFO = {
  title: 'Liquidaciones y Despidos',
  description: 'Cálculo de liquidaciones por terminación de contrato',
  howToProcess: [
    '1. Entrar al módulo "Liquidaciones" o "Despidos y Liquidación"',
    '2. Hacer clic en "Nueva Liquidación"',
    '3. Seleccionar al empleado',
    '4. Indicar la fecha de terminación del contrato',
    '5. Seleccionar la causa del despido (indefinido, término fijo, aprendizaje, etc.)',
    '6. El sistema calculará automáticamente:',
    '   - Cesantías proporcionales',
    '   - Intereses sobre cesantías',
    '   - Prima de servicios proporcional',
    '   - Vacaciones pendientes',
    '   - Indemnización (si aplica)',
    '7. Revisar el desglose completo',
    '8. Generar el documento de liquidación',
    '9. Exportar o descargar el PDF'
  ],
  components: [
    'Salario pendiente por días trabajados en el mes',
    'Cesantías (1 mes de salario por año)',
    'Intereses sobre cesantías (12% anual)',
    'Prima de servicios (15 días de salario por semestre)',
    'Vacaciones no tomadas (15 días hábiles por año)',
    'Indemnización por despido (variable según causa y tiempo)'
  ]
};

/** ================================================================
 *  VACACIONES
 *  ================================================================ */
export const VACATION_INFO = {
  title: 'Gestión de Vacaciones',
  description: 'Solicitud, aprobación y liquidación de vacaciones',
  howToRequest: [
    '1. Entrar al módulo "Vacaciones"',
    '2. Hacer clic en "Solicitar Vacaciones"',
    '3. Seleccionar al empleado',
    '4. Indicar la fecha de inicio y fin de las vacaciones',
    '5. El sistema calculará los días hábiles automáticamente',
    '6. Enviar para aprobación del administrador o instructor',
    '7. Una vez aprobada, se puede pagar o liquidar'
  ],
  rules: [
    '15 días hábiles de vacaciones por cada año trabajado',
    'Las vacaciones deben tomarse dentro del año siguiente al ganado',
    'Se pueden acumular hasta 2 años si el empleado no las toma',
    'Al finalizar el contrato, las vacaciones pendientes se liquidan en dinero'
  ]
};

/** ================================================================
 *  ROLES Y PERMISOS
 *  ================================================================ */
export const ROLE_INFO = {
  title: 'Roles y Permisos de Usuario',
  description: 'Diferentes niveles de acceso en la nómina SENA',
  roles: [
    {
      role: 'ADMINISTRADOR',
      description: 'Acceso completo a todos los módulos y funciones del sistema',
      can: [
        'Gestionar empresas, instructores, fichas y estudiantes',
        'Configurar parámetros legales y legislación',
        'Ver y procesar todas las nóminas de todas las workspaces',
        'Gestionar empleados, beneficios y liquidaciones',
        'Exportar reportes y auditoría completa'
      ]
    },
    {
      role: 'INSTRUCTOR',
      description: 'Gestiona sus propias fichas y supervisa a sus estudiantes',
      can: [
        'Administrar las fichas asignadas',
        'Procesar nómina de sus estudiantes',
        'Gestionar eventualidades de sus aprendices',
        'Ver reportes de sus propias workspaces'
      ]
    },
    {
      role: 'ESTUDIANTE',
      description: 'Acceso a su propio espacio de trabajo y nómina personal',
      can: [
        'Ver su propia información de nómina',
        'Descargar sus recibos y desprendibles',
        'Ver sus vacaciones y eventualidades'
      ]
    },
    {
      role: 'PERSONA_NATURAL',
      description: 'Usuario independiente con su propio espacio de nómina',
      can: [
        'Gestionar su propia nómina como trabajador independiente',
        'Crear y procesar sus propios períodos',
        'Gestionar sus empleados si tiene personal a cargo'
      ]
    }
  ]
};

/** ================================================================
 *  CIIU Y LEGISLACIÓN
 *  ================================================================ */
export const CIIU_INFO = {
  title: 'Código CIIU y Legislación',
  description: 'Clasificación de actividades económicas y parámetros legales',
  whatIsCIIU: 'El CIIU (Código Internacional Industrial Uniforme) clasifica las actividades económicas de las empresas. En SENA Nómina se usa para categorizar el giro de cada centro de formación.',
  howToAssign: [
    '1. Entrar al módulo "CIIU" o "Legislación"',
    '2. Buscar el código por palabra clave o número',
    '3. Asignar el código a la empresa o centro de formación',
    '4. Guardar la configuración'
  ],
  legalParameters: [
    'SMMLV (Salario Mínimo)',
    'Auxilio de Transporte',
    'UVT (Unidad de Valor Tributario)',
    'Porcentajes de aportes a salud y pensión',
    'Tarifas de ARL por nivel de riesgo',
    'Porcentaje de caja de compensación, ICBF y SENA'
  ],
  howToUpdate: [
    '1. Entrar a "Legislación Actual"',
    '2. Seleccionar el año fiscal',
    '3. Modificar los valores de los parámetros legales',
    '4. Guardar los cambios',
    '5. Los nuevos valores aplicarán a los próximos períodos de nómina'
  ]
};

/** ================================================================
 *  EMPRESA Y CONFIGURACIÓN
 *  ================================================================ */
export const COMPANY_INFO = {
  title: 'Gestión de Empresa y Configuración',
  description: 'Configuración de empresas, centros SENA y espacios de trabajo',
  howToConfigure: [
    '1. Entrar al módulo "Empresa" o "Configuración"',
    '2. Ingresar el nombre de la empresa o centro de formación',
    '3. Asignar el código CIIU correspondiente',
    '4. Configurar los datos de contacto y dirección',
    '5. Definir la frecuencia de pago por defecto',
    '6. Configurar los parámetros legales aplicables',
    '7. Guardar la configuración'
  ],
  workspaceTypes: [
    'Espacio Administrativo: para gestión central de la empresa',
    'Espacio por Ficha: para grupos de estudiantes SENA',
    'Espacio por Estudiante: para seguimiento individual'
  ]
};

/** ================================================================
 *  REPORTES Y ESTADÍSTICAS
 *  ================================================================ */
export const REPORT_INFO = {
  title: 'Reportes y Estadísticas',
  description: 'Generación de reportes de nómina y análisis de datos',
  availableReports: [
    'Reporte de nómina por período',
    'Reporte de empleados por cargo o área',
    'Reporte de recibos y pagos',
    'Reporte de vacaciones y ausencias',
    'Reporte de eventualidades y novedades',
    'Reporte de liquidaciones y despidos',
    'Reporte de prestaciones sociales',
    'Reporte de exportación a DIAN'
  ],
  exportFormats: ['PDF', 'Excel (.xlsx)', 'CSV'],
  howToGenerate: [
    '1. Entrar al módulo "Reportes" o "Estadísticas"',
    '2. Seleccionar el tipo de reporte',
    '3. Definir el rango de fechas o período',
    '4. Aplicar filtros (empleado, cargo, estado, etc.)',
    '5. Generar el reporte en pantalla',
    '6. Descargar en el formato deseado (PDF o Excel)'
  ]
};

/** ================================================================
 *  PROBLEMAS COMUNES Y SOLUCIÓN
 *  ================================================================ */
export const TROUBLESHOOTING_INFO = {
  title: 'Problemas Comunes y Soluciones',
  description: 'Guía rápida para resolver errores frecuentes',
  issues: [
    {
      problem: 'No puedo iniciar sesión con Google',
      solution: 'Verifica que tengas permisos de pop-ups habilitados en el navegador. Si usas localhost, asegúrate de que el dominio esté autorizado en Firebase Console.'
    },
    {
      problem: 'El empleado no aparece en la nómina',
      solution: 'Verifica que el empleado esté activo, tenga un contrato vigente y esté incluido en el período de nómina correspondiente.'
    },
    {
      problem: 'El cálculo de vacaciones no es correcto',
      solution: 'Revisa que la fecha de ingreso esté correcta y que no haya vacaciones previas no liquidadas que afecten el cálculo.'
    },
    {
      problem: 'No puedo exportar a Excel',
      solution: 'Verifica que tengas los datos guardados primero. Intenta con un navegador diferente o permite las descargas automáticas en tu navegador.'
    },
    {
      problem: 'El recibo PDF no se descarga',
      solution: 'Revisa que el bloqueador de pop-ups del navegador no esté impidiendo la descarga. Prueba con otra pestaña o navegador.'
    },
    {
      problem: 'No veo todos los empleados en la lista',
      solution: 'Aplica filtros o limpia los filtros activos. Verifica que no haya un filtro de estado que oculte empleados inactivos.'
    },
    {
      problem: 'Error al importar Excel',
      solution: 'Verifica que el archivo tenga las columnas obligatorias (nombre, documento). Revisa que no haya celdas vacías en campos requeridos.'
    },
    {
      problem: 'No puedo crear un nuevo período',
      solution: 'Verifica que no haya otro período abierto para el mismo mes y año. Cierra o anula el período anterior primero.'
    }
  ]
};

/** ================================================================
 *  GUIA RÁPIDA DE OPERACIONES
 *  ================================================================ */
export const QUICK_GUIDE = {
  title: 'Guía Rápida de Operaciones',
  operations: {
    registrarTrabajador: 'Para registrar un trabajador: entra a Trabajadores → Nuevo Trabajador → completa nombre, cédula, correo, cargo → elige área, contrato, fecha de ingreso, salario, ARL y beneficios → guarda.',
    crearPeriodo: 'Para crear y procesar nómina: abre Pagas y Nómina → crea el período con mes, año y frecuencia → verifica los trabajadores → usa Procesar Nómina → revisa los totales y después paga o exporta.',
    exportarExcel: 'En Reportes selecciona Exportar Excel. Para empleados, prepara columnas: nombre, documento, cargo, salario_base, ficha_id, estado. El sistema valida antes de confirmar.',
    gestionarVacaciones: 'Abre Vacaciones → selecciona el trabajador → registra fechas y tipo de solicitud → el sistema calcula días hábiles → queda en Pendiente hasta aprobación.',
    descargarPDF: 'Abre Desprendibles PDF → selecciona el período y el trabajador → usa Vista previa o Descargar PDF. El desprendible muestra devengados, deducciones y aportes.',
    rolesPermisos: 'Administradores usan todos los módulos. Instructores administran sus fichas y supervisan estudiantes. Estudiantes solo ven y operan su propio espacio.',
    gestionarEventualidad: 'Abre Eventualidades → crea o selecciona una novedad → asigna trabajador y período → define tipo y monto/duración → revisa el impacto antes de guardar.',
    legislacion: 'En Legislación Actual consulta o modifica parámetros legales: SMMLV, auxilio de transporte, UVT y porcentajes de aportes.',
    liquidacionDespido: 'En Despidos y Liquidación registra fecha, causa y datos. El sistema calcula cesantías, intereses, primas, vacaciones y otras variables vigentes.'
  }
};

/** ================================================================
 *  PREGUNTAS FRECUENTES (FAQ) EXPANDIDAS
 *  ================================================================ */
export const FAQ_ENTRIES = [
  {
    id: '1',
    category: 'general',
    question: '¿Qué es la app SENA Nómina y para qué sirve?',
    answer: 'Es un sistema de gestión de nómina para el SENA que permite administrar empleados, procesar pagos, generar recibos, gestionar vacaciones, liquidaciones y cumplir con la legislación laboral colombiana.'
  },
  {
    id: '2',
    category: 'empleados',
    question: '¿Cómo registro un nuevo empleado en el sistema?',
    answer: 'Entra al módulo Empleados, haz clic en Nuevo Empleado, completa nombres, documento, correo, teléfono, cargo, tipo de contrato, salario, fecha de ingreso y datos de seguridad social, luego guarda.'
  },
  {
    id: '3',
    category: 'periodos',
    question: '¿Cómo creo y proceso un período de nómina?',
    answer: 'Ve a Períodos, crea un nuevo período con mes, año y frecuencia, selecciona los empleados, haz clic en Procesar Nómina, revisa los totales y marca como Pagada cuando termines.'
  },
  {
    id: '4',
    category: 'calculos',
    question: '¿Cómo se calculan las cesantías en Colombia?',
    answer: 'Las cesantías equivalen a un mes de salario por cada año trabajado. Se calculan como: salario base × días trabajados / 360. Se depositan en un fondo de cesantías.'
  },
  {
    id: '5',
    category: 'calculos',
    question: '¿Qué es la prima de servicios y cuándo se paga?',
    answer: 'Es una prestación social de 30 días de salario por año trabajado, pagada en dos cuotas: la primera a más tardar el 30 de junio y la segunda a más tardar el 20 de diciembre.'
  },
  {
    id: '6',
    category: 'recibos',
    question: '¿Cómo genero y descargo un recibo de pago en PDF?',
    answer: 'Ve al módulo Recibos, selecciona el período y el empleado, haz clic en Vista previa para revisar, luego en Descargar PDF para obtener el desprendible con devengados, deducciones y neto.'
  },
  {
    id: '7',
    category: 'excel',
    question: '¿Cómo importo empleados desde un archivo Excel?',
    answer: 'Prepara un archivo con columnas obligatorias: nombre y documento. Ve a Importar Empleados, sube el archivo, mapea las columnas con los campos del sistema, revisa la vista previa y confirma la importación.'
  },
  {
    id: '8',
    category: 'roles',
    question: '¿Cuál es la diferencia entre rol Administrador, Instructor y Estudiante?',
    answer: 'Administrador tiene acceso a todo el sistema. Instructor gestiona sus propias fichas y supervisa estudiantes. Estudiante solo accede a su propio espacio y nómina personal.'
  },
  {
    id: '9',
    category: 'causales',
    question: '¿Qué es el código CIIU y para qué sirve en nómina?',
    answer: 'El CIIU clasifica las actividades económicas de las empresas. En SENA Nómina se usa para categorizar el giro empresarial de cada centro y cumplir con requisitos fiscales y reportes estadísticos.'
  },
  {
    id: '10',
    category: 'legal',
    question: '¿Cuáles son los aportes obligatorios de nómina en Colombia?',
    answer: 'Salud (12.5%), Pensión (16%), ARL (según nivel de riesgo), Caja de Compensación (4%), ICBF (3%) y SENA (2%). Algunos son compartidos entre empleador y empleado.'
  },
  {
    id: '11',
    category: 'vacaciones',
    question: '¿Cómo se calculan las vacaciones pendientes al liquidar un empleado?',
    answer: 'Se calculan como 15 días hábiles de salario por cada año trabajado. Las vacaciones no tomadas se liquidan en dinero al finalizar el contrato.'
  },
  {
    id: '12',
    category: 'despido',
    question: '¿Qué incluye una liquidación por despido injustificado?',
    answer: 'Incluye salario pendiente, cesantías, intereses sobre cesantías, prima de servicios, vacaciones pendientes e indemnización según el tipo de contrato y tiempo trabajado.'
  },
  {
    id: '13',
    category: 'tecnico',
    question: '¿Por qué no puedo iniciar sesión con Google en localhost?',
    answer: 'Porque el dominio localhost debe estar autorizado en Firebase Console → Authentication → Settings → Authorized domains. Agrega "localhost" sin protocolo ni puerto y recarga la app.'
  },
  {
    id: '14',
    category: 'exportar',
    question: '¿En qué formatos puedo exportar los reportes de nómina?',
    answer: 'Puedes exportar en PDF para documentos formales y en Excel (.xlsx) para análisis de datos y auditoría.'
  },
  {
    id: '15',
    category: 'novedades',
    question: '¿Cómo registro una incapacidad o licencia en el sistema?',
    answer: 'Ve a Eventualidades, selecciona el tipo (incapacidad por enfermedad, accidente, maternidad, paternidad), asigna al empleado, define fechas y monto, y guarda. El sistema ajusta el pago automáticamente.'
  },
  {
    id: '16',
    category: 'seguridad',
    question: '¿Quién puede ver la información de nómina de otros empleados?',
    answer: 'Solo los Administradores tienen acceso completo. Los Instructores ven solo sus propias fichas y estudiantes. Los Estudiantes solo ven su propia información.'
  },
  {
    id: '17',
    category: 'periodos',
    question: '¿Qué diferencia hay entre un período en Borrador y uno Pagada?',
    answer: 'Borrador se puede modificar libremente. Pagada ya se procesó el pago y no debe modificarse para evitar inconsistencias contables.'
  },
  {
    id: '18',
    category: 'auxilio',
    question: '¿Quién tiene derecho al auxilio de transporte?',
    answer: 'Los empleados que ganan hasta 2 SMMLV y no cuentan con transporte proporcionado por el empleador.'
  },
  {
    id: '19',
    category: 'arl',
    question: '¿Cómo se calcula la ARL en nómina?',
    answer: 'La ARL varía según el nivel de riesgo de la empresa (de 0.522% a 6.960% del salario base) y es pagada por el empleador.'
  },
  {
    id: '20',
    category: 'horas-extras',
    question: '¿Cómo se pagan las horas extras en Colombia?',
    answer: 'Las horas extras diurnas tienen un recargo del 25%, las nocturnas del 75%, y los domingos o festivos tienen recargos adicionales según la ley.'
  },
  {
    id: '21',
    category: 'sistema',
    question: '¿Puedo usar el sistema sin conexión a internet?',
    answer: 'No, la aplicación requiere conexión a internet para sincronizar datos con el servidor y procesar la nómina en tiempo real.'
  },
  {
    id: '22',
    category: 'seguridad',
    question: '¿Cómo cambio mi contraseña en el sistema?',
    answer: 'Ve a Configuración de cuenta o Perfil, selecciona Cambiar contraseña, ingresa la actual y la nueva dos veces, y guarda los cambios.'
  },
  {
    id: '23',
    category: 'reportes',
    question: '¿Qué reportes puedo generar en el sistema?',
    answer: 'Reportes de nómina por período, empleados por cargo, recibos y pagos, vacaciones, eventualidades, liquidaciones, prestaciones sociales y exportación a DIAN.'
  },
  {
    id: '24',
    category: 'configuracion',
    question: '¿Cómo configuro los parámetros legales de mi empresa?',
    answer: 'Ve a Legislación Actual, selecciona el año fiscal, modifica SMMLV, auxilio de transporte, UVT y porcentajes de aportes, y guarda los cambios.'
  },
  {
    id: '25',
    category: 'fichas',
    question: '¿Qué es una ficha en el SENA y cómo se gestiona?',
    answer: 'Una ficha es un grupo de estudiantes en un programa de formación. Los instructores pueden administrar sus fichas, ver a sus estudiantes y procesar su nómina desde el módulo de Fichas.'
  },
  {
    id: '26',
    category: 'contratos',
    question: '¿Qué tipos de contrato se pueden registrar?',
    answer: 'Contrato a término fijo, contrato a término indefinido, contrato de aprendizaje y contrato de prestación de servicios. Cada uno tiene diferentes reglas de liquidación y prestaciones.'
  },
  {
    id: '27',
    category: 'pago',
    question: '¿Cómo sé cuánto debo pagar a un empleado en un período?',
    answer: 'Después de procesar el período, el sistema muestra el Neto a Pagar en el resumen del recibo, que incluye salario base, bonos, deducciones y aportes legales.'
  },
  {
    id: '28',
    category: 'errores',
    question: '¿Qué hago si un cálculo de nómina sale mal?',
    answer: 'Revisa que los datos del empleado estén correctos (salario, fechas, tipo de contrato), verifica que el período esté en Borrador para modificarlo, y vuelve a procesar.'
  },
  {
    id: '29',
    category: 'dián',
    question: '¿Qué es la exportación electrónica a DIAN?',
    answer: 'Es el envío de la información de nómina a la DIAN para cumplir con las obligaciones tributarias y reportar los pagos realizados a empleados.'
  },
  {
    id: '30',
    category: 'multiusuario',
    question: '¿Pueden varios usuarios usar el sistema al mismo tiempo?',
    answer: 'Sí, el sistema es multiusuario. Cada usuario accede con sus propias credenciales y solo ve los datos según sus permisos de rol.'
  },
  {
    id: '31',
    category: 'backup',
    question: '¿Cómo hago respaldos de mis datos de nómina?',
    answer: 'Exporta regularmente los reportes a Excel o PDF desde el módulo de Reportes para tener copias de seguridad de tus nóminas y recibos.'
  },
  {
    id: '32',
    category: 'auditoria',
    question: '¿El sistema guarda un historial de cambios?',
    answer: 'Sí, el módulo de Auditoría registra las operaciones importantes realizadas en el sistema para fines de control y trazabilidad.'
  },
  {
    id: '33',
    category: 'soporte',
    question: '¿A quién contacto si tengo un problema técnico con la app?',
    answer: 'Contacta al administrador del sistema o al soporte técnico de SENA Nómina a través de los canales oficiales de soporte institucional.'
  },
  {
    id: '34',
    category: 'acceso',
    question: '¿Puedo acceder desde cualquier dispositivo?',
    answer: 'Sí, la aplicación es web y se puede usar desde cualquier navegador en computadora, tablet o celular con conexión a internet.'
  },
  {
    id: '35',
    category: 'primas',
    question: '¿Cómo se calcula la prima de servicios?',
    answer: 'Se calcula como: salario base × días trabajados en el semestre / 360. Se paga en dos cuotas anuales (junio y diciembre).'
  },
  {
    id: '36',
    category: 'intereses',
    question: '¿Cómo se calculan los intereses sobre cesantías?',
    answer: 'Son el 12% anual sobre el saldo de cesantías acumulado, pagados directamente al empleado en enero de cada año.'
  },
  {
    id: '37',
    category: 'sena-aporte',
    question: '¿Cuánto debe pagar la empresa al SENA?',
    answer: 'El 2% del salario base de cada empleado, como aporte al SENA para la formación profesional.'
  },
  {
    id: '38',
    category: 'icbf',
    question: '¿Cuánto debe pagar la empresa al ICBF?',
    answer: 'El 3% del salario base de cada empleado, destinado al bienestar familiar de los trabajadores.'
  },
  {
    id: '39',
    category: 'caja',
    question: '¿Cuánto debe pagar la empresa a la caja de compensación?',
    answer: 'El 4% del salario base de cada empleado, para subsidios y beneficios de los trabajadores y sus familias.'
  },
  {
    id: '40',
    category: 'salud-pension',
    question: '¿Cómo se dividen los aportes a salud y pensión?',
    answer: 'Salud: 12.5% total (8.5% empleador, 4% empleado). Pensión: 16% total (12% empleador, 4% empleado). Ambos sobre el salario base.'
  }
];

export const APP_OPERATION_GUIDE = {
  trabajador: 'Para registrar un trabajador: 1) entra a Trabajadores; 2) pulsa Nuevo Trabajador; 3) completa nombre, cédula, correo y cargo; 4) elige área, contrato, fecha de ingreso, salario, riesgo ARL y beneficios; 5) guarda.',
  periodo: 'Para crear y procesar nómina: 1) abre Pagas y Nómina; 2) crea el período con mes, año y frecuencia; 3) verifica los trabajadores; 4) usa Procesar Nómina; 5) revisa los totales y después puedes pagar o exportar.',
  excel: 'En Reportes o nómina selecciona Exportar Excel. Para empleados, prepara columnas nombre, documento, cargo, salario_base, ficha_id y estado. El sistema muestra validación antes de confirmar una carga masiva.',
  vacaciones: 'Para gestionar vacaciones: abre Vacaciones, selecciona el trabajador, registra las fechas y el tipo de solicitud. El sistema calcula los días hábiles y crea el estado Pendiente hasta su aprobación.',
  pdf: 'Abre Desprendibles PDF, selecciona el período y el trabajador, luego usa Vista previa o Descargar PDF. El desprendible muestra devengados, deducciones y aportes.',
  seguridad: 'Administradores pueden usar todos los módulos. Instructores administran sus fichas y supervisan estudiantes sin modificar sus prácticas. Estudiantes solo ven y operan su propio espacio.',
  eventualidad: 'Abre Eventualidades, crea o selecciona una novedad, asigna el trabajador y el período, define el tipo y el monto o duración; revisa el impacto antes de guardar.',
  legislacion: 'En Legislación Actual puedes consultar o modificar los parámetros legales del año activo: SMMLV, auxilio de transporte, UVT y porcentajes de aportes.',
  despido: 'En Despidos y Liquidación registra la fecha, causa y datos aplicables. El sistema calcula cesantías, intereses, primas, vacaciones y otras variables vigentes.'
};

export const KNOWLEDGE_CATEGORIES = [
  'general',
  'empleados',
  'periodos',
  'calculos',
  'recibos',
  'excel',
  'roles',
  'causales',
  'legal',
  'vacaciones',
  'despido',
  'tecnico',
  'exportar',
  'novedades',
  'seguridad',
  'auxilio',
  'arl',
  'horas-extras',
  'sistema',
  'configuracion',
  'fichas',
  'contratos',
  'pago',
  'errores',
  'dián',
  'multiusuario',
  'backup',
  'auditoria',
  'soporte',
  'acceso',
  'primas',
  'intereses',
  'sena-aporte',
  'icbf',
  'caja',
  'salud-pension'
];
