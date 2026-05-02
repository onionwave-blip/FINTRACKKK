"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFinance } from "@/lib/finance-context";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import { parseISO, getQuarter, getYear } from "date-fns";
import { PieChart as PieChartIcon, TrendingUp, TrendingDown } from "lucide-react";

const INCOME_COLORS = [
  "oklch(0.65 0.18 145)",
  "oklch(0.55 0.15 160)",
  "oklch(0.70 0.12 130)",
  "oklch(0.60 0.20 145)",
  "oklch(0.75 0.10 145)",
  "oklch(0.50 0.18 145)",
];

const EXPENSE_COLORS = [
  "oklch(0.55 0.22 25)",
  "oklch(0.65 0.18 15)",
  "oklch(0.50 0.20 35)",
  "oklch(0.60 0.15 25)",
  "oklch(0.70 0.12 20)",
  "oklch(0.55 0.18 40)",
  "oklch(0.45 0.22 25)",
  "oklch(0.60 0.20 10)",
];

export function QuarterReport() {
  const { transactions } = useFinance();
  const currentYear = new Date().getFullYear();
  const currentQuarter = getQuarter(new Date());

  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  const [selectedQuarter, setSelectedQuarter] = useState(
    currentQuarter.toString()
  );

  // Get available years from transactions
  const years = [
    ...new Set(transactions.map((t) => getYear(parseISO(t.date)))),
  ].sort((a, b) => b - a);

  if (years.length === 0) years.push(currentYear);

  // Filter transactions by quarter
  const quarterTransactions = transactions.filter((t) => {
    const date = parseISO(t.date);
    return (
      getYear(date) === parseInt(selectedYear) &&
      getQuarter(date) === parseInt(selectedQuarter)
    );
  });

  // Calculate category totals for income
  const incomeByCategory = quarterTransactions
    .filter((t) => t.type === "income")
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      },
      {} as Record<string, number>
    );

  const incomeData = Object.entries(incomeByCategory).map(
    ([name, value]) => ({ name, value })
  );

  // Calculate category totals for expenses
  const expenseByCategory = quarterTransactions
    .filter((t) => t.type === "expense")
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      },
      {} as Record<string, number>
    );

  const expenseData = Object.entries(expenseByCategory).map(
    ([name, value]) => ({ name, value })
  );

  const totalIncome = incomeData.reduce((sum, item) => sum + item.value, 0);
  const totalExpense = expenseData.reduce((sum, item) => sum + item.value, 0);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="rounded-lg border border-border bg-card p-3 shadow-lg">
          <p className="font-semibold text-foreground">{data.name}</p>
          <p className="text-sm font-medium" style={{ color: data.payload.fill }}>
            {formatCurrency(data.value)}
          </p>
          <p className="text-xs text-muted-foreground">
            {((data.value / data.payload.total) * 100).toFixed(1)}% dari total
          </p>
        </div>
      );
    }
    return null;
  };

  const renderCustomizedLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
  }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percent < 0.05) return null;

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        className="text-xs font-medium"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  const quarterNames: Record<string, string> = {
    "1": "Q1 (Jan - Mar)",
    "2": "Q2 (Apr - Jun)",
    "3": "Q3 (Jul - Sep)",
    "4": "Q4 (Okt - Des)",
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tahun</label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Kuartal</label>
              <Select value={selectedQuarter} onValueChange={setSelectedQuarter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4].map((q) => (
                    <SelectItem key={q} value={q.toString()}>
                      {quarterNames[q.toString()]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="border-l-4 border-l-income">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Pemasukan {quarterNames[selectedQuarter]}
                </p>
                <p className="text-2xl font-bold text-income">
                  {formatCurrency(totalIncome)}
                </p>
              </div>
              <div className="rounded-full bg-income-light p-3">
                <TrendingUp className="h-5 w-5 text-income" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-expense">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Pengeluaran {quarterNames[selectedQuarter]}
                </p>
                <p className="text-2xl font-bold text-expense">
                  {formatCurrency(totalExpense)}
                </p>
              </div>
              <div className="rounded-full bg-expense-light p-3">
                <TrendingDown className="h-5 w-5 text-expense" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pie Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Income Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-income" />
              Distribusi Pemasukan
            </CardTitle>
          </CardHeader>
          <CardContent>
            {incomeData.length === 0 ? (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <PieChartIcon className="mx-auto mb-4 h-12 w-12 opacity-50" />
                  <p>Tidak ada data pemasukan</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={incomeData.map((d) => ({ ...d, total: totalIncome }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={renderCustomizedLabel}
                    outerRadius={100}
                    dataKey="value"
                  >
                    {incomeData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={INCOME_COLORS[index % INCOME_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Expense Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-expense" />
              Distribusi Pengeluaran
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expenseData.length === 0 ? (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <PieChartIcon className="mx-auto mb-4 h-12 w-12 opacity-50" />
                  <p>Tidak ada data pengeluaran</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={expenseData.map((d) => ({ ...d, total: totalExpense }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={renderCustomizedLabel}
                    outerRadius={100}
                    dataKey="value"
                  >
                    {expenseData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={EXPENSE_COLORS[index % EXPENSE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Detail Pemasukan</CardTitle>
          </CardHeader>
          <CardContent>
            {incomeData.length === 0 ? (
              <p className="text-muted-foreground">Tidak ada data</p>
            ) : (
              <div className="space-y-3">
                {incomeData
                  .sort((a, b) => b.value - a.value)
                  .map((item, index) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="h-3 w-3 rounded-full"
                          style={{
                            backgroundColor:
                              INCOME_COLORS[index % INCOME_COLORS.length],
                          }}
                        />
                        <span className="text-sm">{item.name}</span>
                      </div>
                      <span className="font-medium text-income">
                        {formatCurrency(item.value)}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Detail Pengeluaran</CardTitle>
          </CardHeader>
          <CardContent>
            {expenseData.length === 0 ? (
              <p className="text-muted-foreground">Tidak ada data</p>
            ) : (
              <div className="space-y-3">
                {expenseData
                  .sort((a, b) => b.value - a.value)
                  .map((item, index) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="h-3 w-3 rounded-full"
                          style={{
                            backgroundColor:
                              EXPENSE_COLORS[index % EXPENSE_COLORS.length],
                          }}
                        />
                        <span className="text-sm">{item.name}</span>
                      </div>
                      <span className="font-medium text-expense">
                        {formatCurrency(item.value)}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
