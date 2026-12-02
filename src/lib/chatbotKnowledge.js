/**
 * Chatbot Knowledge Base for SENA Nómina App
 * JavaScript version (converted from TypeScript)
 * Contains structured information about the application's features,
 * operations, and concepts that the chatbot can explain.
 */

/** Dashboard explanation and operations */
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
      description: 'Accesos directos a los módulos principales del sistema',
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

/** Excel import/export functionality */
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

/** Segmentación Administrativo vs Operativo */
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

/** Preguntas frecuentes y respuestas rápidas */
export const FAQ_ENTRIES = [
  {
    id: '1',
    question: '¿Cómo puedo importar un archivo Excel con empleados?',
    answer: 'Usa la funcionalidad de importación en el módulo de empleados, prepara tu archivo con las columnas obligatorias (nombre, documento) y mapea los campos adicionales (cargo, salario, ficha). El sistema validará los datos antes de guardarlos.'
  },
  {
    id: '2',
    question: '¿Qué es el código CIIU y por qué es importante?',
    answer: 'Los códigos CIIU (Código Internacional de Industrias Uniformes) clasifican las actividades económicas de las empresas. En SENA Nómina se usa para categorizar el giro empresarial de cada centro de formación y cumplir con requisitos fiscales y reportes estadísticos.'
  },
  {
    id: '3',
    question: '¿Cuál es la diferencia entre un período "Borrador" y "Pagada"?',
    answer: 'Un período en "Borrador" aún está siendo configurado y calculado, puede modificarse libremente. Un período "Pagada" indica que ya se procesó el pago de los recibos correspondientes y no debe modificarse para evitar inconsistencias en la contabilidad.'
  },
  {
    id: '4',
    question: '¿Cómo diferencio si un usuario tiene permisos administrativos u operativos?',
    answer: 'Los usuarios con rol ADMINISTRADOR tienen acceso a todos los módulos y configuran el sistema. Los usuarios con rol INSTRUCTOR o dentro de un workspace de ficha/estudiante tienen permisos operativos limitados a su propio espacio de trabajo para procesar nómina, eventualidades y recibos.'
  },
  {
    id: '5',
    question: '¿Qué debo hacer si necesito generar un recibo PDF para un empleado?',
    answer: 'Ve al módulo de "Recibos" en el dashboard, busca el empleado por nombre o ID, y selecciona la opción de generar recibo. El sistema creará el desprendible PDF con el desglose de pagos, descuentos y prestaciones correspondientes al período activo.'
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
