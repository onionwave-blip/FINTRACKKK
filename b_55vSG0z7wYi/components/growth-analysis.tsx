"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFinance } from "@/lib/finance-context";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { format, parseISO, startOfMonth, eachMonthOfInterval } from "date-fns";
import { id as localeID } from "date-fns/locale";
import { TrendingUp, TrendingDown, BarChart3 } from "lucide-react";

export function GrowthAnalysis() {
  const { transactions } = useFinance();

  // Calculate monthly net worth growth
  const getMonthlyGrowthData = () => {
    if (transactions.length === 0) return [];

    const sortedTransactions = [...transactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const firstDate = parseISO(sortedTransactions[0].date);
    const lastDate = parseISO(
      sortedTransactions[sortedTransactions.length - 1].date
    );

    const months = eachMonthOfInterval({
      start: startOfMonth(firstDate),
      end: startOfMonth(lastDate),
    });

    let cumulativeBalance = 0;
    const monthlyData = months.map((month) => {
      const monthStr = format(month, "yyyy-MM");
      const monthTransactions = transactions.filter(
        (t) => format(parseISO(t.date), "yyyy-MM") === monthStr
      );

      const monthIncome = monthTransactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

      const monthExpense = monthTransactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

      cumulativeBalance += monthIncome - monthExpense;

      return {
        month: format(month, "MMM yyyy", { locale: localeID }),
        income: monthIncome,
        expense: monthExpense,
        netWorth: cumulativeBalance,
        change: monthIncome - monthExpense,
      };
    });

    return monthlyData;
  };

  const monthlyData = getMonthlyGrowthData();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
      notation: "compact",
    }).format(value);
  };

  const formatCurrencyFull = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Calculate growth stats
  const currentNetWorth =
    monthlyData.length > 0 ? monthlyData[monthlyData.length - 1].netWorth : 0;
  const previousNetWorth =
    monthlyData.length > 1
      ? monthlyData[monthlyData.length - 2].netWorth
      : currentNetWorth;
  const growthPercentage =
    previousNetWorth !== 0
      ? ((currentNetWorth - previousNetWorth) / Math.abs(previousNetWorth)) *
        100
      : 0;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-card p-3 shadow-lg">
          <p className="font-semibold text-foreground">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p
              key={index}
              style={{ color: entry.color }}
              className="text-sm font-medium"
            >
              {entry.name}: {formatCurrencyFull(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Kekayaan Bersih Saat Ini
                </p>
                <p
                  className={`text-2xl font-bold ${currentNetWorth >= 0 ? "text-income" : "text-expense"}`}
                >
                  {formatCurrencyFull(currentNetWorth)}
                </p>
              </div>
              <div className="rounded-full bg-muted p-3">
                <BarChart3 className="h-5 w-5 text-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Pertumbuhan Bulan Ini
                </p>
                <p
                  className={`text-2xl font-bold ${growthPercentage >= 0 ? "text-income" : "text-expense"}`}
                >
                  {growthPercentage >= 0 ? "+" : ""}
                  {growthPercentage.toFixed(1)}%
                </p>
              </div>
              <div
                className={`rounded-full p-3 ${growthPercentage >= 0 ? "bg-income-light" : "bg-expense-light"}`}
              >
                {growthPercentage >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-income" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-expense" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Perubahan</p>
                <p
                  className={`text-2xl font-bold ${currentNetWorth - previousNetWorth >= 0 ? "text-income" : "text-expense"}`}
                >
                  {currentNetWorth - previousNetWorth >= 0 ? "+" : ""}
                  {formatCurrencyFull(currentNetWorth - previousNetWorth)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Net Worth Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Tren Kekayaan Bersih</CardTitle>
        </CardHeader>
        <CardContent>
          {monthlyData.length === 0 ? (
            <div className="flex h-[400px] items-center justify-center text-muted-foreground">
              <div className="text-center">
                <BarChart3 className="mx-auto mb-4 h-12 w-12 opacity-50" />
                <p>Belum ada data untuk ditampilkan</p>
                <p className="text-sm">
                  Tambahkan transaksi untuk melihat analisis pertumbuhan
                </p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorNetWorth" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="oklch(0.65 0.18 145)"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="oklch(0.65 0.18 145)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  tickLine={{ stroke: "var(--border)" }}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  tickLine={{ stroke: "var(--border)" }}
                  tickFormatter={formatCurrency}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="netWorth"
                  name="Kekayaan Bersih"
                  stroke="oklch(0.65 0.18 145)"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorNetWorth)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Monthly Income vs Expense */}
      <Card>
        <CardHeader>
          <CardTitle>Pemasukan vs Pengeluaran Bulanan</CardTitle>
        </CardHeader>
        <CardContent>
          {monthlyData.length === 0 ? (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              <p>Belum ada data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  tickFormatter={formatCurrency}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="income"
                  name="Pemasukan"
                  stroke="oklch(0.65 0.18 145)"
                  strokeWidth={2}
                  dot={{ fill: "oklch(0.65 0.18 145)" }}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  name="Pengeluaran"
                  stroke="oklch(0.55 0.22 25)"
                  strokeWidth={2}
                  dot={{ fill: "oklch(0.55 0.22 25)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
