import * as React from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import {
  APP_OPERATION_GUIDE,
  DASHBOARD_INFO,
  EXCEL_IMPORT_INFO,
  FAQ_ENTRIES,
  SEGMENTATION_INFO,
} from '../lib/chatbotKnowledge.js';

const QUICK_QUESTIONS = [
  '¿Cómo registro un trabajador?',
  '¿Cómo importo Excel?',
  '¿Qué es CIIU?',
  '¿Qué puede hacer cada rol?',
];

const GUIDE_INTENTS = [
  { test: /trabajador|empleado|registr|crear persona/, answer: APP_OPERATION_GUIDE.trabajador },
  { test: /periodo|procesar|nomina|nómina|liquidar/, answer: APP_OPERATION_GUIDE.periodo },
  { test: /excel|xlsx|importar|cargar archivo|exportar/, answer: APP_OPERATION_GUIDE.excel },
  { test: /vacacion|permiso/, answer: APP_OPERATION_GUIDE.vacaciones },
  { test: /pdf|desprendible|recibo/, answer: APP_OPERATION_GUIDE.pdf },
  { test: /administrador|instructor|estudiante|permisos|roles|segmentacion|segmentación|operativo/, answer: APP_OPERATION_GUIDE.seguridad },
  { test: /eventualidad|incapacidad|licencia|novedad|bono/, answer: APP_OPERATION_GUIDE.eventualidad },
  { test: /legislacion|legislación|smmlv|uvt|auxilio/, answer: APP_OPERATION_GUIDE.legislacion },
  { test: /despido|liquidacion|liquidación|cesantias|cesantías|renuncia/, answer: APP_OPERATION_GUIDE.despido },
];

function normalize(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getCiiuAnswer(query) {
  const codeQuery = query.match(/\b\d{4,5}\b/)?.[0];
  const terms = normalize(query)
    .split(' ')
    .filter((term) => term.length > 2 && !['ciiu', 'codigo', 'actividad', 'economica', 'sector', 'funcion', 'dime', 'cual', 'que', 'para', 'tiene', 'colombia', 'catalogo', 'dedica', 'dedicado', 'dedicada', 'empresa', 'empresas', 'trabajo', 'trabaja', 'realiza', 'realizan', 'hace', 'hacen', 'es', 'una', 'del', 'las', 'los', 'por'].includes(term));
  if (!codeQuery && !terms.length) {
    return 'El catálogo nacional incluye actividades de distintos sectores. Escríbeme un código (por ejemplo, 0111) o una actividad concreta como “cultivo de café”, “restaurantes” o “consultoría informática” y la buscaré en la fuente oficial.';
  }

  const search = codeQuery ?? terms.join(' ');
  const response = await fetch(`/api/catalogs/ciiu?q=${encodeURIComponent(search)}`);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error ?? 'No se pudo consultar el catálogo nacional CIIU.');
  const matches = payload.activities ?? [];
  if (!matches.length) return 'No encontré coincidencias en el catálogo oficial. Prueba con otro código o un nombre de actividad más general.';

  const visible = matches.slice(0, 8);
  return `${codeQuery ? 'Actividad CIIU encontrada' : 'Actividades económicas del catálogo nacional'} (${payload.total} coincidencias)\nFuente: ${payload.source}\n\n${visible.map((item) => `${item.code} · ${item.description}\nActividad / función económica: ${item.function}`).join('\n\n')}${payload.total > visible.length ? `\n\nSe encontraron ${payload.total} resultados. Afina la búsqueda para ver una actividad más específica.` : ''}`;
}

async function getLocalAnswer(question) {
  const query = normalize(question);

  if (/ciiu|actividad economica|codigo \d{4,5}/.test(query) || /\b\d{4,5}\b/.test(query)) {
    return getCiiuAnswer(question);
  }
  if (/dashboard|panel de control|resumen|estadistica/.test(query)) {
    return `${DASHBOARD_INFO.title}\n${DASHBOARD_INFO.description}\n\n${DASHBOARD_INFO.sections.map((section) => `${section.title}: ${section.items.map((item) => `${item.label} — ${item.description}`).join('; ')}`).join('\n\n')}\n\nAbre “Panel Informativo” desde la navegación para consultar el resumen y las acciones del centro.`;
  }
  if (/excel|xlsx|importar|exportar/.test(query)) {
    return `${EXCEL_IMPORT_INFO.title}\n\n${EXCEL_IMPORT_INFO.capabilities.map((item) => `• ${item.name}: ${item.description}`).join('\n\n')}\n\nPara cargar empleados, entra a Trabajadores → Importar Excel. Se aceptan XLSX, XLS y CSV; incluye al menos las columnas nombre y documento. La importación indica cuántas filas se guardaron u omitieron.`;
  }
  if (/administrativo|operativo|segmentacion|segmentación|roles|permisos/.test(query)) {
    return `${SEGMENTATION_INFO.title}\n${SEGMENTATION_INFO.description}\n\n${SEGMENTATION_INFO.segments.map((segment) => `${segment.name}: ${segment.description}. Puede usar: ${segment.features.join(', ')}. Perfil: ${segment.typicalUser}.`).join('\n\n')}\n\nEn esta aplicación, Administrador tiene acceso global; Instructor trabaja con sus fichas y supervisa espacios de estudiantes; Estudiante opera únicamente su propio espacio.`;
  }

  const guide = GUIDE_INTENTS.find((intent) => intent.test.test(query));
  if (guide) return guide.answer;

  const faq = FAQ_ENTRIES.find((entry) => {
    const questionText = normalize(entry.question);
    return questionText.includes(query) || query.split(' ').filter((word) => word.length > 3).some((word) => questionText.includes(word));
  });
  if (faq) return faq.answer;

  return 'No encontré una respuesta exacta en la ayuda local. Sí puedo guiarte en nómina, trabajadores, Excel, CIIU, vacaciones, desprendibles, legislación, eventualidades y permisos. Prueba una pregunta concreta, por ejemplo: “¿Cómo proceso la nómina?”';
}

export function Chatbot() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [messages, setMessages] = React.useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: '¡Hola! Soy tu asistente de INAMOD Nómina. Puedo explicarte cómo realizar operaciones y responder consultas sobre los módulos de la aplicación.',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const messagesEndRef = React.useRef(null);
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      inputRef.current?.focus();
    }
  }, [isOpen, messages, isLoading]);

  function ask(question) {
    const text = question.trim();
    if (!text || isLoading) return;
    const timestamp = new Date();
    setInput('');
    setIsLoading(true);
    setMessages((current) => [...current, { id: `user-${timestamp.getTime()}`, role: 'user', text, timestamp }]);

    window.setTimeout(async () => {
      try {
        const answer = await getLocalAnswer(text);
        setMessages((current) => [...current, { id: `assistant-${Date.now()}`, role: 'assistant', text: answer, timestamp: new Date() }]);
      } catch (error) {
        setMessages((current) => [...current, {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: error instanceof Error ? error.message : 'No se pudo consultar la ayuda local. Intenta nuevamente.',
          timestamp: new Date(),
        }]);
      } finally {
        setIsLoading(false);
      }
    }, 180);
  }

  function handleSubmit(event) {
    event.preventDefault();
    ask(input);
  }

  return (
    <div className="fixed bottom-5 right-5 z-70 sm:bottom-6 sm:right-6">
      {isOpen && (
        <section
          aria-label="Asistente de ayuda de INAMOD Nómina"
          className="fixed bottom-3 left-3 right-3 flex max-h-[min(680px,calc(100dvh-24px))] flex-col overflow-hidden rounded-2xl border border-[#E1E6F5] bg-white shadow-[0_24px_70px_-24px_rgba(15,23,42,0.42)] sm:bottom-24 sm:left-auto sm:right-6 sm:w-[min(430px,calc(100vw-32px))]"
        >
          <header className="flex items-center justify-between gap-3 bg-[#075e57] px-5 py-4 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Bot className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold leading-tight">Asistente de nómina</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#E1E6F5]">
                  <span className="h-2 w-2 rounded-full bg-[#5ED6C3]" />
                  Ayuda integrada · nómina y CIIU
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar asistente"
              className="rounded-lg p-2 text-white/90 hover:bg-white/15 hover:text-white focus-visible:outline-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto bg-[#f5f8f8] px-4 py-5 sm:px-5" aria-live="polite">
            <div className="space-y-4">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[92%] rounded-2xl px-4 py-3 ${message.role === 'user' ? 'rounded-br-md bg-[#08736b] text-white' : 'rounded-bl-md border border-[#dce8e6] bg-white text-[#142044] shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)]'}`}>
                    {message.role === 'assistant' && (
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#075e57]">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Guía de la app
                      </div>
                    )}
                    <p className="whitespace-pre-wrap text-[15px] leading-6">{message.text}</p>
                    <time className={`mt-2 block text-xs ${message.role === 'user' ? 'text-[#E1E6F5]' : 'text-[#68799E]'}`}>
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </time>
                  </div>
                </div>
              ))}
              {messages.length === 1 && (
                <div className="pt-1">
                  <p className="mb-2 text-sm font-semibold text-[#142044]">Prueba con una de estas consultas:</p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_QUESTIONS.map((question) => (
                      <button
                        type="button"
                        key={question}
                        onClick={() => ask(question)}
                        className="rounded-full border border-[#E1E6F5] bg-white px-3 py-2 text-sm font-medium text-[#3425F5] hover:border-[#4B5CFF] hover:bg-[#EEF0FF]"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {isLoading && (
                <div className="flex items-center gap-2 text-sm text-[#68799E]" role="status">
                  <span className="flex gap-1" aria-hidden="true"><i className="h-2 w-2 animate-pulse rounded-full bg-[#3425F5]" /><i className="h-2 w-2 animate-pulse rounded-full bg-[#3425F5] [animation-delay:120ms]" /><i className="h-2 w-2 animate-pulse rounded-full bg-[#3425F5] [animation-delay:240ms]" /></span>
                  Buscando en la ayuda local…
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[#E1E6F5] bg-white p-3 sm:p-4">
            <label className="sr-only" htmlFor="assistant-question">Escribe tu pregunta</label>
            <input
              ref={inputRef}
              id="assistant-question"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Escribe tu pregunta…"
              disabled={isLoading}
              className="min-w-0 flex-1 rounded-xl border border-[#E1E6F5] bg-white px-4 py-3 text-base text-[#142044] placeholder:text-[#68799E] focus:border-[#3425F5] focus:outline-none focus:ring-2 focus:ring-[#3425F5]/20 disabled:bg-[#EEF0FF]"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Enviar pregunta"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#08736b] text-white hover:bg-[#075e57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:bg-[#C7CCE0]"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Abrir asistente de ayuda"
          aria-expanded={isOpen}
          className="flex min-h-14 items-center gap-2.5 rounded-full border border-[#064e49] bg-[#075e57] px-5 text-base font-semibold text-white shadow-[0_12px_30px_-10px_rgba(7,94,87,0.65)] transition duration-150 hover:-translate-y-0.5 hover:bg-[#064e49] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
            <Bot className="h-5 w-5" aria-hidden="true" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#075e57] bg-[#5ED6C3]" />
          </span>
          Ayuda de nómina
        </button>
      )}
    </div>
  );
}