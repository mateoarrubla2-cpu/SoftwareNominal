import * as React from 'react';
import { ChevronRight } from 'lucide-react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hover?: boolean;
}

export function Card({ children, hover = true, className = '', ...props }: CardProps) {
  return (
    <div
      {...props}
      className={`bg-white border border-[#E1E6F5] rounded-xl overflow-hidden transition-all duration-200 ${
        hover
          ? 'hover:shadow-[0_8px_32px_-8px_rgba(16,27,58,.08)]'
          : 'shadow-[0_4px_20px_-4px_rgba(16,27,58,.06)]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function CardHeader({ children, className = '', ...props }: CardHeaderProps) {
  return (
    <div {...props} className={`px-6 py-4 border-b border-[#E1E6F5] ${className}`}>
      {children}
    </div>
  );
}

interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function CardBody({ children, className = '', ...props }: CardBodyProps) {
  return (
    <div {...props} className={`p-6 ${className}`}>
      {children}
    </div>
  );
}

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function CardFooter({ children, className = '', ...props }: CardFooterProps) {
  return (
    <div
      {...props}
      className={`px-6 py-4 border-t border-[#E1E6F5] bg-[#F4F6FF] ${className}`}
    >
      {children}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: string;
  trendPositive?: boolean;
  color?: 'emerald' | 'teal' | 'blue' | 'amber' | 'rose' | 'purple';
}

const COLOR_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  emerald: { bg: 'bg-[#E4F8F3]', text: 'text-[#0E9B80]', border: 'border-[#B5EDE1]' },
  teal: { bg: 'bg-[#EEF0FF]', text: 'text-[#3425F5]', border: 'border-[#E1E6F5]' },
  blue: { bg: 'bg-[#EEF0FF]', text: 'text-[#3425F5]', border: 'border-[#C7CCE0]' },
  purple: { bg: 'bg-[#F0EAFE]', text: 'text-[#8050F5]', border: 'border-[#D9CCFB]' },
  amber: { bg: 'bg-[#FFF6E5]', text: 'text-[#B45309]', border: 'border-[#F5E0B8]' },
  rose: { bg: 'bg-[#FDE7F1]', text: 'text-[#F45CA5]', border: 'border-[#F9C2DA]' },
};

export function StatCard({
  title,
  value,
  icon,
  trend,
  trendPositive,
  color = 'emerald',
}: StatCardProps) {
  const c = COLOR_CONFIG[color] ?? COLOR_CONFIG.emerald;
  return (
    <Card className="stat-card">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#68799E] uppercase tracking-wider truncate">
            {title}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#142044] mt-1.5 truncate">
            {value}
          </p>
        </div>
        <div
          className={`w-11 h-11 rounded-xl ${c.bg} flex items-center justify-center shrink-0 ${c.text}`}
        >
          {icon || <ChevronRight className="w-5 h-5" />}
        </div>
      </div>
      {trend && (
        <p
          className={`text-xs font-medium mt-2.5 ${trendPositive ? c.text : 'text-[#F45CA5]'}`}
        >
          {trendPositive ? '▲' : '▼'} {trend}
        </p>
      )}
    </Card>
  );
}
