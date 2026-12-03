import * as React from 'react';

interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  children: React.ReactNode;
}

export function Table({ children, className = '', ...props }: TableProps) {
  return (
    <div className="overflow-x-auto">
      <table {...props} className={`w-full text-left border-collapse ${className}`}>
        {children}
      </table>
    </div>
  );
}

interface TheadProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode;
}

export function Thead({ children, ...props }: TheadProps) {
  return <thead {...props}>{children}</thead>;
}

interface TbodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode;
}

export function Tbody({ children, ...props }: TbodyProps) {
  return <tbody {...props}>{children}</tbody>;
}

interface TrProps extends React.HTMLAttributes<HTMLTableRowElement> {
  children: React.ReactNode;
}

export function Tr({ children, ...props }: TrProps) {
  return <tr {...props}>{children}</tr>;
}

interface ThProps extends React.HTMLAttributes<HTMLTableCellElement> {
  children: React.ReactNode;
}

export function Th({ children, ...props }: ThProps) {
  return (
    <th
      {...props}
      className="px-6 py-3.5 text-[11px] font-bold text-[#68799E] uppercase tracking-[.12em] border-b border-[#E1E6F5] bg-[#F4F6FF]/80"
    >
      {children}
    </th>
  );
}

interface TdProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  children: React.ReactNode;
}

export function Td({ children, ...props }: TdProps) {
  return (
    <td {...props} className="px-6 py-4 text-sm text-[#142044] border-b border-[#E1E6F5]">
      {children}
    </td>
  );
}
