import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { backendUrl } from "@/App";
import { logo } from "@/assets/assetes";
import FeeLedgerModal, { FeeStatusBadge } from "@/Components/FeeLedgerModal";
import {
  ArrowLeft,
  Users,
  Bus,
  PlusCircle,
  BarChart3,
  Eye,
  CheckSquare,
  Square,
  Search,
  RefreshCw,
  ChevronRight,
  BadgeIndianRupee,
  Calculator,
  CheckCircle2,
  Wallet,
  Building2,
} from "lucide-react";

const formatINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;
const getAvatarSrc = (avtar) => {
  if (!avtar) return null;
  if (avtar.startsWith("data:") || avtar.startsWith("http")) return avtar;
  return `data:image/*;base64,${avtar}`;
};

const DirectorFeeManagement = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("section");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    totalFee: 0,
    totalDiscount: 0,
    netPayable: 0,
    netPaid: 0,
    balanceDue: 0,
    excessPaid: 0,
  });

  const [filters, setFilters] = useState({
    year: "IIIrd",
    batch: "",
    section: "",
    status: "ALL",
    search: "",
  });

  // Tab 1: Section-wide Fee
  const [sectionFeeForm, setSectionFeeForm] = useState({
    title: "Academic / Tuition Fee",
    amount: "",
  });

  // Tab 2: Hostel / Transport Fee
  const [selectedIds, setSelectedIds] = useState([]);
  const [facilityForm, setFacilityForm] = useState({
    feeType: "HOSTEL",
    amount: "",
    remark: "",
  });

  // Tab 3: Extra Fee
  const [extraFeeForm, setExtraFeeForm] = useState({
    title: "",
    amount: "",
    remark: "",
  });

  // Ledger Modal
  const [ledgerTarget, setLedgerTarget] = useState(null);

  const getToken = () =>
    localStorage.getItem("directorToken") || localStorage.getItem("adminToken");

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${backendUrl}/api/fees/students`, {
        params: {
          year: filters.year || undefined,
          batch: filters.batch || undefined,
          section: filters.section || undefined,
          status: filters.status !== "ALL" ? filters.status : undefined,
          search: filters.search || undefined,
        },
        headers: { admintoken: getToken() },
      });

      if (res.data.success) {
        setRecords(res.data.records || []);
        setSummary(res.data.summary || {});
        setSelectedIds([]);
        setHasFetched(true);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to fetch students");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const handleFetchClick = () => {
    if (!filters.year && !filters.batch && !filters.section && !filters.search) {
      toast.error("Please select at least one filter before fetching.");
      return;
    }
    fetchStudents();
  };

  useEffect(() => {
    if (activeTab === "overview" && !hasFetched && (filters.year || filters.batch || filters.section)) {
      fetchStudents();
    }
  }, [activeTab, hasFetched, filters.year, filters.batch, filters.section, fetchStudents]);

  const toggleSelect = (studentId) => {
    setSelectedIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === records.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(records.map((r) => r.student._id));
    }
  };

  const handleAssignSectionFee = async (e) => {
    e.preventDefault();
    if (!filters.year || !filters.batch || !filters.section) {
      toast.error("Please enter Year, Batch, and Section first.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/fees/assign-section`,
        {
          year: filters.year,
          batch: filters.batch,
          section: filters.section,
          amount: Number(sectionFeeForm.amount),
          title: sectionFeeForm.title,
        },
        { headers: { admintoken: getToken() } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setSectionFeeForm((f) => ({ ...f, amount: "" }));
        fetchStudents();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to assign section fee");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignFacilityFee = async (e) => {
    e.preventDefault();
    if (!selectedIds.length) {
      toast.error("Please select at least one student.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/fees/assign-facility`,
        {
          studentIds: selectedIds,
          feeType: facilityForm.feeType,
          amount: Number(facilityForm.amount),
          remark: facilityForm.remark,
        },
        { headers: { admintoken: getToken() } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setFacilityForm((f) => ({ ...f, amount: "", remark: "" }));
        fetchStudents();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to assign facility fee");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignExtraFee = async (e) => {
    e.preventDefault();
    if (!selectedIds.length) {
      toast.error("Please select at least one student.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/fees/assign-extra`,
        {
          studentIds: selectedIds,
          title: extraFeeForm.title,
          amount: Number(extraFeeForm.amount),
          remark: extraFeeForm.remark,
        },
        { headers: { admintoken: getToken() } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setExtraFeeForm({ title: "", amount: "", remark: "" });
        fetchStudents();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to allocate extra fee");
    } finally {
      setSubmitting(false);
    }
  };

  const tabs = [
    { id: "section", label: "Section Fee Assignment", icon: Users },
    { id: "facility", label: "Hostel & Transport", icon: Bus },
    { id: "extra", label: "Extra Fee Allocation", icon: PlusCircle },
    { id: "overview", label: "Fee Overview & Monitor", icon: BarChart3 },
  ];

  const activeTabObj = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-slate-800">
      {/* Left Dark Navy ERP Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#0F1B33] text-white lg:flex">
        <div>
          <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
            <img
              src={logo}
              alt="RKGITM Logo"
              className="h-11 w-11 rounded-xl object-cover bg-white p-0.5 border border-cyan-400/30 shrink-0"
            />
            <div>
              <h1 className="text-base font-extrabold tracking-wide leading-tight">RKGITM</h1>
              <p className="text-xs font-semibold text-cyan-300">ERP Director</p>
            </div>
          </div>

          <div className="px-3 py-5">
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Fee Structure Module
            </p>
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-blue-600 text-white shadow-md shadow-blue-950/50"
                        : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="border-t border-slate-800 p-4 space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-slate-800/60 px-3 py-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-600 text-xs font-bold">
              DR
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Director Office</p>
              <p className="text-xs text-slate-400">Executive Control</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/director")}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Director Hub
          </button>
        </div>
      </aside>

      {/* Main Content */}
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

          <div className="flex items-center gap-2.5">
            <div className="flex gap-1 lg:hidden">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    activeTab === tab.id
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.label.split(" ")[0]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleFetchClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => navigate("/director")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 lg:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Hub
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 space-y-5 max-w-[1400px] w-full mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Director</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span>Fee Management</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-slate-800">{activeTabObj.label}</span>
          </div>

          {/* Page Heading */}
          <div>
            <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <Wallet className="h-5 w-5" />
              </span>
              {activeTabObj.label}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Assign section-wide academic fees, allocate hostel/transport or extra fees to selected students, and monitor live collections &amp; discounts.
            </p>
          </div>

          {/* 4 Pastel KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-[#EFF4FF] p-4 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-white">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Students Loaded</p>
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
                <p className="text-xs font-semibold text-slate-500">Gross Assigned Fee</p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {formatINR(summary.totalFee)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-amber-100 bg-[#FFF5EB] p-4 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-white">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Discounts Granted (₹)</p>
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
                  Collected / Pending
                </p>
                <p className="text-lg font-extrabold text-emerald-900">
                  {formatINR(summary.netPaid)}{" "}
                  <span className="text-xs font-semibold text-rose-700">
                    / {formatINR(summary.balanceDue)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Filter Bar Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Year</label>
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
                <label className="mb-1 block text-xs font-semibold text-slate-600">Section</label>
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
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleFetchClick}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D5BF5] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm"
                >
                  <Search className="h-4 w-4" />
                  Fetch Students
                </button>
              </div>
            </div>
          </div>

          {/* Tab 1 Form: Section Fee Assignment */}
          {activeTab === "section" && (
            <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-1">
                <Building2 className="h-4 w-4 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Assign Base Academic Fee to Entire Section
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Select Year, Batch Year, and Section above, click <strong>Fetch Students</strong> to verify the class, and assign the fee to all students in that section.
              </p>
              <form
                onSubmit={handleAssignSectionFee}
                className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Fee Title
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={sectionFeeForm.title}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 cursor-not-allowed focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Amount per Student (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 85000"
                    value={sectionFeeForm.amount}
                    onChange={(e) =>
                      setSectionFeeForm((f) => ({ ...f, amount: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={submitting || !filters.year || !filters.batch || !filters.section}
                    className="w-full rounded-xl bg-[#1D5BF5] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting
                      ? "Assigning..."
                      : `Assign to Section (${filters.year || "-"} / ${filters.batch || "-"} / ${
                          filters.section || "-"
                        })`}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Tab 2 Form: Hostel & Transport */}
          {activeTab === "facility" && (
            <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Bus className="h-4 w-4 text-indigo-600" />
                    Assign Hostel / Transport Fee to Selected Students
                  </h3>
                  <p className="text-xs text-slate-500">
                    Fetch students below, check the desired students, and assign Hostel or Transport fee.
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
                  {selectedIds.length} Student(s) Selected
                </span>
              </div>
              <form
                onSubmit={handleAssignFacilityFee}
                className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Fee Type
                  </label>
                  <select
                    value={facilityForm.feeType}
                    onChange={(e) =>
                      setFacilityForm((f) => ({ ...f, feeType: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="HOSTEL">Hostel Fee</option>
                    <option value="TRANSPORT">Transport Fee</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 45000"
                    value={facilityForm.amount}
                    onChange={(e) =>
                      setFacilityForm((f) => ({ ...f, amount: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Remark (Room / Bus Route)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Route 4 / Block B"
                    value={facilityForm.remark}
                    onChange={(e) =>
                      setFacilityForm((f) => ({ ...f, remark: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={submitting || selectedIds.length === 0}
                    className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {submitting
                      ? "Assigning..."
                      : `Assign to ${selectedIds.length} Selected`}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Tab 3 Form: Extra Fee */}
          {activeTab === "extra" && (
            <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <PlusCircle className="h-4 w-4 text-amber-600" />
                    Allocate Extra Fee to Selected Students
                  </h3>
                  <p className="text-xs text-slate-500">
                    Any existing Excess Paid / Advance Credit on a student automatically offsets newly allocated extra fees.
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-200">
                  {selectedIds.length} Student(s) Selected
                </span>
              </div>
              <form
                onSubmit={handleAssignExtraFee}
                className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Extra Fee Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Exam / Lab Fee"
                    value={extraFeeForm.title}
                    onChange={(e) =>
                      setExtraFeeForm((f) => ({ ...f, title: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 2500"
                    value={extraFeeForm.amount}
                    onChange={(e) =>
                      setExtraFeeForm((f) => ({ ...f, amount: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Remark</label>
                  <input
                    type="text"
                    placeholder="Reason / details"
                    value={extraFeeForm.remark}
                    onChange={(e) =>
                      setExtraFeeForm((f) => ({ ...f, remark: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={submitting || selectedIds.length === 0}
                    className="w-full rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    {submitting
                      ? "Allocating..."
                      : `Allocate to ${selectedIds.length} Selected`}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Students Table Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">
                Student Fee Records ({hasFetched ? `${records.length} Students` : "Click Fetch Students"})
              </h3>
              {(activeTab === "facility" || activeTab === "extra") && hasFetched && records.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  {selectedIds.length === records.length ? "Clear Selection" : "Select All Students"}
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                  <tr>
                    {(activeTab === "facility" || activeTab === "extra") && (
                      <th className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={toggleSelectAll}
                          className="inline-flex items-center text-slate-700 hover:text-slate-900"
                        >
                          {records.length > 0 && selectedIds.length === records.length ? (
                            <CheckSquare className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </th>
                    )}
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Roll No.</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3 text-right">Academic</th>
                    <th className="px-4 py-3 text-right">Hostel / Trans.</th>
                    <th className="px-4 py-3 text-right">Extra</th>
                    <th className="px-4 py-3 text-right">Discount (₹)</th>
                    <th className="px-4 py-3 text-right">Net Paid</th>
                    <th className="px-4 py-3 text-right">Due / Excess</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-center">Ledger</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loading ? (
                    <tr>
                      <td colSpan="12" className="px-4 py-10 text-center text-slate-500">
                        Loading student records...
                      </td>
                    </tr>
                  ) : !hasFetched ? (
                    <tr>
                      <td colSpan="12" className="px-4 py-12 text-center text-slate-500">
                        Select filters above and click{" "}
                        <strong className="text-blue-700">Fetch Students</strong> to load records.
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan="12" className="px-4 py-10 text-center text-slate-500">
                        No students found for the current filters.
                      </td>
                    </tr>
                  ) : (
                    records.map(({ student, fee }, idx) => {
                      const isChecked = selectedIds.includes(student._id);
                      const facilityTotal =
                        (fee.hostelFee?.isAssigned ? Number(fee.hostelFee.amount || 0) : 0) +
                        (fee.transportFee?.isAssigned ? Number(fee.transportFee.amount || 0) : 0);
                      const extraTotal = (fee.extraFees || []).reduce(
                        (s, ex) => s + Number(ex.amount || 0),
                        0
                      );
                      return (
                        <tr
                          key={student._id}
                          className={`hover:bg-blue-50/30 ${isChecked ? "bg-blue-50/60" : ""}`}
                        >
                          {(activeTab === "facility" || activeTab === "extra") && (
                            <td className="px-4 py-3 text-center">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelect(student._id)}
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              />
                            </td>
                          )}
                          <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                            {student.rollno}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              {getAvatarSrc(student.avtar) ? (
                                <img
                                  src={getAvatarSrc(student.avtar)}
                                  alt={student.name}
                                  className="h-8 w-8 rounded-full object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">
                                  {(student.name || "ST").slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-slate-900">{student.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  {student.year} &bull; {student.batch} &bull; Sec {student.section}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-medium">
                            {formatINR(fee.academicFee?.amount)}
                          </td>
                          <td className="px-4 py-3 text-right">{formatINR(facilityTotal)}</td>
                          <td className="px-4 py-3 text-right">{formatINR(extraTotal)}</td>
                          <td className="px-4 py-3 text-right text-amber-700 font-semibold">
                            {fee.totalDiscount > 0 ? `-${formatINR(fee.totalDiscount)}` : "₹0"}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                            {formatINR(fee.netPaid)}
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
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => setLedgerTarget({ student, fee })}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      <FeeLedgerModal
        isOpen={Boolean(ledgerTarget)}
        onClose={() => setLedgerTarget(null)}
        student={ledgerTarget?.student}
        fee={ledgerTarget?.fee}
      />
    </div>
  );
};

export default DirectorFeeManagement;
