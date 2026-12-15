import React, { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { backendUrl } from "@/App";

const AccountsLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await axios.post(backendUrl + "/api/loginAccounts", {
        email,
        password,
      });

      if (response.data.sucess) {
        localStorage.setItem("accountsToken", response.data.adminToken);
        toast.success(response.data.message);
        setEmail("");
        setPassword("");
        navigate("/accounts");
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "An unexpected error occurred";
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl grid md:grid-cols-2 shadow-2xl rounded-2xl overflow-hidden bg-white">
        <div className="p-8 md:p-10 bg-slate-900 text-white flex flex-col justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-emerald-300">
              Finance &amp; Billing
            </p>
            <h1 className="mt-4 text-3xl font-semibold">Accounts Portal</h1>
            <p className="mt-3 text-slate-300 text-sm leading-relaxed">
              Manage fee deposits, student discounts, advance credits, refunds,
              and financial ledgers across all batches.
            </p>
          </div>
          <div className="mt-10">
            <p className="text-xs text-slate-400">Looking for another portal?</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="text-emerald-300 hover:text-white"
              >
                Admin Login
              </button>
              <span className="text-slate-600">|</span>
              <button
                type="button"
                onClick={() => navigate("/directorlogin")}
                className="text-emerald-300 hover:text-white"
              >
                Director Login
              </button>
              <span className="text-slate-600">|</span>
              <button
                type="button"
                onClick={() => navigate("/deanlogin")}
                className="text-emerald-300 hover:text-white"
              >
                Dean Login
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 md:p-10 flex flex-col gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">
              Accounts Sign in
            </h2>
            <p className="text-sm text-slate-500">
              Use accounts credentials to continue.
            </p>
          </div>

          <label
            htmlFor="accounts-email"
            className="text-sm font-medium text-slate-700"
          >
            Email
          </label>
          <input
            id="accounts-email"
            type="email"
            required
            placeholder="accounts@rkgitm.ac.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />

          <label
            htmlFor="accounts-password"
            className="text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <input
            id="accounts-password"
            type="password"
            required
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />

          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 rounded-lg bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition"
          >
            {isLoading ? "Signing in..." : "Sign in to Accounts"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AccountsLogin;
