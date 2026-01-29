"use client";

import { useState, useEffect } from "react";

// Mock data
const kpiData = {
  diversityScore: 72,
  diversityChange: 3.2,
  genderRatio: { male: 58, female: 40, other: 2 },
  payGap: 4.8,
  payGapChange: -1.2,
  turnoverRate: 12.3,
  turnoverChange: -0.8,
  inclusionScore: 78,
  inclusionChange: 5.1,
};

const departmentData = [
  { name: "エンジニアリング", female: 28, male: 70, other: 2, total: 245 },
  { name: "営業", female: 45, male: 53, other: 2, total: 180 },
  { name: "マーケティング", female: 62, male: 36, other: 2, total: 85 },
  { name: "人事", female: 72, male: 26, other: 2, total: 42 },
  { name: "経営企画", female: 35, male: 63, other: 2, total: 28 },
];

const recentInsights = [
  {
    id: 1,
    type: "warning",
    title: "エンジニアリング部門の女性比率が低下",
    description: "過去3ヶ月で2.3%低下しています。採用パイプラインの見直しを推奨します。",
    time: "2時間前",
  },
  {
    id: 2,
    type: "success",
    title: "給与格差が改善",
    description: "全社の性別給与格差が前年比1.2%改善しました。",
    time: "1日前",
  },
  {
    id: 3,
    type: "info",
    title: "新入社員の多様性が向上",
    description: "今四半期の新入社員の多様性スコアが15%向上しました。",
    time: "3日前",
  },
];

const trendData = [
  { month: "7月", score: 65 },
  { month: "8月", score: 67 },
  { month: "9月", score: 68 },
  { month: "10月", score: 69 },
  { month: "11月", score: 71 },
  { month: "12月", score: 72 },
];

// Icons as components
const Icons = {
  Sun: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  ),
  Moon: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  ),
  Users: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  DollarSign: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  TrendingDown: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>
    </svg>
  ),
  Heart: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  ),
  Sparkles: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>
    </svg>
  ),
  ArrowRight: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
    </svg>
  ),
  Bell: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  FileText: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  Upload: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  CheckCircle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  Info: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
  ChevronRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
};

export default function Home() {
  const [isDark, setIsDark] = useState(false);
  const [aiQuery, setAiQuery] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState("");

  useEffect(() => {
    // Check system preference on mount
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const savedTheme = localStorage.getItem("theme");
    const shouldBeDark = savedTheme ? savedTheme === "dark" : prefersDark;
    setIsDark(shouldBeDark);
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, []);

  const toggleTheme = () => {
    const newValue = !isDark;
    setIsDark(newValue);
    document.documentElement.classList.toggle("dark", newValue);
    localStorage.setItem("theme", newValue ? "dark" : "light");
  };

  const handleAiQuery = async () => {
    if (!aiQuery.trim()) return;
    setIsAiLoading(true);
    setTimeout(() => {
      setAiResponse(
        `「${aiQuery}」についての分析結果:\n\n現在の女性管理職比率は23.5%で、業界平均の20.1%を上回っています。特にマーケティング部門では35%と高い水準を維持しています。一方、エンジニアリング部門では12%と改善の余地があります。`
      );
      setIsAiLoading(false);
    }, 1500);
  };

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{ background: "var(--bg-primary)" }}
    >
      {/* Header */}
      <header
        className="sticky top-0 z-50 glass"
        style={{ borderBottom: "1px solid var(--border-primary)" }}
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: "var(--accent-gradient)" }}
              >
                <span className="text-white font-bold text-base">D</span>
              </div>
              <span
                className="text-lg font-bold tracking-tight"
                style={{ color: "var(--text-primary)" }}
              >
                DEI Analytics
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              {["ダッシュボード", "分析", "レポート", "設定"].map((item, i) => (
                <a
                  key={item}
                  href="#"
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                  style={{
                    color: i === 0 ? "var(--accent-primary)" : "var(--text-secondary)",
                    background: i === 0 ? "var(--bg-tertiary)" : "transparent",
                  }}
                >
                  {item}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl transition-all duration-200 hover:scale-105"
                style={{
                  background: "var(--bg-tertiary)",
                  color: "var(--text-secondary)"
                }}
                aria-label="Toggle theme"
              >
                {isDark ? <Icons.Sun /> : <Icons.Moon />}
              </button>
              <button
                className="p-2.5 rounded-xl transition-all duration-200 relative"
                style={{
                  background: "var(--bg-tertiary)",
                  color: "var(--text-secondary)"
                }}
              >
                <Icons.Bell />
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                  style={{ background: "var(--error)" }}
                />
              </button>
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center ml-1"
                style={{ background: "var(--accent-gradient)" }}
              >
                <span className="text-white text-sm font-semibold">田</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Page Header */}
        <div className="mb-10 animate-slide-up">
          <h1
            className="text-3xl font-bold tracking-tight mb-2"
            style={{ color: "var(--text-primary)" }}
          >
            ダッシュボード
          </h1>
          <p style={{ color: "var(--text-secondary)" }}>
            組織の多様性・公平性・包括性の現状をリアルタイムで把握
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10 stagger">
          {[
            {
              label: "多様性スコア",
              value: kpiData.diversityScore,
              unit: "/100",
              change: `+${kpiData.diversityChange}%`,
              period: "前月比",
              icon: Icons.Users,
              color: "#0d9488",
              bgColor: "rgba(13, 148, 136, 0.1)"
            },
            {
              label: "賃金格差",
              value: kpiData.payGap,
              unit: "%",
              change: `${kpiData.payGapChange}%`,
              period: "前年比",
              icon: Icons.DollarSign,
              color: "#f59e0b",
              bgColor: "rgba(245, 158, 11, 0.1)"
            },
            {
              label: "離職率",
              value: kpiData.turnoverRate,
              unit: "%",
              change: `${kpiData.turnoverChange}%`,
              period: "前年比",
              icon: Icons.TrendingDown,
              color: "#ef4444",
              bgColor: "rgba(239, 68, 68, 0.1)"
            },
            {
              label: "インクルージョン",
              value: kpiData.inclusionScore,
              unit: "/100",
              change: `+${kpiData.inclusionChange}%`,
              period: "前回調査比",
              icon: Icons.Heart,
              color: "#10b981",
              bgColor: "rgba(16, 185, 129, 0.1)"
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="card p-6 group cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <span
                  className="text-sm font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {kpi.label}
                </span>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                  style={{ background: kpi.bgColor, color: kpi.color }}
                >
                  <kpi.icon />
                </div>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-4xl font-bold tracking-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  {kpi.value}
                </span>
                <span
                  className="text-lg font-medium"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {kpi.unit}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span
                  className="text-sm font-semibold"
                  style={{ color: parseFloat(kpi.change) >= 0 ? "var(--success)" : "var(--success)" }}
                >
                  {kpi.change}
                </span>
                <span
                  className="text-sm"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {kpi.period}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
          {/* Gender Chart */}
          <div className="lg:col-span-2 card p-6 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <div className="flex items-center justify-between mb-6">
              <h2
                className="text-lg font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                部門別ジェンダー構成
              </h2>
              <select
                className="input text-sm py-2 px-3 w-auto"
                style={{ minWidth: "120px" }}
              >
                <option>全部門</option>
                <option>管理職のみ</option>
              </select>
            </div>

            <div className="space-y-5">
              {departmentData.map((dept, index) => (
                <div
                  key={dept.name}
                  className="animate-slide-in"
                  style={{ animationDelay: `${0.1 * index}s` }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="text-sm font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {dept.name}
                    </span>
                    <span
                      className="text-sm tabular-nums"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      {dept.total}名
                    </span>
                  </div>
                  <div
                    className="flex h-3 rounded-full overflow-hidden"
                    style={{ background: "var(--bg-tertiary)" }}
                  >
                    <div
                      className="transition-all duration-700 ease-out"
                      style={{
                        width: `${dept.female}%`,
                        background: "var(--chart-1)",
                        borderRadius: "9999px 0 0 9999px"
                      }}
                    />
                    <div
                      className="transition-all duration-700 ease-out"
                      style={{
                        width: `${dept.male}%`,
                        background: "var(--chart-2)"
                      }}
                    />
                    <div
                      className="transition-all duration-700 ease-out"
                      style={{
                        width: `${dept.other}%`,
                        background: "var(--chart-3)",
                        borderRadius: "0 9999px 9999px 0"
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div
              className="flex items-center gap-6 mt-6 pt-5"
              style={{ borderTop: "1px solid var(--border-primary)" }}
            >
              {[
                { label: "女性", color: "var(--chart-1)" },
                { label: "男性", color: "var(--chart-2)" },
                { label: "その他", color: "var(--chart-3)" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ background: item.color }}
                  />
                  <span
                    className="text-sm"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Trend Chart */}
          <div className="card p-6 animate-slide-up" style={{ animationDelay: "0.3s" }}>
            <h2
              className="text-lg font-bold mb-6"
              style={{ color: "var(--text-primary)" }}
            >
              スコア推移
            </h2>

            <div className="h-52 flex items-end gap-3 px-2">
              {trendData.map((item, index) => (
                <div
                  key={item.month}
                  className="flex-1 flex flex-col items-center gap-3"
                >
                  <span
                    className="text-xs font-semibold tabular-nums"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {item.score}
                  </span>
                  <div
                    className="w-full rounded-t-lg transition-all duration-500 ease-out hover:opacity-80 cursor-pointer"
                    style={{
                      height: `${(item.score / 100) * 140}px`,
                      background: "var(--accent-gradient)",
                      animationDelay: `${0.1 * index}s`
                    }}
                  />
                  <span
                    className="text-xs"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {item.month}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="flex items-center justify-between mt-6 pt-5"
              style={{ borderTop: "1px solid var(--border-primary)" }}
            >
              <span
                className="text-sm"
                style={{ color: "var(--text-secondary)" }}
              >
                6ヶ月の変化
              </span>
              <span
                className="text-sm font-bold"
                style={{ color: "var(--success)" }}
              >
                +10.8%
              </span>
            </div>
          </div>
        </div>

        {/* AI & Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          {/* AI Assistant */}
          <div
            className="rounded-2xl p-6 relative overflow-hidden animate-slide-up"
            style={{
              background: "var(--accent-gradient)",
              animationDelay: "0.4s"
            }}
          >
            {/* Decorative elements */}
            <div
              className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10"
              style={{
                background: "radial-gradient(circle, white 0%, transparent 70%)",
                transform: "translate(30%, -30%)"
              }}
            />

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
                  <Icons.Sparkles />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">AIアシスタント</h2>
                  <p className="text-sm text-white/70">自然言語でデータを分析</p>
                </div>
              </div>

              <div className="relative mb-4">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAiQuery()}
                  placeholder="例: 女性管理職比率は？"
                  className="w-full bg-white/15 border border-white/20 rounded-xl px-4 py-3.5 text-white placeholder-white/50 focus:outline-none focus:border-white/40 focus:bg-white/20 transition-all"
                />
                <button
                  onClick={handleAiQuery}
                  disabled={isAiLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-white/20 rounded-lg hover:bg-white/30 transition-all disabled:opacity-50"
                >
                  {isAiLoading ? (
                    <svg className="w-5 h-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  ) : (
                    <Icons.ArrowRight />
                  )}
                </button>
              </div>

              {aiResponse && (
                <div className="bg-white/15 rounded-xl p-4 text-sm text-white/90 whitespace-pre-line mb-4 animate-fade-in">
                  {aiResponse}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {["女性管理職比率", "賃金格差の原因", "離職率が高い部門"].map((query) => (
                  <button
                    key={query}
                    onClick={() => setAiQuery(`${query}は？`)}
                    className="text-xs bg-white/15 hover:bg-white/25 text-white rounded-full px-4 py-2 transition-all"
                  >
                    {query}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Insights */}
          <div className="card p-6 animate-slide-up" style={{ animationDelay: "0.5s" }}>
            <div className="flex items-center justify-between mb-5">
              <h2
                className="text-lg font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                最近のインサイト
              </h2>
              <button
                className="text-sm font-medium flex items-center gap-1 transition-all hover:gap-2"
                style={{ color: "var(--accent-primary)" }}
              >
                すべて見る
                <Icons.ChevronRight />
              </button>
            </div>

            <div className="space-y-3">
              {recentInsights.map((insight, index) => (
                <div
                  key={insight.id}
                  className="p-4 rounded-xl cursor-pointer transition-all duration-200 hover:scale-[1.01] animate-slide-in"
                  style={{
                    background: "var(--bg-tertiary)",
                    animationDelay: `${0.1 * index}s`
                  }}
                >
                  <div className="flex gap-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background: insight.type === "warning"
                          ? "var(--warning-bg)"
                          : insight.type === "success"
                          ? "var(--success-bg)"
                          : "var(--info-bg)",
                        color: insight.type === "warning"
                          ? "var(--warning)"
                          : insight.type === "success"
                          ? "var(--success)"
                          : "var(--info)",
                      }}
                    >
                      {insight.type === "warning" ? (
                        <Icons.AlertTriangle />
                      ) : insight.type === "success" ? (
                        <Icons.CheckCircle />
                      ) : (
                        <Icons.Info />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3
                        className="text-sm font-semibold mb-1"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {insight.title}
                      </h3>
                      <p
                        className="text-sm line-clamp-2"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {insight.description}
                      </p>
                      <span
                        className="text-xs mt-2 block"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        {insight.time}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger">
          {[
            {
              title: "レポート作成",
              desc: "経営向けDEIレポートを生成",
              icon: Icons.FileText,
              color: "#0d9488",
              bgColor: "rgba(13, 148, 136, 0.1)"
            },
            {
              title: "給与分析",
              desc: "給与公平性の詳細分析",
              icon: Icons.DollarSign,
              color: "#10b981",
              bgColor: "rgba(16, 185, 129, 0.1)"
            },
            {
              title: "データ連携",
              desc: "HRISからデータをインポート",
              icon: Icons.Upload,
              color: "#3b82f6",
              bgColor: "rgba(59, 130, 246, 0.1)"
            },
          ].map((action) => (
            <button
              key={action.title}
              className="card p-5 flex items-center gap-4 text-left group"
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                style={{ background: action.bgColor, color: action.color }}
              >
                <action.icon />
              </div>
              <div>
                <h3
                  className="font-semibold mb-0.5"
                  style={{ color: "var(--text-primary)" }}
                >
                  {action.title}
                </h3>
                <p
                  className="text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {action.desc}
                </p>
              </div>
              <div
                className="ml-auto opacity-0 group-hover:opacity-100 transition-all duration-200 -translate-x-2 group-hover:translate-x-0"
                style={{ color: "var(--text-tertiary)" }}
              >
                <Icons.ChevronRight />
              </div>
            </button>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer style={{ borderTop: "1px solid var(--border-primary)" }}>
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: "var(--accent-gradient)" }}
              >
                <span className="text-white font-bold text-xs">D</span>
              </div>
              <span
                className="text-sm"
                style={{ color: "var(--text-tertiary)" }}
              >
                &copy; 2026 DEI Analytics
              </span>
            </div>
            <div className="flex items-center gap-6">
              {["プライバシーポリシー", "利用規約", "ヘルプ"].map((item) => (
                <a
                  key={item}
                  href="#"
                  className="text-sm transition-colors hover:underline"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {item}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
