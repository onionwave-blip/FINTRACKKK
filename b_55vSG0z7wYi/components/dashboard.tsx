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
import {
  useFinance,
  incomeCategories,
  expenseCategories,
  type TransactionType,
} from "@/lib/finance-context";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  Trash2,
  Filter,
  Upload,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { format, parseISO } from "date-fns";
import { id as localeID } from "date-fns/locale";

export function Dashboard() {
  const { transactions, addTransaction, addBulkTransactions, deleteTransaction } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<TransactionType>("income");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [csvDialogOpen, setCsvDialogOpen] = useState(false);
  const [csvImportMode, setCsvImportMode] = useState<"append" | "replace">("append");
  const [csvPreview, setCsvPreview] = useState<{ count: number; income: number; expense: number } | null>(null);
  const [parsedTransactions, setParsedTransactions] = useState<Omit<import("@/lib/finance-context").Transaction, "id">[]>([]);

  const parseAmount = (value: string): number => {
    // Remove "Rp" prefix and commas, then parse as number
    const cleaned = value.replace(/Rp/gi, "").replace(/,/g, "").trim();
    return parseFloat(cleaned) || 0;
  };

  const parseCSV = (content: string) => {
    const lines = content.split("\n");
    const transactions: Omit<import("@/lib/finance-context").Transaction, "id">[] = [];

    // Month name mapping
    const monthMap: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    };

    // Detect year from file (look for year in header rows)
    let currentYear = new Date().getFullYear();
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const yearMatch = lines[i].match(/,(\d{4}),/);
      if (yearMatch) {
        currentYear = parseInt(yearMatch[1]);
        break;
      }
    }

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Parse CSV line (handle quoted values)
      const values: string[] = [];
      let current = "";
      let inQuotes = false;
      
      for (const char of line) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          values.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      values.push(current.trim());

      // Column indices: 1=Date, 2=Category, 6=Debit(Income), 7=Credit(Expense)
      const dateStr = values[1] || "";
      const category = values[2] || "";
      const debitStr = values[6] || "";
      const creditStr = values[7] || "";

      // Skip header rows like "JAN", "FEBRUARY", "MARCH", "APR", etc.
      const monthHeaders = ["jan", "january", "feb", "february", "mar", "march", "apr", "april", "may", "jun", "june", "jul", "july", "aug", "august", "sep", "september", "oct", "october", "nov", "november", "dec", "december"];
      if (monthHeaders.includes(dateStr.toLowerCase())) continue;

      // Skip rows without valid date format (must have number-month pattern like "1-Jan")
      const dateMatch = dateStr.match(/^(\d{1,2})-(\w{3})$/i);
      if (!dateMatch) continue;

      const day = parseInt(dateMatch[1]);
      const monthStr = dateMatch[2].toLowerCase();
      const month = monthMap[monthStr];

      if (month === undefined || day < 1 || day > 31) continue;

      // Create date
      const parsedDate = new Date(currentYear, month, day);
      if (isNaN(parsedDate.getTime())) continue;

      const formattedDate = format(parsedDate, "yyyy-MM-dd");
      const debit = parseAmount(debitStr);
      const credit = parseAmount(creditStr);

      // Skip rows without any transaction amount
      if (debit === 0 && credit === 0) continue;

      // Skip "Nabung" category as it's internal transfer
      if (category.toLowerCase() === "nabung") continue;

      if (debit > 0) {
        transactions.push({
          date: formattedDate,
          category: category || "Lainnya",
          amount: debit,
          note: "",
          type: "income",
        });
      }

      if (credit > 0) {
        transactions.push({
          date: formattedDate,
          category: category || "Lainnya",
          amount: credit,
          note: "",
          type: "expense",
        });
      }
    }

    return transactions;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const parsed = parseCSV(content);
      
      const income = parsed.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
      const expense = parsed.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
      
      setParsedTransactions(parsed);
      setCsvPreview({ count: parsed.length, income, expense });
    };
    reader.readAsText(file);
  };

  const handleCsvImport = () => {
    if (parsedTransactions.length > 0) {
      addBulkTransactions(parsedTransactions, csvImportMode === "replace");
      setCsvDialogOpen(false);
      setCsvPreview(null);
      setParsedTransactions([]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !amount) return;

    addTransaction({
      date,
      category,
      amount: parseFloat(amount),
      note,
      type: formType,
    });

    setDate(format(new Date(), "yyyy-MM-dd"));
    setCategory("");
    setAmount("");
    setNote("");
    setShowForm(false);
  };

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  const filteredTransactions = transactions.filter((t) => {
    if (filterType !== "all" && t.type !== filterType) return false;
    if (filterCategory !== "all" && t.category !== filterCategory) return false;
    return true;
  });

  const allCategories = [...incomeCategories, ...expenseCategories].filter(
    (v, i, a) => a.indexOf(v) === i
  );

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-l-4 border-l-income">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Pemasukan</p>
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
                  Total Pengeluaran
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

        <Card className="border-l-4 border-l-primary">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Balance</p>
                <p
                  className={`text-2xl font-bold ${balance >= 0 ? "text-income" : "text-expense"}`}
                >
                  {formatCurrency(balance)}
                </p>
              </div>
              <div className="rounded-full bg-muted p-3">
                <Wallet className="h-5 w-5 text-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Transaction Button & Form */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Tambah Transaksi</CardTitle>
          <div className="flex gap-2">
            <Dialog open={csvDialogOpen} onOpenChange={setCsvDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Upload className="mr-2 h-4 w-4" />
                  Upload CSV
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload CSV</DialogTitle>
                  <DialogDescription>
                    Upload file CSV dengan format: Kolom 2 = Date, Kolom 3 = Category, Kolom 7 = Debit (Income), Kolom 8 = Credit (Expense).{" "}
                    <a 
                      href="/contoh-transaksi.csv" 
                      download 
                      className="text-primary underline hover:no-underline"
                    >
                      Download contoh file CSV
                    </a>
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                  />
                  
                  {csvPreview && (
                    <div className="rounded-lg border border-border p-4 space-y-2">
                      <p className="font-medium">Preview:</p>
                      <p className="text-sm text-muted-foreground">
                        Total transaksi: <span className="font-medium text-foreground">{csvPreview.count}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Total Pemasukan: <span className="font-medium text-income">{formatCurrency(csvPreview.income)}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Total Pengeluaran: <span className="font-medium text-expense">{formatCurrency(csvPreview.expense)}</span>
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Mode Import:</Label>
                    <RadioGroup value={csvImportMode} onValueChange={(v) => setCsvImportMode(v as "append" | "replace")}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="append" id="append" />
                        <Label htmlFor="append" className="font-normal">Tambahkan ke data yang ada (Append)</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="replace" id="replace" />
                        <Label htmlFor="replace" className="font-normal">Ganti semua data lama (Replace)</Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <Button 
                    onClick={handleCsvImport} 
                    disabled={!csvPreview || csvPreview.count === 0}
                    className="w-full"
                  >
                    Import {csvPreview?.count || 0} Transaksi
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Button
              onClick={() => setShowForm(!showForm)}
              variant={showForm ? "outline" : "default"}
              size="sm"
            >
              <Plus className="mr-2 h-4 w-4" />
              {showForm ? "Tutup" : "Transaksi Baru"}
            </Button>
          </div>
        </CardHeader>
        {showForm && (
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Transaction Type Toggle */}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={formType === "income" ? "default" : "outline"}
                  onClick={() => {
                    setFormType("income");
                    setCategory("");
                  }}
                  className={
                    formType === "income"
                      ? "bg-income hover:bg-income/90 text-white"
                      : ""
                  }
                >
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Pemasukan
                </Button>
                <Button
                  type="button"
                  variant={formType === "expense" ? "default" : "outline"}
                  onClick={() => {
                    setFormType("expense");
                    setCategory("");
                  }}
                  className={
                    formType === "expense"
                      ? "bg-expense hover:bg-expense/90 text-white"
                      : ""
                  }
                >
                  <TrendingDown className="mr-2 h-4 w-4" />
                  Pengeluaran
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tanggal</label>
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Kategori</label>
                  <Select value={category} onValueChange={setCategory} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {(formType === "income"
                        ? incomeCategories
                        : expenseCategories
                      ).map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Jumlah (Rp)</label>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Catatan</label>
                  <Input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Catatan opsional..."
                  />
                </div>
              </div>

              <Button
                type="submit"
                className={
                  formType === "income"
                    ? "bg-income hover:bg-income/90 text-white"
                    : "bg-expense hover:bg-expense/90 text-white"
                }
              >
                Simpan Transaksi
              </Button>
            </form>
          </CardContent>
        )}
      </Card>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Riwayat Transaksi</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Select
                value={filterType}
                onValueChange={(v) =>
                  setFilterType(v as "all" | TransactionType)
                }
              >
                <SelectTrigger className="w-[140px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Tipe</SelectItem>
                  <SelectItem value="income">Pemasukan</SelectItem>
                  <SelectItem value="expense">Pengeluaran</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Kategori</SelectItem>
                  {allCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredTransactions.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <Wallet className="mx-auto mb-4 h-12 w-12 opacity-50" />
              <p>Belum ada transaksi</p>
              <p className="text-sm">
                Mulai catat keuangan Anda dengan menambah transaksi baru
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTransactions.slice(0, 20).map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`rounded-full p-2 ${
                        transaction.type === "income"
                          ? "bg-income-light"
                          : "bg-expense-light"
                      }`}
                    >
                      {transaction.type === "income" ? (
                        <TrendingUp className="h-4 w-4 text-income" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-expense" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{transaction.category}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(parseISO(transaction.date), "dd MMM yyyy", {
                          locale: localeID,
                        })}
                        {transaction.note && ` • ${transaction.note}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <p
                      className={`font-semibold ${
                        transaction.type === "income"
                          ? "text-income"
                          : "text-expense"
                      }`}
                    >
                      {transaction.type === "income" ? "+" : "-"}
                      {formatCurrency(transaction.amount)}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteTransaction(transaction.id)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
