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
import { parseISO, getYear } from "date-fns";
import {
  FileText,
  TrendingUp,
  TrendingDown,
  Wallet,
  PieChart as PieChartIcon,
} from "lucide-react";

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

const COMPARISON_COLORS = [
  "oklch(0.65 0.18 145)", // Income - Green
  "oklch(0.55 0.22 25)", // Expense - Red
];

export function AnnualSummary() {
  const { transactions } = useFinance();
  const currentYear = new Date().getFullYear();

  const [selectedYear, setSelectedYear] = useState(currentYear.toString());

  // Get available years from transactions
  const years = [
    ...new Set(transactions.map((t) => getYear(parseISO(t.date)))),
  ].sort((a, b) => b - a);

  if (years.length === 0) years.push(currentYear);

  // Filter transactions by year
  const yearTransactions = transactions.filter(
    (t) => getYear(parseISO(t.date)) === parseInt(selectedYear)
  );

  // Calculate totals
  const totalIncome = yearTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = yearTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const finalAmount = totalIncome - totalExpense;

  // Calculate category totals for income
  const incomeByCategory = yearTransactions
    .filter((t) => t.type === "income")
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      },
      {} as Record<string, number>
    );

  const incomeData = Object.entries(incomeByCategory).map(([name, value]) => ({
    name,
    value,
  }));

  // Calculate category totals for expenses
  const expenseByCategory = yearTransactions
    .filter((t) => t.type === "expense")
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      },
      {} as Record<string, number>
    );

  const expenseData = Object.entries(expenseByCategory).map(
    ([name, value]) => ({
      name,
      value,
    })
  );

  // Comparison data
  const comparisonData = [
    { name: "Pemasukan", value: totalIncome },
    { name: "Pengeluaran", value: totalExpense },
  ];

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
          <p
            className="text-sm font-medium"
            style={{ color: data.payload.fill }}
          >
            {formatCurrency(data.value)}
          </p>
          {data.payload.total && (
            <p className="text-xs text-muted-foreground">
              {((data.value / data.payload.total) * 100).toFixed(1)}% dari total
            </p>
          )}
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

  const renderComparisonLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
    name,
  }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = outerRadius + 30;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="var(--foreground)"
        textAnchor={x > cx ? "start" : "end"}
        dominantBaseline="central"
        className="text-sm font-medium"
      >
        {`${name}: ${(percent * 100).toFixed(1)}%`}
      </text>
    );
  };

  return (
    <div className="space-y-6">
      {/* Year Selector */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <FileText className="h-6 w-6 text-primary" />
            <div className="space-y-1">
              <label className="text-sm font-medium">
                Ringkasan Keuangan Tahunan
              </label>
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
          </div>
        </CardContent>
      </Card>

      {/* Final Amount Card */}
      <Card className="border-2 border-primary bg-gradient-to-br from-card to-muted/30">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary">
              <Wallet className="h-8 w-8 text-primary-foreground" />
            </div>
            <p className="text-lg text-muted-foreground">
              Balance Akhir Tahun {selectedYear}
            </p>
            <p
              className={`text-4xl font-bold ${
                finalAmount >= 0 ? "text-income" : "text-expense"
              }`}
            >
              {formatCurrency(finalAmount)}
            </p>
            <div className="mt-4 flex justify-center gap-8">
              <div>
                <p className="text-sm text-muted-foreground">Total Pemasukan</p>
                <p className="text-lg font-semibold text-income">
                  {formatCurrency(totalIncome)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Pengeluaran
                </p>
                <p className="text-lg font-semibold text-expense">
                  {formatCurrency(totalExpense)}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Comparison Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChartIcon className="h-5 w-5" />
            Perbandingan Pemasukan vs Pengeluaran
          </CardTitle>
        </CardHeader>
        <CardContent>
          {totalIncome === 0 && totalExpense === 0 ? (
            <div className="flex h-[350px] items-center justify-center text-muted-foreground">
              <div className="text-center">
                <PieChartIcon className="mx-auto mb-4 h-12 w-12 opacity-50" />
                <p>Tidak ada data untuk ditampilkan</p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={comparisonData}
                  cx="50%"
                  cy="50%"
                  labelLine={true}
                  label={renderComparisonLabel}
                  outerRadius={120}
                  innerRadius={60}
                  dataKey="value"
                >
                  {comparisonData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COMPARISON_COLORS[index]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Category Pie Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Income by Category */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-income" />
              Pemasukan per Kategori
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

        {/* Expense by Category */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-expense" />
              Pengeluaran per Kategori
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
                    data={expenseData.map((d) => ({
                      ...d,
                      total: totalExpense,
                    }))}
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

      {/* Category Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Detail Pemasukan Setahun</CardTitle>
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
                      <div className="text-right">
                        <span className="font-medium text-income">
                          {formatCurrency(item.value)}
                        </span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({((item.value / totalIncome) * 100).toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Detail Pengeluaran Setahun</CardTitle>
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
                      <div className="text-right">
                        <span className="font-medium text-expense">
                          {formatCurrency(item.value)}
                        </span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({((item.value / totalExpense) * 100).toFixed(1)}%)
                        </span>
                      </div>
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
