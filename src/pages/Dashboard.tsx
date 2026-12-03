import * as React from 'react';
import {
  DollarSign,
  TrendingUp,
  UserMinus,
  Shield,
  Clock,
  Menu,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/Card';

interface MetricCardProps {
  title: string;
  icon: React.ReactNode;
  iconColor: string;
  value: string;
  subtitle: string;
}

const METRIC_CARDS: MetricCardProps[] = [
  {
    title: 'Neto a Dispersar',
    icon: <DollarSign className="w-5 h-5" />,
    iconColor: 'text-[#3425F5]',
    value: '$0',
    subtitle: '0 de 0 desprendibles pagados',
  },
  {
    title: 'Total Devengado',
    icon: <TrendingUp className="w-5 h-5" />,
    iconColor: 'text-[#18B99B]',
    value: '$0',
    subtitle: 'Básico, auxilio transporte, extras y beneficios',
  },
  {
    title: 'Deducciones Trabajadores',
    icon: <UserMinus className="w-5 h-5" />,
    iconColor: 'text-[#8050F5]',
    value: '$0',
    subtitle: 'Salud 4%, Pensión 4%, FSP y Retefuente',
  },
  {
    title: 'Seguridad Social + Parafiscales Empleador',
    icon: <Shield className="w-5 h-5" />,
    iconColor: 'text-[#18B99B]',
    value: '$0',
    subtitle: 'Salud, Pensión, ARL, Caja, SENA e ICBF',
  },
];

export function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Header Principal */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 lg:gap-6">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-semibold uppercase tracking-tighter text-[#3425F5] bg-[#E4F8F3] px-2 py-0.5 rounded">
              Borrador
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#142044] leading-tight mb-1">
            Pagas y Nómina — Noviembre 2026
          </h1>
          <p className="text-xs text-[#68799E] leading-relaxed">
            Liquidación mensual bajo legislación colombiana. Auxilio de transporte,
            Salud 4%, Pensión 4%, FSP y retefuente UVT.
          </p>
        </div>

        <div className="flex items-end gap-3">
          <div className="flex items-center gap-2 bg-[#FFFFFF] rounded-lg px-3 py-2 border border-[#E1E6F5] shadow-soft">
            <span className="text-[10px] font-medium text-[#68799E]">Mensual</span>
            <ChevronDown className="w-3 h-3 text-[#68799E]" />
          </div>
          <Button variant="outline" size="sm" className="text-[#142044] border-[#E1E6F5] hover:bg-[#F4F6FF]">
            <Clock className="w-3 h-3 mr-1.5" />
            + Nuevo Periodo
          </Button>
          <Button variant="outline" size="sm" className="text-[#142044] border-[#E1E6F5] hover:bg-[#F4F6FF]">
            <Menu className="w-3 h-3 mr-1.5" />
            Generar Desprendibles
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="bg-[#3425F5] text-white hover:bg-[#4B5CFF] hover:shadow-electric"
          >
            Liquidar y Pagar
          </Button>
        </div>
      </div>

      {/* Tarjetas de Indicadores Financieros */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {METRIC_CARDS.map((card, i) => (
          <StatCard
            key={i}
            title={card.title}
            value={card.value}
            icon={card.icon}
            trend={card.subtitle}
            trendPositive={false}
            color={card.iconColor === 'text-[#3425F5]' ? 'blue' : card.iconColor === 'text-[#18B99B]' ? 'emerald' : card.iconColor === 'text-[#8050F5]' ? 'purple' : 'green'}
          />
        ))}
      </div>
    </div>
  );
}
