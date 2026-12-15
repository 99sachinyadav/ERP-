import React, { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { backendUrl } from "@/App";
import { logo } from "@/assets/assetes";
import FeeLedgerModal, { FeeStatusBadge, printFeeReceipt } from "@/Components/FeeLedgerModal";
import {
  Search,
  RefreshCw,
  LogOut,
  Wallet,
  Users,
  BadgeIndianRupee,
  Calculator,
  CheckCircle2,
  Hourglass,
  Tag,
  CreditCard,
  FileText,
  BarChart3,
  Eye,
  RotateCcw,
  Download,
  Info,
  ChevronRight,
  GraduationCap,
  X,
} from "lucide-react";

const formatINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;
const getAvatarSrc = (avtar) => {
  if (!avtar) return null;
  if (avtar.startsWith("data:") || avtar.startsWith("http")) return avtar;
  return `data:image/*;base64,${avtar}`;
};
const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const AccountsDashboard = () => {
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState("fee-management"); // "fee-management" | "give-discount" | "record-payment" | "payment-records" | "reports"
  const [hasFetched, setHasFetched] = useState(false);
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    totalFee: 0,
    totalDiscount: 0,
    netPayable: 0,
    totalPaid: 0,
    totalRefunded: 0,
    netPaid: 0,
    balanceDue: 0,
    excessPaid: 0,
  });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [filters, setFilters] = useState({
    year: "",
    batch: "",
    section: "",
    status: "ALL",
    search: "",
  });

  // Inline Discount drafts per studentId for Screenshot-1 style table
  const [inlineDiscounts, setInlineDiscounts] = useState({});
  const [bulkDiscountModal, setBulkDiscountModal] = useState(false);
  const [bulkDiscountForm, setBulkDiscountForm] = useState({
    amount: "",
    givenBy: "Admin",
    remark: "",
  });

  // Selected student for Screenshot-2 style Record Payment view
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [paymentSearchQuery, setPaymentSearchQuery] = useState("");
  const [paymentForm, setPaymentForm] = useState({
    paidAt: new Date().toISOString().split("T")[0],
    paymentMode: "UPI",
    amount: "",
    receiptNo: "",
    remark: "",
  });

  // Modals
  const [ledgerTarget, setLedgerTarget] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundForm, setRefundForm] = useState({
    amount: "",
    refundMode: "BANK_TRANSFER",
    referenceNo: "",
    remark: "",
  });

  const getToken = () =>
    localStorage.getItem("accountsToken") || localStorage.getItem("adminToken");

  const fetchStudentsFees = useCallback(async (overrideFilters) => {
    const activeFilters = overrideFilters || filters;
    setLoading(true);
    try {
      const res = await axios.get(`${backendUrl}/api/fees/students`, {
        params: {
          year: activeFilters.year || undefined,
          batch: activeFilters.batch || undefined,
          section: activeFilters.section || undefined,
          status: activeFilters.status !== "ALL" ? activeFilters.status : undefined,
          search: activeFilters.search || undefined,
        },
        headers: { admintoken: getToken() },
      });

      if (res.data.success) {
        const fetched = res.data.records || [];
        setRecords(fetched);
        setSummary(res.data.summary || {});
        setHasFetched(true);

        // Keep selectedRecord synced after refresh
        setSelectedRecord((prev) => {
          if (!prev) return fetched[0] || null;
          return fetched.find((r) => r.student._id === prev.student._id) || fetched[0] || null;
        });
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to load fee records");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const handleFetchClick = () => {
    if (!filters.year && !filters.batch && !filters.section && !filters.search) {
      toast.error("Please select at least one filter (Year, Batch, Section, or Search) before fetching.");
      return;
    }
    fetchStudentsFees();
  };

  const handleLogout = () => {
    localStorage.removeItem("accountsToken");
    navigate("/accountslogin");
  };

  const openRecordPaymentForStudent = (entry) => {
    setSelectedRecord(entry);
    setPaymentSearchQuery(entry.student.rollno || entry.student.name || "");
    setPaymentForm({
      paidAt: new Date().toISOString().split("T")[0],
      paymentMode: "UPI",
      amount: entry.fee.balanceDue > 0 ? String(entry.fee.balanceDue) : "",
      receiptNo: "",
      remark: "",
    });
    setActiveMenu("record-payment");
  };

  const handleInlineDiscountChange = (studentId, field, value) => {
    setInlineDiscounts((prev) => ({
      ...prev,
      [studentId]: {
        amount: prev[studentId]?.amount ?? "",
        givenBy: prev[studentId]?.givenBy ?? "Admin",
        remark: prev[studentId]?.remark ?? "",
        [field]: value,
      },
    }));
  };

  const handleApplySingleInlineDiscount = async (entry) => {
    const draft = inlineDiscounts[entry.student._id];
    const amt = Number(draft?.amount || 0);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid discount amount (₹)");
      return;
    }
    const givenBy = String(draft?.givenBy || "").trim();
    const remark = String(draft?.remark || "").trim() || "Fee concession";
    if (!givenBy) {
      toast.error("Select or enter 'Given By'");
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/fees/add-discount`,
        {
          studentId: entry.student._id,
          amount: amt,
          givenBy,
          remark,
        },
        { headers: { admintoken: getToken() } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setInlineDiscounts((prev) => {
          const next = { ...prev };
          delete next[entry.student._id];
          return next;
        });
        fetchStudentsFees();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to apply discount");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplySameDiscountAll = async (e) => {
    e.preventDefault();
    const amt = Number(bulkDiscountForm.amount || 0);
    if (!amt || amt <= 0 || !bulkDiscountForm.givenBy.trim() || !bulkDiscountForm.remark.trim()) {
      toast.error("Amount, Given By, and Remark are required.");
      return;
    }

    const eligible = records.filter((r) => Number(r.fee.netPayable || 0) >= amt);
    if (!eligible.length) {
      toast.error("No students have enough Net Payable fee for this discount.");
      return;
    }

    setSubmitting(true);
    let successCount = 0;
    for (const entry of eligible) {
      try {
        await axios.post(
          `${backendUrl}/api/fees/add-discount`,
          {
            studentId: entry.student._id,
            amount: amt,
            givenBy: bulkDiscountForm.givenBy,
            remark: bulkDiscountForm.remark,
          },
          { headers: { admintoken: getToken() } }
        );
        successCount++;
      } catch {
        // skip students where discount fails validation
      }
    }
    setSubmitting(false);
    setBulkDiscountModal(false);
    setBulkDiscountForm({ amount: "", givenBy: "Admin", remark: "" });
    toast.success(`Discount applied to ${successCount} student(s).`);
    fetchStudentsFees();
  };

  const handleSearchStudentInPayment = async (e) => {
    e.preventDefault();
    const q = paymentSearchQuery.trim();
    if (!q) return;

    const localMatch = records.find(
      (r) =>
        String(r.student.rollno).toLowerCase() === q.toLowerCase() ||
        String(r.student.name).toLowerCase().includes(q.toLowerCase())
    );
    if (localMatch) {
      openRecordPaymentForStudent(localMatch);
      return;
    }

    try {
      const res = await axios.get(`${backendUrl}/api/fees/students`, {
        params: { search: q },
        headers: { admintoken: getToken() },
      });
      const found = res.data?.records?.[0];
      if (found) {
        openRecordPaymentForStudent(found);
      } else {
        toast.error("No student found matching that Roll No or Name.");
      }
    } catch {
      toast.error("Failed to search student.");
    }
  };

  const handleRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRecord) {
      toast.error("Please select a student first.");
      return;
    }

    const payAmt = Number(paymentForm.amount || 0);

    if (payAmt <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/fees/deposit`,
        {
          studentId: selectedRecord.student._id,
          amount: payAmt,
          paymentMode: paymentForm.paymentMode,
          receiptNo: paymentForm.receiptNo,
          remark: paymentForm.remark,
          paidAt: paymentForm.paidAt,
        },
        { headers: { admintoken: getToken() } }
      );
      toast.success(res.data.message);

      setPaymentForm((f) => ({
        ...f,
        amount: "",
        receiptNo: "",
        remark: "",
      }));
      fetchStudentsFees();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to process payment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/fees/refund`,
        {
          studentId: refundTarget.student._id,
          amount: Number(refundForm.amount),
          refundMode: refundForm.refundMode,
          referenceNo: refundForm.referenceNo,
          remark: refundForm.remark,
        },
        { headers: { admintoken: getToken() } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setRefundTarget(null);
        setRefundForm({
          amount: "",
          refundMode: "BANK_TRANSFER",
          referenceNo: "",
          remark: "",
        });
        fetchStudentsFees();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to record refund");
    } finally {
      setSubmitting(false);
    }
  };

  const exportCSV = () => {
    if (!records.length) {
      toast.error("No records to export.");
      return;
    }
    const headers = [
      "Roll No",
      "Student Name",
      "Year",
      "Batch",
      "Section",
      "Gross Fee",
      "Discount",
      "Net Payable",
      "Net Paid",
      "Balance Due",
      "Excess Credit",
      "Status",
    ];
    const rows = records.map(({ student, fee }) => [
      student.rollno,
      `"${student.name}"`,
      student.year,
      student.batch,
      student.section,
      fee.totalFee,
      fee.totalDiscount,
      fee.netPayable,
      fee.netPaid,
      fee.balanceDue,
      fee.excessPaid,
      fee.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fee-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Flattened payment records for "Payment Records" tab
  const allPayments = useMemo(() => {
    const list = [];
    records.forEach(({ student, fee }) => {
      (fee.payments || []).forEach((p) => {
        list.push({ student, fee, payment: p });
      });
    });
    return list.sort((a, b) => new Date(b.payment.paidAt) - new Date(a.payment.paidAt));
  }, [records]);

  // Live calculation for Record Payment Summary Panel
  const payNum = Number(paymentForm.amount || 0);
  const selectedFee = selectedRecord?.fee || {};
  const projectedNetPayable = Number(selectedFee.netPayable || 0);
  const projectedNetPaid = Number(selectedFee.netPaid || 0) + payNum;
  const projectedBalanceDue = Math.max(projectedNetPayable - projectedNetPaid, 0);
  const projectedExcess = Math.max(projectedNetPaid - projectedNetPayable, 0);

  const sidebarLinks = [
    { id: "fee-management", label: "Fee Management", icon: Wallet },
    { id: "give-discount", label: "Give Discount", icon: Tag },
    { id: "record-payment", label: "Record Payment", icon: CreditCard },
    { id: "payment-records", label: "Payment Records", icon: FileText },
    { id: "reports", label: "Reports", icon: BarChart3 },
  ];

  const breadcrumbLabel = {
    "fee-management": "Fee Management",
    "give-discount": "Give Discount",
    "record-payment": "Record Fee Payment",
    "payment-records": "Payment Records",
    reports: "Fee Reports",
  }[activeMenu];

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-slate-800">
      {/* Left Dark Navy ERP Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#0F1B33] text-white lg:flex">
        <div>
          {/* Brand Header */}
          <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
            <img
              src={logo}
              alt="RKGITM Logo"
              className="h-11 w-11 rounded-xl object-cover bg-white p-0.5 border border-blue-400/30 shrink-0"
            />
            <div>
              <h1 className="text-base font-extrabold tracking-wide leading-tight">RKGITM</h1>
              <p className="text-xs font-semibold text-blue-300">ERP Accounts</p>
            </div>
          </div>

          {/* Nav Section */}
          <div className="px-3 py-5">
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Accounts Module
            </p>
            <nav className="space-y-1">
              {sidebarLinks.map((item) => {
                const Icon = item.icon;
                const active = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveMenu(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-blue-600 text-white shadow-md shadow-blue-950/50"
                        : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom User Profile & Logout */}
        <div className="border-t border-slate-800 p-4 space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-slate-800/60 px-3 py-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-bold">
              AC
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Accounts Office</p>
              <p className="text-xs text-slate-400">Accountant</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top White Search Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleFetchClick();
            }}
            className="relative flex w-full max-w-md gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search students, roll number..."
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#1D5BF5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-3">
            {/* Mobile Tab Switcher */}
            <div className="flex gap-1 lg:hidden">
              {sidebarLinks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMenu(item.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    activeMenu === item.id
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {item.label.split(" ")[0]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={fetchStudentsFees}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 space-y-5 max-w-[1400px] w-full mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Accounts</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-slate-800">{breadcrumbLabel}</span>
          </div>

          {/* ============================================================
              VIEW 1: FEE MANAGEMENT (Matches Screenshot 1)
          ============================================================ */}
          {activeMenu === "fee-management" && (
            <>
              <div>
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <Wallet className="h-5 w-5" />
                  </span>
                  Student Fee Management
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Apply filters and click Fetch Students to view read-only fee status, or click any student row to record payment.
                </p>
              </div>

              {/* Filter Bar Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Year
                    </label>
                    <select
                      value={filters.year}
                      onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    >
                      <option value="">All Years</option>
                      <option value="Ist">1st Year (Ist)</option>
                      <option value="IInd">2nd Year (IInd)</option>
                      <option value="IIIrd">3rd Year (IIIrd)</option>
                      <option value="IVth">4th Year (IVth)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Batch Year
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 2023"
                      value={filters.batch}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, batch: e.target.value.replace(/\D/g, "") }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Section
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. A"
                      value={filters.section}
                      onChange={(e) => setFilters((f) => ({ ...f, section: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Payment Status
                    </label>
                    <select
                      value={filters.status}
                      onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    >
                      <option value="ALL">All Status</option>
                      <option value="PENDING">Pending</option>
                      <option value="PARTIAL">Partial</option>
                      <option value="PAID">Paid</option>
                      <option value="EXCESS_PAID">Excess Paid</option>
                      <option value="NOT_ASSIGNED">Not Assigned</option>
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={handleFetchClick}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D5BF5] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm"
                    >
                      <Search className="h-4 w-4" />
                      Fetch Students
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 Pastel KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-[#EFF4FF] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Total Students</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {summary.totalStudents || 0}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-indigo-100 bg-[#EEF2FF] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white">
                    <BadgeIndianRupee className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Total Gross Fee</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {formatINR(summary.totalFee)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-sky-100 bg-[#ECFEFF] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-600 text-white">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Total Discounts (₹)</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {formatINR(summary.totalDiscount)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-[#E6F9EE] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-800">
                      Net Payable (After Discount)
                    </p>
                    <p className="text-2xl font-extrabold text-emerald-900">
                      {formatINR(summary.netPayable)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Student Fee Details Table Card (Read-Only Discount & Given By) */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-blue-600" />
                    <h3 className="text-base font-bold text-slate-900">
                      Student Fee Details ({hasFetched ? `${records.length} Students` : "Apply Filters & Fetch"})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveMenu("give-discount")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    Go to Give Discount Tab &rarr;
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px] text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Roll No.</th>
                        <th className="px-4 py-3">Student Name</th>
                        <th className="px-4 py-3 text-right">Discount (₹)</th>
                        <th className="px-4 py-3">Given By</th>
                        <th className="px-4 py-3">Remark</th>
                        <th className="px-4 py-3 text-right">Total Fee</th>
                        <th className="px-4 py-3 text-right">After Discount</th>
                        <th className="px-4 py-3 text-right">Due / Excess</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {loading ? (
                        <tr>
                          <td colSpan="11" className="px-4 py-10 text-center text-slate-500">
                            Loading student fee details...
                          </td>
                        </tr>
                      ) : !hasFetched ? (
                        <tr>
                          <td colSpan="11" className="px-4 py-12 text-center text-slate-500">
                            Select Year, Batch Year, Section, or Status above and click{" "}
                            <strong className="text-blue-700">Fetch Students</strong> to view records.
                          </td>
                        </tr>
                      ) : records.length === 0 ? (
                        <tr>
                          <td colSpan="11" className="px-4 py-10 text-center text-slate-500">
                            No students found. Try adjusting filters above.
                          </td>
                        </tr>
                      ) : (
                        records.map((entry, idx) => {
                          const { student, fee } = entry;
                          const givenByText = fee.discounts?.length
                            ? [...new Set(fee.discounts.map((d) => d.givenBy))].join(", ")
                            : "—";
                          const latestRemark = fee.discounts?.length
                            ? fee.discounts[fee.discounts.length - 1].remark || "—"
                            : "—";
                          return (
                            <tr
                              key={student._id}
                              onClick={() => openRecordPaymentForStudent(entry)}
                              className="cursor-pointer transition hover:bg-blue-50/40"
                            >
                              <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                              <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                                {student.rollno}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-slate-900">{student.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  {student.year} &bull; {student.batch} &bull; Sec {student.section}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-amber-700">
                                {fee.totalDiscount > 0 ? formatINR(fee.totalDiscount) : "₹0"}
                              </td>
                              <td className="px-4 py-3 text-xs font-medium text-slate-700">
                                {givenByText}
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-500 max-w-[160px] truncate">
                                {latestRemark}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-slate-800">
                                {formatINR(fee.totalFee)}
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-blue-700">
                                {formatINR(fee.netPayable)}
                              </td>
                              <td className="px-4 py-3 text-right font-bold">
                                {fee.excessPaid > 0 ? (
                                  <span className="text-indigo-700">
                                    +{formatINR(fee.excessPaid)} Adv
                                  </span>
                                ) : (
                                  <span className="text-rose-700">{formatINR(fee.balanceDue)}</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <FeeStatusBadge status={fee.status} />
                              </td>
                              <td
                                className="px-4 py-3 text-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openRecordPaymentForStudent(entry)}
                                    className="rounded-lg bg-[#1D5BF5] px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                                  >
                                    Pay
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLedgerTarget({ student, fee })}
                                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </button>
                                  {fee.excessPaid > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRefundTarget({ student, fee });
                                        setRefundForm({
                                          amount: String(fee.excessPaid),
                                          refundMode: "BANK_TRANSFER",
                                          referenceNo: "",
                                          remark: "",
                                        });
                                      }}
                                      className="rounded-lg bg-indigo-600 px-2 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                                      title="Refund Excess"
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
                  <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-1.5 text-xs text-slate-600">
                    <Info className="h-4 w-4 text-blue-600 shrink-0" />
                    <span>
                      Click any student row to open <strong>Record Fee Payment</strong>. Use the <strong>Give Discount</strong> tab to grant concessions.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFilters({ year: "", batch: "", section: "", status: "ALL", search: "" });
                        setRecords([]);
                        setHasFetched(false);
                        setSummary({
                          totalStudents: 0,
                          totalFee: 0,
                          totalDiscount: 0,
                          netPayable: 0,
                          totalPaid: 0,
                          totalRefunded: 0,
                          netPaid: 0,
                          balanceDue: 0,
                          excessPaid: 0,
                        });
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={exportCSV}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Report
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============================================================
              VIEW 1.5: GIVE DISCOUNT (Separate Tab After Applying Filter)
          ============================================================ */}
          {activeMenu === "give-discount" && (
            <>
              <div>
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Tag className="h-5 w-5" />
                  </span>
                  Give Student Discount (₹)
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Apply filters and click Fetch Students, then grant fixed-amount discounts (in ₹) with Given By and Remark.
                </p>
              </div>

              {/* Filter Bar Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Year
                    </label>
                    <select
                      value={filters.year}
                      onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    >
                      <option value="">All Years</option>
                      <option value="Ist">1st Year (Ist)</option>
                      <option value="IInd">2nd Year (IInd)</option>
                      <option value="IIIrd">3rd Year (IIIrd)</option>
                      <option value="IVth">4th Year (IVth)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Batch Year
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 2023"
                      value={filters.batch}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, batch: e.target.value.replace(/\D/g, "") }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Section
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. A"
                      value={filters.section}
                      onChange={(e) => setFilters((f) => ({ ...f, section: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Payment Status
                    </label>
                    <select
                      value={filters.status}
                      onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    >
                      <option value="ALL">All Status</option>
                      <option value="PENDING">Pending</option>
                      <option value="PARTIAL">Partial</option>
                      <option value="PAID">Paid</option>
                      <option value="EXCESS_PAID">Excess Paid</option>
                      <option value="NOT_ASSIGNED">Not Assigned</option>
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={handleFetchClick}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D5BF5] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm"
                    >
                      <Search className="h-4 w-4" />
                      Fetch Students
                    </button>
                  </div>
                </div>
              </div>

              {/* Editable Discount Table */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Tag className="h-5 w-5 text-amber-600" />
                    <h3 className="text-base font-bold text-slate-900">
                      Apply Discounts ({hasFetched ? `${records.length} Students` : "Fetch Students First"})
                    </h3>
                  </div>
                  {hasFetched && records.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBulkDiscountModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      Apply Same Discount (₹)
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px] text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Roll No.</th>
                        <th className="px-4 py-3">Student Name</th>
                        <th className="px-4 py-3">Add Discount (₹)</th>
                        <th className="px-4 py-3">Given By</th>
                        <th className="px-4 py-3">Remark</th>
                        <th className="px-4 py-3 text-right">Total Fee</th>
                        <th className="px-4 py-3 text-right">Existing Disc.</th>
                        <th className="px-4 py-3 text-right">After Discount</th>
                        <th className="px-4 py-3 text-center">Save</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {loading ? (
                        <tr>
                          <td colSpan="10" className="px-4 py-10 text-center text-slate-500">
                            Loading student records...
                          </td>
                        </tr>
                      ) : !hasFetched ? (
                        <tr>
                          <td colSpan="10" className="px-4 py-12 text-center text-slate-500">
                            Select Year, Batch Year, Section, or Status above and click{" "}
                            <strong className="text-blue-700">Fetch Students</strong> to grant discounts.
                          </td>
                        </tr>
                      ) : records.length === 0 ? (
                        <tr>
                          <td colSpan="10" className="px-4 py-10 text-center text-slate-500">
                            No students found. Try adjusting filters above.
                          </td>
                        </tr>
                      ) : (
                        records.map((entry, idx) => {
                          const { student, fee } = entry;
                          const draft = inlineDiscounts[student._id] || {};
                          const draftAmt = Number(draft.amount || 0);
                          const previewAfterDiscount = Math.max(
                            Number(fee.netPayable || 0) - draftAmt,
                            0
                          );
                          return (
                            <tr key={student._id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                              <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                                {student.rollno}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-slate-900">{student.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  {student.year} &bull; {student.batch} &bull; Sec {student.section}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center rounded-lg border border-slate-200 bg-white px-2 py-1 w-28">
                                  <span className="text-xs text-slate-400 mr-1">₹</span>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={draft.amount ?? ""}
                                    onChange={(e) =>
                                      handleInlineDiscountChange(
                                        student._id,
                                        "amount",
                                        e.target.value
                                      )
                                    }
                                    className="w-full text-xs font-semibold text-slate-800 focus:outline-none"
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  value={draft.givenBy ?? "Admin"}
                                  onChange={(e) =>
                                    handleInlineDiscountChange(
                                      student._id,
                                      "givenBy",
                                      e.target.value
                                    )
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 focus:outline-none"
                                >
                                  <option value="Admin">Admin</option>
                                  <option value="Director">Director</option>
                                  <option value="Principal">Principal</option>
                                  <option value="Management">Management</option>
                                  <option value="Dean">Dean</option>
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  type="text"
                                  placeholder="Remark..."
                                  value={draft.remark ?? ""}
                                  onChange={(e) =>
                                    handleInlineDiscountChange(
                                      student._id,
                                      "remark",
                                      e.target.value
                                    )
                                  }
                                  className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs focus:outline-none"
                                />
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-slate-800">
                                {formatINR(fee.totalFee)}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-amber-700">
                                {formatINR(fee.totalDiscount)}
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-blue-700">
                                {formatINR(previewAfterDiscount)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  disabled={submitting || draftAmt <= 0}
                                  onClick={() => handleApplySingleInlineDiscount(entry)}
                                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 disabled:opacity-40"
                                >
                                  Save
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ============================================================
              VIEW 2: RECORD FEE PAYMENT (Matches Screenshot 2)
          ============================================================ */}
          {activeMenu === "record-payment" && (
            <>
              <div>
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <Wallet className="h-5 w-5" />
                  </span>
                  Record Fee Payment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter payment details to record fee deposit. Overpayments are tracked as Excess Credit.
                </p>
              </div>

              {/* Search Student + Selected Student Card */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <form
                  onSubmit={handleSearchStudentInPayment}
                  className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <label className="mb-2 block text-xs font-bold text-slate-700">
                    Search Student
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Enter Roll No. or Student Name..."
                        value={paymentSearchQuery}
                        onChange={(e) => setPaymentSearchQuery(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-10 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1D5BF5] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      <Search className="h-4 w-4" />
                      Search
                    </button>
                  </div>
                </form>

                {/* Student Profile Card */}
                <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  {getAvatarSrc(selectedRecord?.student?.avtar) ? (
                    <img
                      src={getAvatarSrc(selectedRecord.student.avtar)}
                      alt={selectedRecord.student.name}
                      className="h-14 w-14 shrink-0 rounded-full object-cover border border-slate-200 bg-slate-50"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-extrabold text-blue-700">
                      {selectedRecord?.student?.name
                        ? selectedRecord.student.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()
                        : "ST"}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold text-slate-900">
                      {selectedRecord?.student?.name || "Select a Student"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Roll No.:{" "}
                      <span className="font-mono font-semibold text-slate-700">
                        {selectedRecord?.student?.rollno || "-"}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Batch: {selectedRecord?.student?.batch || "-"} &bull; Sec:{" "}
                      {selectedRecord?.student?.section || "-"}
                    </p>
                  </div>
                  {selectedRecord && (
                    <FeeStatusBadge status={selectedRecord.fee.status} />
                  )}
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-[#EFF4FF] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-white">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Total Fee</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {formatINR(selectedFee.totalFee)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-[#E8F8F0] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Paid So Far</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {formatINR(selectedFee.netPaid)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-amber-100 bg-[#FFF5EB] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-white">
                    <Hourglass className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      {Number(selectedFee.excessPaid || 0) > 0
                        ? "Excess Credit"
                        : "Pending Amount"}
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {Number(selectedFee.excessPaid || 0) > 0
                        ? formatINR(selectedFee.excessPaid)
                        : formatINR(selectedFee.balanceDue)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-[#E6F9EE] p-4 shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <Tag className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Discount Applied (₹)</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {formatINR(selectedFee.totalDiscount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Form + Payment Summary Split */}
              <form
                onSubmit={handleRecordPaymentSubmit}
                className="grid grid-cols-1 gap-5 lg:grid-cols-3"
              >
                {/* Left 2/3: Payment Details */}
                <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    Payment Details
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Payment Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={paymentForm.paidAt}
                        onChange={(e) =>
                          setPaymentForm((f) => ({ ...f, paidAt: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Payment Method *
                      </label>
                      <select
                        value={paymentForm.paymentMode}
                        onChange={(e) =>
                          setPaymentForm((f) => ({ ...f, paymentMode: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      >
                        <option value="UPI">UPI</option>
                        <option value="CASH">Cash</option>
                        <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                        <option value="CHEQUE">Cheque</option>
                        <option value="DD">Demand Draft (DD)</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Amount Paid (₹) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="e.g. 25000"
                        value={paymentForm.amount}
                        onChange={(e) =>
                          setPaymentForm((f) => ({ ...f, amount: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Receipt / Ref No (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Auto-generated if blank"
                        value={paymentForm.receiptNo}
                        onChange={(e) =>
                          setPaymentForm((f) => ({ ...f, receiptNo: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Payment Remarks (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Paid via UPI"
                        value={paymentForm.remark}
                        onChange={(e) =>
                          setPaymentForm((f) => ({ ...f, remark: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div
                    className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                      projectedExcess > 0
                        ? "border-indigo-200 bg-indigo-50 text-indigo-900"
                        : "border-blue-100 bg-[#EFF4FF] text-slate-700"
                    }`}
                  >
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <div>
                      {projectedExcess > 0 ? (
                        <p>
                          <strong>Excess Paid / Advance Credit:</strong>{" "}
                          {formatINR(projectedExcess)} will be saved as advance credit (adjusts automatically if extra fees are assigned later).
                        </p>
                      ) : (
                        <p>
                          Remaining Balance after this transaction:{" "}
                          <strong>{formatINR(projectedBalanceDue)}</strong>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right 1/3: Payment Summary */}
                <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-4">
                      Payment Summary
                    </h3>
                    <div className="divide-y divide-slate-100 text-sm">
                      <div className="flex justify-between py-2.5">
                        <span className="text-slate-500">Gross Total Fee</span>
                        <span className="font-semibold">{formatINR(selectedFee.totalFee)}</span>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <span className="text-slate-500">Paid So Far</span>
                        <span className="font-semibold">{formatINR(selectedFee.netPaid)}</span>
                      </div>
                      <div className="flex justify-between py-2.5 bg-slate-50 px-2 rounded">
                        <span className="font-semibold text-slate-800">Current Payment</span>
                        <span className="font-bold text-slate-900">{formatINR(payNum)}</span>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <span className="text-slate-500">Discount Applied (₹)</span>
                        <span className="font-semibold text-amber-700">-{formatINR(selectedFee.totalDiscount)}</span>
                      </div>
                      <div className="mt-2 flex justify-between rounded-xl bg-[#E6F9EE] px-3 py-3">
                        <span className="font-bold text-emerald-900">
                          {projectedExcess > 0 ? "Excess Credit" : "Balance Due After"}
                        </span>
                        <span className="text-lg font-extrabold text-emerald-800">
                          {projectedExcess > 0
                            ? formatINR(projectedExcess)
                            : formatINR(projectedBalanceDue)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    <button
                      type="submit"
                      disabled={submitting || !selectedRecord}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D5BF5] py-3 text-sm font-bold text-white shadow-md hover:bg-blue-700 disabled:opacity-50"
                    >
                      <CreditCard className="h-4 w-4" />
                      {submitting ? "Recording..." : "Record Payment"}
                    </button>
                    {Number(selectedFee.excessPaid || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setRefundTarget(selectedRecord);
                          setRefundForm({
                            amount: String(selectedFee.excessPaid),
                            refundMode: "BANK_TRANSFER",
                            referenceNo: "",
                            remark: "",
                          });
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Refund Excess ({formatINR(selectedFee.excessPaid)})
                      </button>
                    )}
                  </div>
                </div>
              </form>

              {/* Payment History Card */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <h3 className="text-base font-bold text-slate-900">
                    Payment History ({selectedRecord?.student?.name || "-"})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveMenu("payment-records")}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View All Payments &rarr;
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                      <tr>
                        <th className="px-5 py-3">#</th>
                        <th className="px-5 py-3">Payment Date</th>
                        <th className="px-5 py-3">Receipt No</th>
                        <th className="px-5 py-3">Method</th>
                        <th className="px-5 py-3 text-right">Amount Paid</th>
                        <th className="px-5 py-3">Remarks</th>
                        <th className="px-5 py-3 text-center">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(selectedFee.payments || []).length === 0 ? (
                        <tr>
                          <td colSpan="7" className="px-5 py-6 text-center text-slate-400">
                            No payments recorded yet for this student.
                          </td>
                        </tr>
                      ) : (
                        selectedFee.payments.map((p, idx) => (
                          <tr key={p._id || idx} className="hover:bg-slate-50">
                            <td className="px-5 py-3 text-slate-500">{idx + 1}</td>
                            <td className="px-5 py-3 text-slate-700">{formatDate(p.paidAt)}</td>
                            <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                              {p.receiptNo || "-"}
                            </td>
                            <td className="px-5 py-3 text-slate-700">{p.paymentMode}</td>
                            <td className="px-5 py-3 text-right font-bold text-emerald-700">
                              {formatINR(p.amount)}
                            </td>
                            <td className="px-5 py-3 text-slate-600">{p.remark || "—"}</td>
                            <td className="px-5 py-3 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  printFeeReceipt(selectedRecord.student, selectedFee, p)
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ============================================================
              VIEW 3: PAYMENT RECORDS (All Transactions)
          ============================================================ */}
          {activeMenu === "payment-records" && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">All Payment Records</h2>
                  <p className="text-xs text-slate-500">
                    Showing {allPayments.length} deposit transactions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportCSV}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Receipt No</th>
                      <th className="px-5 py-3">Roll No</th>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Method</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                      <th className="px-5 py-3">Remark</th>
                      <th className="px-5 py-3 text-center">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {allPayments.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="px-5 py-8 text-center text-slate-400">
                          No payment transactions found.
                        </td>
                      </tr>
                    ) : (
                      allPayments.map(({ student, fee, payment }, idx) => (
                        <tr key={payment._id || idx} className="hover:bg-slate-50">
                          <td className="px-5 py-3 text-slate-600">{formatDate(payment.paidAt)}</td>
                          <td className="px-5 py-3 font-mono text-xs font-semibold">
                            {payment.receiptNo || "-"}
                          </td>
                          <td className="px-5 py-3 font-mono text-xs">{student.rollno}</td>
                          <td className="px-5 py-3 font-semibold text-slate-900">{student.name}</td>
                          <td className="px-5 py-3">{payment.paymentMode}</td>
                          <td className="px-5 py-3 text-right font-bold text-emerald-700">
                            {formatINR(payment.amount)}
                          </td>
                          <td className="px-5 py-3 text-slate-600">{payment.remark || "-"}</td>
                          <td className="px-5 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => printFeeReceipt(student, fee, payment)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================
              VIEW 4: REPORTS
          ============================================================ */}
          {activeMenu === "reports" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Institutional Fee Summary Report
                  </h2>
                  <p className="text-xs text-slate-500">
                    Consolidated financial metrics for {summary.totalStudents || 0} filtered students
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportCSV}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1D5BF5] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download className="h-4 w-4" />
                  Download CSV Report
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">Gross Assigned Fee</p>
                  <p className="mt-1 text-2xl font-bold">{formatINR(summary.totalFee)}</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                  <p className="text-xs text-amber-700">Total Discounts Granted</p>
                  <p className="mt-1 text-2xl font-bold text-amber-800">
                    {formatINR(summary.totalDiscount)}
                  </p>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                  <p className="text-xs text-blue-700">Net Payable</p>
                  <p className="mt-1 text-2xl font-bold text-blue-900">
                    {formatINR(summary.netPayable)}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <p className="text-xs text-emerald-700">Net Collected</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-800">
                    {formatINR(summary.netPaid)}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
                  <p className="text-xs text-rose-700">Pending Balance Due</p>
                  <p className="mt-1 text-2xl font-bold text-rose-800">
                    {formatINR(summary.balanceDue)}
                  </p>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                  <p className="text-xs text-indigo-700">Excess Paid / Advance Credit</p>
                  <p className="mt-1 text-2xl font-bold text-indigo-800">
                    {formatINR(summary.excessPaid)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Ledger Modal */}
      <FeeLedgerModal
        isOpen={Boolean(ledgerTarget)}
        onClose={() => setLedgerTarget(null)}
        student={ledgerTarget?.student}
        fee={ledgerTarget?.fee}
      />

      {/* Apply Same Discount Modal */}
      {bulkDiscountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Apply Same Discount (₹)
                </h3>
                <p className="text-xs text-slate-500">
                  Applies fixed ₹ discount to all {records.length} listed students.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkDiscountModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleApplySameDiscountAll} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Discount Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Enter exact ₹ amount"
                  value={bulkDiscountForm.amount}
                  onChange={(e) =>
                    setBulkDiscountForm((f) => ({ ...f, amount: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Given By *
                </label>
                <input
                  type="text"
                  required
                  value={bulkDiscountForm.givenBy}
                  onChange={(e) =>
                    setBulkDiscountForm((f) => ({ ...f, givenBy: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Remark *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Section scholarship"
                  value={bulkDiscountForm.remark}
                  onChange={(e) =>
                    setBulkDiscountForm((f) => ({ ...f, remark: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkDiscountModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#1D5BF5] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? "Applying..." : "Apply to All"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Refund Excess Credit</h3>
                <p className="text-xs text-slate-500">
                  {refundTarget.student.name} ({refundTarget.student.rollno}) &bull; Available:{" "}
                  {formatINR(refundTarget.fee.excessPaid)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRefundSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Refund Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  max={refundTarget.fee.excessPaid}
                  required
                  value={refundForm.amount}
                  onChange={(e) => setRefundForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Refund Mode
                </label>
                <select
                  value={refundForm.refundMode}
                  onChange={(e) => setRefundForm((f) => ({ ...f, refundMode: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Reference No (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Transaction / Cheque ref"
                  value={refundForm.referenceNo}
                  onChange={(e) => setRefundForm((f) => ({ ...f, referenceNo: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Remark</label>
                <input
                  type="text"
                  placeholder="Reason / note"
                  value={refundForm.remark}
                  onChange={(e) => setRefundForm((f) => ({ ...f, remark: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submitting ? "Processing..." : "Confirm Refund"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountsDashboard;
