import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Check, ChevronDown, LoaderCircle, Search } from 'lucide-react';

export interface CiiuActivity {
  code: string;
  description: string;
  function: string;
}

interface CiiuSearchResponse {
  source: string;
  sourceUrl: string;
  dataset: string;
  total: number;
  activities: CiiuActivity[];
  error?: string;
}

interface CiiuSelectorProps {
  value: CiiuActivity | null;
  onChange: (activity: CiiuActivity | null) => void;
  label?: string;
  hint?: string;
  required?: boolean;
}

export function CiiuSelector({
  value,
  onChange,
  label = 'Actividad económica CIIU',
  hint = 'Catálogo publicado por Positiva en Datos Abiertos Colombia, basado en referencias DANE/DIAN.',
  required = false,
}: CiiuSelectorProps) {
  const [query, setQuery] = useState(value ? `${value.code} · ${value.description}` : '');
  const [activities, setActivities] = useState<CiiuActivity[]>([]);
  const [total, setTotal] = useState(0);
  const [source, setSource] = useState('Datos Abiertos Colombia');
  const [sourceUrl, setSourceUrl] = useState('https://www.datos.gov.co/d/nuke-fusu');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const previousSelectionText = useRef(value ? `${value.code} · ${value.description}` : '');

  useEffect(() => {
    const selectionText = value ? `${value.code} · ${value.description}` : '';
    if (selectionText) {
      setQuery(selectionText);
      previousSelectionText.current = selectionText;
    } else {
      if (previousSelectionText.current && query === previousSelectionText.current) setQuery('');
      previousSelectionText.current = '';
    }
  }, [value?.code, value?.description]);

  useEffect(() => {
    const normalized = query.trim();
    if (!isOpen || normalized.length < 2 || (value && normalized === `${value.code} · ${value.description}`)) {
      setActivities([]);
      setTotal(0);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/catalogs/ciiu?q=${encodeURIComponent(normalized)}`, {
          signal: controller.signal,
        });
        const payload = (await response.json().catch(() => ({}))) as CiiuSearchResponse;
        if (!response.ok) throw new Error(payload.error ?? 'No se pudo consultar el catálogo CIIU.');
        setActivities(payload.activities ?? []);
        setTotal(payload.total ?? 0);
        setSource(payload.source ?? 'Datos Abiertos Colombia');
        setSourceUrl(payload.sourceUrl ?? 'https://www.datos.gov.co/d/nuke-fusu');
        setActiveIndex(-1);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setActivities([]);
        setTotal(0);
        setError(requestError instanceof Error ? requestError.message : 'Error consultando CIIU.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, query, value]);

  function selectActivity(activity: CiiuActivity) {
    onChange(activity);
    setQuery(`${activity.code} · ${activity.description}`);
    setIsOpen(false);
    setActivities([]);
    setActiveIndex(-1);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.value;
    setQuery(next);
    setIsOpen(true);
    if (value && next !== `${value.code} · ${value.description}`) onChange(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => Math.min(index + 1, activities.length - 1));
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    }
    if (event.key === 'Enter' && activeIndex >= 0 && activities[activeIndex]) {
      event.preventDefault();
      selectActivity(activities[activeIndex]);
    }
  }

  return (
    <div className="relative">
      <label className="mb-1.5 block text-sm font-medium text-[#142044]">
        {label}{required && <span className="ml-1 text-[#F45CA5]" aria-hidden="true">*</span>}
      </label>
      <div className={`relative rounded-lg border bg-white transition-colors ${isOpen ? 'border-[#3425F5] ring-2 ring-[#3425F5]/10' : 'border-[#E1E6F5]'}`}>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68799E]" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={handleChange}
          onFocus={() => setIsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls="ciiu-options"
          aria-label={label}
          aria-required={required}
          placeholder="Busca por código o nombre de actividad…"
          className="w-full rounded-lg bg-transparent py-3 pl-10 pr-10 text-base text-[#142044] outline-none placeholder:text-[#68799E]"
        />
        {loading ? (
          <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#3425F5]" aria-label="Buscando actividades" />
        ) : (
          <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68799E] transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        )}
      </div>
      <p className="mt-1.5 text-xs leading-5 text-[#68799E]">{hint}</p>

      {isOpen && (
        <div className="mt-2 w-full overflow-hidden rounded-xl border border-[#E1E6F5] bg-white shadow-[0_16px_40px_-18px_rgba(15,23,42,0.38)]">
          {query.trim().length < 2 ? (
            <p className="px-4 py-4 text-sm text-[#68799E]">Escribe al menos 2 caracteres para buscar en el catálogo oficial.</p>
          ) : loading ? (
            <div className="flex items-center gap-2 px-4 py-4 text-sm text-[#68799E]">
              <LoaderCircle className="h-4 w-4 animate-spin text-[#3425F5]" />
              Consultando actividades…
            </div>
          ) : error ? (
            <div className="px-4 py-4 text-sm text-[#D93B87]" role="alert">
              <p>{error}</p>
              <button type="button" className="mt-2 font-semibold text-[#3425F5] underline underline-offset-2" onMouseDown={(event) => event.preventDefault()} onClick={() => setQuery((current) => `${current} `)}>
                Reintentar búsqueda
              </button>
            </div>
          ) : activities.length === 0 ? (
            <p className="px-4 py-4 text-sm text-[#68799E]">No hay actividades coincidentes. Prueba otro código o nombre.</p>
          ) : (
            <>
              <div className="flex flex-col gap-1 border-b border-[#E1E6F5] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-[#142044]">{total} resultado{total === 1 ? '' : 's'}</p>
                <a className="text-xs text-[#3425F5] underline underline-offset-2" href={sourceUrl} target="_blank" rel="noreferrer">{source}</a>
              </div>
              <div id="ciiu-options" role="listbox" aria-label="Actividades económicas">
                {activities.map((activity, index) => (
                  <div key={`${activity.code}-${activity.description}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={value?.code === activity.code}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectActivity(activity)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`w-full px-4 py-3 text-left transition-colors ${activeIndex === index ? 'bg-[#EEF0FF]' : 'hover:bg-[#F4F6FF]'}`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[#142044]">{activity.description}</span>
                          <span className="mt-1 block text-xs text-[#68799E]">Descripción funcional · catálogo basado en DANE/DIAN</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-[#EEF0FF] px-2 py-1 font-mono text-xs font-semibold text-[#142044]">
                          {activity.code}
                          {value?.code === activity.code && <Check className="h-3.5 w-3.5 text-[#3425F5]" />}
                        </span>
                      </span>
                    </button>
                  </div>
                ))}
              </div>
              {total > activities.length && (
                <p className="border-t border-[#E1E6F5] px-4 py-2 text-xs text-[#68799E]">Se muestran las primeras {activities.length} coincidencias. Afina la búsqueda para encontrar una actividad específica.</p>
              )}
            </>
          )}
        </div>
      )}

      {value && !isOpen && (
        <div className="mt-2 rounded-lg border border-[#E1E6F5] bg-[#EEF0FF]/70 px-3.5 py-3" aria-live="polite">
          <div className="flex items-start gap-2.5">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#3425F5]" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#3425F5]">Actividad económica seleccionada</p>
              <p className="mt-1 text-sm font-medium leading-5 text-[#142044]">{value.description}</p>
              <p className="mt-1 text-xs text-[#142044]">Código CIIU <span className="font-mono font-semibold">{value.code}</span> · Función: {value.function}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
