"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";

export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  date: string;
  category: string;
  amount: number;
  note: string;
  type: TransactionType;
}

export interface Budget {
  month: string; // Format: YYYY-MM
  incomeTarget: number;
  expenseTarget: number;
}

interface FinanceContextType {
  transactions: Transaction[];
  budgets: Budget[];
  addTransaction: (transaction: Omit<Transaction, "id">) => void;
  addBulkTransactions: (transactions: Omit<Transaction, "id">[], replace?: boolean) => void;
  deleteTransaction: (id: string) => void;
  setBudget: (budget: Budget) => void;
  incomeCategories: string[];
  expenseCategories: string[];
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const incomeCategories = [
  "Uang saku",
  "Gapok",
  "Uang makan",
  "Lembur",
  "Investasi",
  "Jajan dari ibu",
  "Lainnya",
];

export const expenseCategories = [
  "FNB",
  "Bensin",
  "Laundry",
  "Pacaran",
  "DLL",
  "Entertainment",
  "Rumah tangga",
  "Lainnya",
];

const TRANSACTIONS_KEY = "finance_transactions";
const BUDGETS_KEY = "finance_budgets";

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load data from localStorage on mount
  useEffect(() => {
    const savedTransactions = localStorage.getItem(TRANSACTIONS_KEY);
    const savedBudgets = localStorage.getItem(BUDGETS_KEY);

    if (savedTransactions) {
      setTransactions(JSON.parse(savedTransactions));
    }
    if (savedBudgets) {
      setBudgets(JSON.parse(savedBudgets));
    }
    setIsLoaded(true);
  }, []);

  // Save transactions to localStorage when changed
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
    }
  }, [transactions, isLoaded]);

  // Save budgets to localStorage when changed
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(BUDGETS_KEY, JSON.stringify(budgets));
    }
  }, [budgets, isLoaded]);

  const addTransaction = (transaction: Omit<Transaction, "id">) => {
    const newTransaction: Transaction = {
      ...transaction,
      id: crypto.randomUUID(),
    };
    setTransactions((prev) => [newTransaction, ...prev]);
  };

  const addBulkTransactions = (transactions: Omit<Transaction, "id">[], replace = false) => {
    const newTransactions: Transaction[] = transactions.map((t) => ({
      ...t,
      id: crypto.randomUUID(),
    }));
    if (replace) {
      setTransactions(newTransactions);
    } else {
      setTransactions((prev) => [...newTransactions, ...prev]);
    }
  };

  const deleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const setBudget = (budget: Budget) => {
    setBudgets((prev) => {
      const existingIndex = prev.findIndex((b) => b.month === budget.month);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = budget;
        return updated;
      }
      return [...prev, budget];
    });
  };

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        budgets,
        addTransaction,
        addBulkTransactions,
        deleteTransaction,
        setBudget,
        incomeCategories,
        expenseCategories,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (context === undefined) {
    throw new Error("useFinance must be used within a FinanceProvider");
  }
  return context;
}
