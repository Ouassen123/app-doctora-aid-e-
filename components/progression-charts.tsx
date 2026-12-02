"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { MonthBucket, StatusCount, ThemeCount, WeekBucket } from "@/server/analytics/service";

type Props = {
  weekly: WeekBucket[];
  monthly: MonthBucket[];
  statuses: StatusCount[];
  themes: ThemeCount[];
};

const PALETTE = ["#6366f1", "#22c55e", "#eab308", "#3b82f6", "#a855f7", "#ef4444", "#14b8a6", "#f97316"];

export function ProgressionCharts({ weekly, monthly, statuses, themes }: Props) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="panel p-5">
        <h3 className="text-sm font-medium">Articles analysés — 12 semaines</h3>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="week" tickFormatter={(w: string) => w.slice(5)} fontSize={11} />
              <YAxis allowDecimals={false} fontSize={11} width={28} />
              <Tooltip />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Analysés" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel p-5">
        <h3 className="text-sm font-medium">Articles analysés — 6 mois</h3>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="month" fontSize={11} />
              <YAxis allowDecimals={false} fontSize={11} width={28} />
              <Tooltip />
              <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} name="Analysés" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel p-5">
        <h3 className="text-sm font-medium">Répartition par statut</h3>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={statuses} dataKey="count" nameKey="status" innerRadius={50} outerRadius={80} label>
                {statuses.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel p-5">
        <h3 className="text-sm font-medium">Thèmes dominants</h3>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={themes.slice(0, 8)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis type="number" allowDecimals={false} fontSize={11} />
              <YAxis type="category" dataKey="theme" fontSize={11} width={110} tickFormatter={(t: string) => (t.length > 16 ? `${t.slice(0, 15)}…` : t)} />
              <Tooltip />
              <Bar dataKey="count" fill="#a855f7" radius={[0, 4, 4, 0]} name="Occurrences" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
