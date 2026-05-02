"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFinance } from "@/lib/finance-context";
import { format, parseISO } from "date-fns";
import { id as localeID } from "date-fns/locale";
import { Target, TrendingUp, TrendingDown, Save, AlertCircle, CheckCircle, Shield, Lightbulb, PiggyBank, AlertTriangle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { subMonths, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";

export function BudgetTracker() {
  const { transactions, budgets, setBudget } = useFinance();
  const currentDate = new Date();
  const currentMonth = format(currentDate, "yyyy-MM");

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [incomeTarget, setIncomeTarget] = useState("");
  const [expenseTarget, setExpenseTarget] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Get available months from transactions and current month
  const months = [
    ...new Set([
      currentMonth,
      ...transactions.map((t) => format(parseISO(t.date), "yyyy-MM")),
    ]),
  ].sort((a, b) => b.localeCompare(a));

  // Get current budget
  const currentBudget = budgets.find((b) => b.month === selectedMonth);

  // Calculate actual income and expense for selected month
  const monthTransactions = transactions.filter(
    (t) => format(parseISO(t.date), "yyyy-MM") === selectedMonth
  );

  const actualIncome = monthTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const actualExpense = monthTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  // Calculate Saving Ratio
  const savingRatio = actualIncome > 0 
    ? ((actualIncome - actualExpense) / actualIncome) * 100 
    : 0;

  const getSavingRatioStatus = (ratio: number) => {
    if (ratio >= 20) return { label: "Healthy", color: "bg-income text-income-foreground" };
    if (ratio >= 10) return { label: "Fair", color: "bg-yellow-500 text-white" };
    return { label: "Needs Attention", color: "bg-expense text-expense-foreground" };
  };

  // Calculate average expenses for last 3 months (for forecasting)
  const getLastNMonthsExpenses = (n: number) => {
    const results: { month: string; total: number; byCategory: Record<string, number> }[] = [];
    const selectedDate = parseISO(`${selectedMonth}-01`);
    
    for (let i = 1; i <= n; i++) {
      const targetDate = subMonths(selectedDate, i);
      const monthStart = startOfMonth(targetDate);
      const monthEnd = endOfMonth(targetDate);
      const monthKey = format(targetDate, "yyyy-MM");
      
      const monthTxns = transactions.filter((t) => {
        const txnDate = parseISO(t.date);
        return t.type === "expense" && isWithinInterval(txnDate, { start: monthStart, end: monthEnd });
      });
      
      const total = monthTxns.reduce((sum, t) => sum + t.amount, 0);
      const byCategory: Record<string, number> = {};
      monthTxns.forEach((t) => {
        byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
      });
      
      results.push({ month: monthKey, total, byCategory });
    }
    
    return results;
  };

  const last3MonthsData = getLastNMonthsExpenses(3);
  const avgExpenseLast3Months = last3MonthsData.length > 0 
    ? last3MonthsData.reduce((sum, m) => sum + m.total, 0) / last3MonthsData.length 
    : 0;

  // Get average by category for last 3 months
  const getAvgCategoryExpense = (category: string) => {
    const categoryTotals = last3MonthsData.map((m) => m.byCategory[category] || 0);
    return categoryTotals.length > 0 
      ? categoryTotals.reduce((sum, v) => sum + v, 0) / categoryTotals.length 
      : 0;
  };

  // Current month category expenses
  const getCurrentMonthCategoryExpense = (category: string) => {
    return monthTransactions
      .filter((t) => t.type === "expense" && t.category === category)
      .reduce((sum, t) => sum + t.amount, 0);
  };

  // Smart Warnings for FNB and Entertainment
  const fnbAvg = getAvgCategoryExpense("FNB");
  const fnbCurrent = getCurrentMonthCategoryExpense("FNB");
  const entertainmentAvg = getAvgCategoryExpense("Entertainment");
  const entertainmentCurrent = getCurrentMonthCategoryExpense("Entertainment");

  const warnings: { category: string; current: number; avg: number }[] = [];
  if (fnbAvg > 0 && fnbCurrent > fnbAvg) {
    warnings.push({ category: "FNB", current: fnbCurrent, avg: fnbAvg });
  }
  if (entertainmentAvg > 0 && entertainmentCurrent > entertainmentAvg) {
    warnings.push({ category: "Entertainment", current: entertainmentCurrent, avg: entertainmentAvg });
  }

  // Emergency Fund Calculation (6x average monthly expense)
  const allMonthsExpenses = transactions.reduce((acc, t) => {
    if (t.type === "expense") {
      const month = format(parseISO(t.date), "yyyy-MM");
      acc[month] = (acc[month] || 0) + t.amount;
    }
    return acc;
  }, {} as Record<string, number>);

  const monthlyExpenseValues = Object.values(allMonthsExpenses);
  const overallAvgMonthlyExpense = monthlyExpenseValues.length > 0
    ? monthlyExpenseValues.reduce((sum, v) => sum + v, 0) / monthlyExpenseValues.length
    : 0;

  const emergencyFundTarget = overallAvgMonthlyExpense * 6;

  // Calculate total balance (all time income - expense)
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const currentBalance = totalIncome - totalExpense;

  const emergencyFundProgress = emergencyFundTarget > 0 
    ? Math.min((currentBalance / emergencyFundTarget) * 100, 100) 
    : 0;

  const handleSaveBudget = () => {
    if (!incomeTarget && !expenseTarget) return;

    setBudget({
      month: selectedMonth,
      incomeTarget: parseFloat(incomeTarget) || currentBudget?.incomeTarget || 0,
      expenseTarget: parseFloat(expenseTarget) || currentBudget?.expenseTarget || 0,
    });

    setIncomeTarget("");
    setExpenseTarget("");
    setShowForm(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const getProgressColor = (actual: number, target: number, type: "income" | "expense") => {
    if (target === 0) return "bg-muted";
    const percentage = (actual / target) * 100;
    
    if (type === "income") {
      if (percentage >= 100) return "bg-income";
      if (percentage >= 75) return "bg-income/80";
      if (percentage >= 50) return "bg-income/60";
      return "bg-income/40";
    } else {
      if (percentage >= 100) return "bg-expense";
      if (percentage >= 75) return "bg-expense/80";
      if (percentage >= 50) return "bg-expense/60";
      return "bg-expense/40";
    }
  };

  const getStatusIcon = (actual: number, target: number, type: "income" | "expense") => {
    if (target === 0) return null;
    const percentage = (actual / target) * 100;
    
    if (type === "income") {
      return percentage >= 100 ? (
        <CheckCircle className="h-5 w-5 text-income" />
      ) : (
        <AlertCircle className="h-5 w-5 text-muted-foreground" />
      );
    } else {
      return percentage > 100 ? (
        <AlertCircle className="h-5 w-5 text-expense" />
      ) : (
        <CheckCircle className="h-5 w-5 text-income" />
      );
    }
  };

  const getStatusText = (actual: number, target: number, type: "income" | "expense") => {
    if (target === 0) return "Belum ada target";
    const percentage = (actual / target) * 100;
    const diff = Math.abs(target - actual);
    
    if (type === "income") {
      if (percentage >= 100) {
        return `Target tercapai! Lebih ${formatCurrency(actual - target)}`;
      }
      return `Kurang ${formatCurrency(diff)} untuk mencapai target`;
    } else {
      if (percentage > 100) {
        return `Melebihi budget ${formatCurrency(actual - target)}`;
      }
      return `Sisa budget ${formatCurrency(target - actual)}`;
    }
  };

  return (
    <div className="space-y-6">
      {/* Month Selector */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Pilih Bulan</label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month} value={month}>
                      {format(parseISO(`${month}-01`), "MMMM yyyy", {
                        locale: localeID,
                      })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={() => {
                setShowForm(!showForm);
                if (currentBudget) {
                  setIncomeTarget(currentBudget.incomeTarget.toString());
                  setExpenseTarget(currentBudget.expenseTarget.toString());
                }
              }}
              variant={showForm ? "outline" : "default"}
            >
              <Target className="mr-2 h-4 w-4" />
              {showForm ? "Tutup" : "Atur Budget"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Budget Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>
              Atur Budget untuk{" "}
              {format(parseISO(`${selectedMonth}-01`), "MMMM yyyy", {
                locale: localeID,
              })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-income" />
                  Target Pemasukan (Rp)
                </label>
                <Input
                  type="number"
                  value={incomeTarget}
                  onChange={(e) => setIncomeTarget(e.target.value)}
                  placeholder={currentBudget?.incomeTarget.toString() || "0"}
                  min="0"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-expense" />
                  Batas Pengeluaran (Rp)
                </label>
                <Input
                  type="number"
                  value={expenseTarget}
                  onChange={(e) => setExpenseTarget(e.target.value)}
                  placeholder={currentBudget?.expenseTarget.toString() || "0"}
                  min="0"
                />
              </div>
            </div>

            <Button onClick={handleSaveBudget} className="mt-4 bg-primary">
              <Save className="mr-2 h-4 w-4" />
              Simpan Budget
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Progress Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Income Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-income" />
                Target Pemasukan
              </span>
              {getStatusIcon(actualIncome, currentBudget?.incomeTarget || 0, "income")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Realisasi</p>
                <p className="text-3xl font-bold text-income">
                  {formatCurrency(actualIncome)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Target</p>
                <p className="text-xl font-semibold">
                  {formatCurrency(currentBudget?.incomeTarget || 0)}
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="h-4 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full transition-all duration-500 ${getProgressColor(
                    actualIncome,
                    currentBudget?.incomeTarget || 0,
                    "income"
                  )}`}
                  style={{
                    width: `${Math.min(
                      (actualIncome / (currentBudget?.incomeTarget || 1)) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {currentBudget?.incomeTarget
                    ? `${((actualIncome / currentBudget.incomeTarget) * 100).toFixed(1)}%`
                    : "0%"}
                </span>
                <span className="text-muted-foreground">
                  {getStatusText(actualIncome, currentBudget?.incomeTarget || 0, "income")}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Expense Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-expense" />
                Batas Pengeluaran
              </span>
              {getStatusIcon(actualExpense, currentBudget?.expenseTarget || 0, "expense")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Realisasi</p>
                <p className="text-3xl font-bold text-expense">
                  {formatCurrency(actualExpense)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Batas</p>
                <p className="text-xl font-semibold">
                  {formatCurrency(currentBudget?.expenseTarget || 0)}
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="h-4 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full transition-all duration-500 ${getProgressColor(
                    actualExpense,
                    currentBudget?.expenseTarget || 0,
                    "expense"
                  )}`}
                  style={{
                    width: `${Math.min(
                      (actualExpense / (currentBudget?.expenseTarget || 1)) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {currentBudget?.expenseTarget
                    ? `${((actualExpense / currentBudget.expenseTarget) * 100).toFixed(1)}%`
                    : "0%"}
                </span>
                <span
                  className={
                    actualExpense > (currentBudget?.expenseTarget || 0)
                      ? "text-expense"
                      : "text-muted-foreground"
                  }
                >
                  {getStatusText(actualExpense, currentBudget?.expenseTarget || 0, "expense")}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary with Saving Ratio */}
      <Card>
        <CardHeader>
          <CardTitle>Ringkasan Bulan Ini</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg bg-income-light p-4">
              <p className="text-sm text-muted-foreground">Total Pemasukan</p>
              <p className="text-xl font-bold text-income">
                {formatCurrency(actualIncome)}
              </p>
            </div>
            <div className="rounded-lg bg-expense-light p-4">
              <p className="text-sm text-muted-foreground">Total Pengeluaran</p>
              <p className="text-xl font-bold text-expense">
                {formatCurrency(actualExpense)}
              </p>
            </div>
            <div className="rounded-lg bg-muted p-4">
              <p className="text-sm text-muted-foreground">Balance Bulan Ini</p>
              <p
                className={`text-xl font-bold ${
                  actualIncome - actualExpense >= 0 ? "text-income" : "text-expense"
                }`}
              >
                {formatCurrency(actualIncome - actualExpense)}
              </p>
            </div>
            {/* Saving Ratio Card */}
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Saving Ratio</p>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <p className={`text-xl font-bold ${savingRatio >= 0 ? "text-foreground" : "text-expense"}`}>
                  {savingRatio.toFixed(1)}%
                </p>
                <Badge className={getSavingRatioStatus(savingRatio).color}>
                  {getSavingRatioStatus(savingRatio).label}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {savingRatio >= 20 
                  ? "Hebat! Kamu menabung dengan baik." 
                  : savingRatio >= 10 
                    ? "Cukup baik, tapi bisa ditingkatkan."
                    : "Perlu perhatian lebih pada pengeluaran."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Next Month Outlook - Forecasting */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            Next Month Outlook
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">Prediksi Pengeluaran Bulan Depan</p>
              <p className="text-2xl font-bold text-foreground">
                {formatCurrency(avgExpenseLast3Months)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Berdasarkan rata-rata 3 bulan terakhir
              </p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">Saran Target Tabungan</p>
              <p className="text-2xl font-bold text-income">
                {formatCurrency(actualIncome * 0.2)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                20% dari pemasukan bulan ini
              </p>
            </div>
          </div>

          {/* Smart Warnings */}
          {warnings.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                Smart Warnings
              </p>
              {warnings.map((w) => (
                <div 
                  key={w.category} 
                  className="flex items-start gap-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3"
                >
                  <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Pengeluaran {w.category} melebihi rata-rata!
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Saat ini: {formatCurrency(w.current)} | Rata-rata 3 bulan: {formatCurrency(w.avg)} | 
                      Selisih: +{formatCurrency(w.current - w.avg)} ({((w.current - w.avg) / w.avg * 100).toFixed(0)}%)
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {warnings.length === 0 && last3MonthsData.length > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-income/30 bg-income/10 p-3">
              <CheckCircle className="h-5 w-5 text-income shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Pengeluaran terkendali
                </p>
                <p className="text-xs text-muted-foreground">
                  Tidak ada kategori yang melebihi rata-rata 3 bulan terakhir.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Emergency Fund Tracker */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-primary" />
            Emergency Fund Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Current Balance</span>
              <span className="font-medium">{formatCurrency(currentBalance)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Target (6x Avg Monthly Expense)</span>
              <span className="font-medium">{formatCurrency(emergencyFundTarget)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Progress value={emergencyFundProgress} className="h-4" />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {emergencyFundProgress.toFixed(1)}% tercapai
              </span>
              {emergencyFundProgress >= 100 ? (
                <Badge className="bg-income text-income-foreground">Target Tercapai!</Badge>
              ) : (
                <span className="text-muted-foreground">
                  Kurang {formatCurrency(Math.max(0, emergencyFundTarget - currentBalance))}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">
              {emergencyFundProgress >= 100 
                ? "Selamat! Dana darurat kamu sudah mencukupi untuk 6 bulan pengeluaran."
                : emergencyFundProgress >= 50
                  ? "Bagus! Kamu sudah setengah jalan menuju target dana darurat."
                  : "Tips: Sisihkan minimal 10-20% dari pendapatan untuk membangun dana darurat."}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
