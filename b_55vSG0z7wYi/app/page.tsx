"use client";

import { useState } from "react";
import { FinanceProvider } from "@/lib/finance-context";
import { Navigation } from "@/components/navigation";
import { Dashboard } from "@/components/dashboard";
import { GrowthAnalysis } from "@/components/growth-analysis";
import { QuarterReport } from "@/components/quarter-report";
import { BudgetTracker } from "@/components/budget-tracker";
import { AnnualSummary } from "@/components/annual-summary";

export default function FinanceTrackerApp() {
  const [activeTab, setActiveTab] = useState("dashboard");

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard />;
      case "growth":
        return <GrowthAnalysis />;
      case "quarter":
        return <QuarterReport />;
      case "budget":
        return <BudgetTracker />;
      case "annual":
        return <AnnualSummary />;
      default:
        return <Dashboard />;
    }
  };

  const getPageTitle = () => {
    switch (activeTab) {
      case "dashboard":
        return "Dashboard Cashflows";
      case "growth":
        return "Analisis Pertumbuhan";
      case "quarter":
        return "Laporan Kuartal";
      case "budget":
        return "Budget Bulanan";
      case "annual":
        return "Ringkasan Tahunan";
      default:
        return "Dashboard";
    }
  };

  return (
    <FinanceProvider>
      <div className="min-h-screen bg-background">
        <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Main Content */}
        <main className="lg:ml-64 pt-16 lg:pt-0">
          <div className="container mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">
            <header className="mb-6 lg:mb-8">
              <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
                {getPageTitle()}
              </h1>
              <p className="mt-1 text-muted-foreground">
                {activeTab === "dashboard" &&
                  "Kelola pemasukan dan pengeluaran Anda"}
                {activeTab === "growth" &&
                  "Pantau pertumbuhan kekayaan bersih Anda"}
                {activeTab === "quarter" &&
                  "Analisis keuangan per kuartal"}
                {activeTab === "budget" &&
                  "Atur dan pantau budget bulanan Anda"}
                {activeTab === "annual" &&
                  "Ringkasan lengkap keuangan tahunan"}
              </p>
            </header>

            {renderContent()}
          </div>
        </main>
      </div>
    </FinanceProvider>
  );
}
