'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import type { SlaReportItem } from '@/lib/api/dashboard';

interface Props {
  data: SlaReportItem[];
}

const getBarColor = (compliance: number) => {
  if (compliance >= 90) return '#22c55e'; // green
  if (compliance >= 70) return '#f59e0b'; // amber
  return '#ef4444';                        // red
};

export function SlaComplianceChart({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
        Chưa có dữ liệu SLA
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12 }} width={40} />
        <Tooltip
          formatter={(value) => [`${value as number}%`, 'Tuân thủ SLA']}
          labelFormatter={(label) => `Priority: ${label}`}
        />
        <ReferenceLine y={90} stroke="#22c55e" strokeDasharray="4 4" label={{ value: '90%', position: 'right', fontSize: 11 }} />
        <Bar dataKey="compliance" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={getBarColor(entry.compliance)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
