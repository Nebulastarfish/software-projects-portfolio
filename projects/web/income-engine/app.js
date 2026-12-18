// IncomeForge - Core Application Engine
// State Management & Interactive Dashboard Logic

const STORAGE_KEY = "income_engine_v1_state";

const DEFAULT_STATE = {
  targetMRR: 5000,
  currentMRR: 350,
  currency: "$",
  streak: 3,
  lastCompletedDate: null,
  activeTab: "overview",
  incomeStreams: [
    { id: "stream-1", name: "AI Automation Agent for Local Clinics", type: "Active", amount: 250, status: "Generating", notes: "Monthly maintenance retainer" },
    { id: "stream-2", name: "YouTube Shorts (Tech Tools)", type: "Semi-Passive", amount: 100, status: "Generating", notes: "Amazon / SaaS affiliate links" },
    { id: "stream-3", name: "Developer Next.js Boilerplate", type: "Passive", amount: 0, status: "In Progress", notes: "Gumroad product in testing" }
  ],
  dailyTasks: [
    { id: "task-1", text: "Send 5 cold outreach messages to targeted businesses", completed: false, isRga: true },
    { id: "task-2", text: "Post 1 high-retention Short / Reel with pinned affiliate link", completed: false, isRga: true },
    { id: "task-3", text: "Ship 1 feature or polish landing page demo", completed: false, isRga: true },
    { id: "task-4", text: "Engage with 10 potential customers on Reddit / X / LinkedIn", completed: false, isRga: true },
    { id: "task-5", text: "Review analytics and update revenue metrics", completed: false, isRga: false }
  ],
  savedIdeas: [
    { id: "idea-1", name: "AI Invoice Parser for Shopify Sellers", demand: 8, speed: 7, advantage: 6, margin: 9, score: 75, verdict: "Viable (Refine First)", date: "2026-09-20" }
  ]
};

class IncomeApp {
  constructor() {
    this.state = this.loadState();
    this.compoundChart = null;
    this.streamChart = null;
    this.init();
  }

  loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_STATE, ...JSON.parse(saved) } : DEFAULT_STATE;
    } catch (e) {
      console.warn("Could not load from localStorage, using defaults", e);
      return DEFAULT_STATE;
    }
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error("Failed to save state to localStorage", e);
    }
  }

  init() {
    this.setupNavigation();
    this.renderOverview();
    this.renderPlaybooks();
    this.initCalculators();
    this.renderDailyTasks();
    this.renderIdeas();
    this.renderStreams();
    this.setupModalsAndEvents();
  }

  setupNavigation() {
    const navItems = document.querySelectorAll(".nav-btn");
    navItems.forEach(btn => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        this.switchTab(tab);
      });
    });
  }

  switchTab(tabName) {
    this.state.activeTab = tabName;
    document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
    document.querySelectorAll(".nav-btn").forEach(b => {
      b.classList.remove("bg-slate-800", "text-emerald-400", "font-semibold");
      b.classList.add("text-slate-400");
    });

    const activeEl = document.getElementById(`tab-${tabName}`);
    if (activeEl) activeEl.classList.remove("hidden");

    const activeBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
    if (activeBtn) {
      activeBtn.classList.add("bg-slate-800", "text-emerald-400", "font-semibold");
      activeBtn.classList.remove("text-slate-400");
    }

    if (tabName === "overview") {
      this.renderOverview();
    } else if (tabName === "calculators") {
      this.updateCompoundChart();
    }
  }

  // --- COMMAND CENTER / OVERVIEW ---
  renderOverview() {
    const totalCurrent = this.state.incomeStreams.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
    this.state.currentMRR = totalCurrent;
    this.saveState();

    const target = this.state.targetMRR || 1000;
    const progress = Math.min(100, Math.round((totalCurrent / target) * 100));
    const dailyTarget = Math.max(0, Math.round((target - totalCurrent) / 30));

    // Stats updates
    const currentMRREl = document.getElementById("stat-current-mrr");
    const targetMRREl = document.getElementById("stat-target-mrr");
    const progressPctEl = document.getElementById("stat-progress-pct");
    const progressBar = document.getElementById("overview-progress-bar");
    const dailyTargetEl = document.getElementById("stat-daily-target");
    const streakEl = document.getElementById("stat-streak");

    if (currentMRREl) currentMRREl.textContent = `${this.state.currency}${totalCurrent.toLocaleString()}/mo`;
    if (targetMRREl) targetMRREl.textContent = `${this.state.currency}${target.toLocaleString()}/mo`;
    if (progressPctEl) progressPctEl.textContent = `${progress}% Achieved`;
    if (progressBar) progressBar.style.width = `${progress}%`;
    if (dailyTargetEl) dailyTargetEl.textContent = `${this.state.currency}${dailyTarget.toLocaleString()}/day`;
    if (streakEl) streakEl.textContent = `${this.state.streak} Days 🔥`;

    // Milestones
    this.renderMilestones(totalCurrent);
    this.renderStreamBreakdownChart();
  }

  renderMilestones(current) {
    const milestones = [
      { name: "First $1K", amount: 1000, desc: "Proof of Concept & Validation" },
      { name: "$5K Freedom", amount: 5000, desc: "Full-Time Replacement Level" },
      { name: "$10K Scale", amount: 10000, desc: "High-Leverage Scaling Phase" },
      { name: "$25K+ Empire", amount: 25000, desc: "Compounding Wealth Machine" }
    ];

    const container = document.getElementById("milestones-container");
    if (!container) return;

    container.innerHTML = milestones.map(m => {
      const unlocked = current >= m.amount;
      return `
        <div class="p-4 rounded-xl border ${unlocked ? 'bg-emerald-950/30 border-emerald-500/50' : 'bg-slate-900/60 border-slate-800'} transition-all">
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-semibold ${unlocked ? 'text-emerald-400' : 'text-slate-400'}">${m.name}</span>
            <span class="text-xs px-2 py-0.5 rounded-full ${unlocked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}">
              ${unlocked ? 'Unlocked 🏆' : `${Math.round((current / m.amount) * 100)}%`}
            </span>
          </div>
          <p class="text-xs text-slate-400">${m.desc}</p>
          <div class="mt-3 w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div class="bg-emerald-500 h-full rounded-full transition-all duration-500" style="width: ${Math.min(100, (current / m.amount) * 100)}%"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  renderStreamBreakdownChart() {
    const canvas = document.getElementById("stream-donut-chart");
    if (!canvas) return;

    const streams = this.state.incomeStreams;
    const labels = streams.map(s => s.name);
    const data = streams.map(s => Number(s.amount) || 0);

    if (this.streamChart) {
      this.streamChart.destroy();
    }

    const ctx = canvas.getContext("2d");
    this.streamChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: labels.length ? labels : ["No Streams Yet"],
        datasets: [{
          data: data.length && data.some(v => v > 0) ? data : [1],
          backgroundColor: ["#10b981", "#06b6d4", "#8b5cf6", "#f59e0b", "#ec4899", "#64748b"],
          borderWidth: 2,
          borderColor: "#0f172a"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom", labels: { color: "#94a3b8", font: { size: 11 } } }
        },
        cutout: "70%"
      }
    });
  }

  // --- PLAYBOOKS VIEW ---
  renderPlaybooks() {
    const container = document.getElementById("playbooks-container");
    if (!container || typeof PLAYBOOKS_DATA === "undefined") return;

    container.innerHTML = PLAYBOOKS_DATA.map(p => `
      <div class="bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all rounded-2xl p-6 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-${p.tagColor}-500/10 text-${p.tagColor}-400 border border-${p.tagColor}-500/30">
              ${p.tag}
            </span>
            <span class="text-xs text-slate-400">Time: <strong class="text-slate-200">${p.timeToFirstDollar}</strong></span>
          </div>
          <h3 class="text-lg font-bold text-white mb-2">${p.title}</h3>
          <p class="text-xs text-slate-400 mb-4 leading-relaxed">${p.overview}</p>

          <div class="grid grid-cols-2 gap-2 p-3 bg-slate-950/60 rounded-xl mb-4 text-xs">
            <div>
              <span class="text-slate-500 block">Potential MRR:</span>
              <span class="font-semibold text-emerald-400">${p.potentialMRR}</span>
            </div>
            <div>
              <span class="text-slate-500 block">Difficulty:</span>
              <span class="font-semibold text-slate-200">${p.difficulty}</span>
            </div>
          </div>

          <div class="space-y-3 mb-4">
            <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Execution Steps:</h4>
            ${p.steps.map(s => `
              <div class="flex items-start gap-2.5 text-xs text-slate-300">
                <span class="w-5 h-5 rounded-full bg-slate-800 text-emerald-400 flex items-center justify-center font-bold flex-shrink-0 text-[10px] mt-0.5">${s.step}</span>
                <div>
                  <strong class="text-slate-100">${s.title}:</strong>
                  <span class="text-slate-400 block mt-0.5">${s.detail}</span>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <div>
          ${p.templates && p.templates.length ? `
            <div class="mt-4 pt-4 border-t border-slate-800">
              <button class="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center justify-center gap-2 transition" onclick="app.showTemplateModal('${p.id}')">
                <span>📋 View Templates & Prompts</span>
              </button>
            </div>
          ` : ''}
        </div>
      </div>
    `).join("");
  }

  showTemplateModal(playbookId) {
    const playbook = PLAYBOOKS_DATA.find(p => p.id === playbookId);
    if (!playbook || !playbook.templates) return;

    const modalTitle = document.getElementById("template-modal-title");
    const modalContent = document.getElementById("template-modal-content");
    const modal = document.getElementById("template-modal");

    if (modalTitle) modalTitle.textContent = `${playbook.title} - Templates`;
    if (modalContent) {
      modalContent.innerHTML = playbook.templates.map((t, idx) => `
        <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 mb-4">
          <div class="flex items-center justify-between mb-2">
            <h5 class="text-sm font-semibold text-emerald-400">${t.title}</h5>
            <button class="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-slate-200 transition" onclick="app.copyToClipboard(document.getElementById('template-text-${idx}').innerText)">Copy</button>
          </div>
          <pre id="template-text-${idx}" class="text-xs text-slate-300 font-mono whitespace-pre-wrap leading-relaxed select-all">${t.content}</pre>
        </div>
      `).join("");
    }
    if (modal) modal.classList.remove("hidden");
  }

  copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
      this.showToast("Copied to clipboard!");
    }).catch(() => {
      this.showToast("Copied text!");
    });
  }

  showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove("opacity-0", "translate-y-4");
    setTimeout(() => {
      toast.classList.add("opacity-0", "translate-y-4");
    }, 2500);
  }

  // --- CALCULATORS ---
  initCalculators() {
    // 1. SaaS Calculator inputs
    const saasPrice = document.getElementById("calc-saas-price");
    const saasTarget = document.getElementById("calc-saas-target");
    const saasConv = document.getElementById("calc-saas-conv");

    const updateSaas = () => {
      const price = parseFloat(saasPrice?.value) || 29;
      const target = parseFloat(saasTarget?.value) || 5000;
      const conv = (parseFloat(saasConv?.value) || 2) / 100;

      const customersNeeded = Math.ceil(target / price);
      const visitorsNeeded = Math.ceil(customersNeeded / conv);
      const arr = target * 12;

      document.getElementById("calc-saas-customers").textContent = customersNeeded.toLocaleString();
      document.getElementById("calc-saas-visitors").textContent = visitorsNeeded.toLocaleString();
      document.getElementById("calc-saas-arr").textContent = `${this.state.currency}${arr.toLocaleString()}`;
    };

    [saasPrice, saasTarget, saasConv].forEach(el => el?.addEventListener("input", updateSaas));
    updateSaas();

    // 2. Video / Content Calculator
    const viewsEl = document.getElementById("calc-video-views");
    const rpmEl = document.getElementById("calc-video-rpm");
    const affClicksEl = document.getElementById("calc-video-aff-clicks");
    const affCommEl = document.getElementById("calc-video-aff-comm");

    const updateVideo = () => {
      const dailyViews = parseFloat(viewsEl?.value) || 10000;
      const rpm = parseFloat(rpmEl?.value) || 0.12;
      const affDailySales = parseFloat(affClicksEl?.value) || 2;
      const affCommission = parseFloat(affCommEl?.value) || 45;

      const monthlyViews = dailyViews * 30;
      const adRevenue = (monthlyViews / 1000) * rpm;
      const affiliateRevenue = affDailySales * affCommission * 30;
      const totalEstimated = adRevenue + affiliateRevenue;

      document.getElementById("calc-video-ad-rev").textContent = `${this.state.currency}${Math.round(adRevenue).toLocaleString()}`;
      document.getElementById("calc-video-aff-rev").textContent = `${this.state.currency}${Math.round(affiliateRevenue).toLocaleString()}`;
      document.getElementById("calc-video-total-rev").textContent = `${this.state.currency}${Math.round(totalEstimated).toLocaleString()}`;
    };

    [viewsEl, rpmEl, affClicksEl, affCommEl].forEach(el => el?.addEventListener("input", updateVideo));
    updateVideo();

    // 3. Compound Reinvestment Simulation
    const initialCapEl = document.getElementById("calc-comp-init");
    const monthlyAddEl = document.getElementById("calc-comp-monthly");
    const annualRateEl = document.getElementById("calc-comp-rate");
    const yearsEl = document.getElementById("calc-comp-years");

    const triggerCompound = () => this.updateCompoundChart();
    [initialCapEl, monthlyAddEl, annualRateEl, yearsEl].forEach(el => el?.addEventListener("input", triggerCompound));
  }

  updateCompoundChart() {
    const initial = parseFloat(document.getElementById("calc-comp-init")?.value) || 1000;
    const monthly = parseFloat(document.getElementById("calc-comp-monthly")?.value) || 500;
    const annualRate = (parseFloat(document.getElementById("calc-comp-rate")?.value) || 12) / 100;
    const years = parseInt(document.getElementById("calc-comp-years")?.value) || 5;

    const labels = [];
    const investedData = [];
    const totalWealthData = [];

    let currentWealth = initial;
    let totalInvested = initial;
    const monthlyRate = annualRate / 12;

    for (let yr = 1; yr <= years; yr++) {
      for (let m = 1; m <= 12; m++) {
        currentWealth = (currentWealth + monthly) * (1 + monthlyRate);
        totalInvested += monthly;
      }
      labels.push(`Year ${yr}`);
      investedData.push(Math.round(totalInvested));
      totalWealthData.push(Math.round(currentWealth));
    }

    document.getElementById("calc-comp-final-wealth").textContent = `${this.state.currency}${Math.round(currentWealth).toLocaleString()}`;
    document.getElementById("calc-comp-final-interest").textContent = `${this.state.currency}${Math.round(currentWealth - totalInvested).toLocaleString()}`;

    const canvas = document.getElementById("compound-line-chart");
    if (!canvas) return;

    if (this.compoundChart) {
      this.compoundChart.destroy();
    }

    const ctx = canvas.getContext("2d");
    this.compoundChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Total Compounded Wealth",
            data: totalWealthData,
            borderColor: "#10b981",
            backgroundColor: "rgba(16, 185, 129, 0.1)",
            fill: true,
            tension: 0.3
          },
          {
            label: "Total Principal Invested",
            data: investedData,
            borderColor: "#64748b",
            borderDash: [5, 5],
            tension: 0.1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: "#94a3b8" } }
        },
        scales: {
          x: { grid: { color: "#1e293b" }, ticks: { color: "#94a3b8" } },
          y: { grid: { color: "#1e293b" }, ticks: { color: "#94a3b8" } }
        }
      }
    });
  }

  // --- DAILY EXECUTION MATRIX ---
  renderDailyTasks() {
    const container = document.getElementById("daily-tasks-container");
    if (!container) return;

    const completedCount = this.state.dailyTasks.filter(t => t.completed).length;
    const totalCount = this.state.dailyTasks.length;
    const progressPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

    const progressEl = document.getElementById("daily-tasks-progress");
    if (progressEl) progressEl.textContent = `${completedCount}/${totalCount} Completed (${progressPct}%)`;

    container.innerHTML = this.state.dailyTasks.map(t => `
      <div class="flex items-center justify-between p-3.5 rounded-xl border ${t.completed ? 'bg-slate-900/40 border-slate-800/60 opacity-60' : 'bg-slate-900 border-slate-800'} transition">
        <label class="flex items-center gap-3 cursor-pointer flex-1">
          <input type="checkbox" class="w-4 h-4 rounded text-emerald-500 bg-slate-800 border-slate-700 focus:ring-emerald-500 focus:ring-offset-slate-900" 
            ${t.completed ? 'checked' : ''} onchange="app.toggleTask('${t.id}')">
          <span class="text-xs ${t.completed ? 'line-through text-slate-500' : 'text-slate-200'}">${t.text}</span>
        </label>
        <div class="flex items-center gap-2">
          ${t.isRga ? '<span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">RGA</span>' : ''}
          <button class="text-slate-600 hover:text-rose-400 text-xs px-1.5" onclick="app.deleteTask('${t.id}')">✕</button>
        </div>
      </div>
    `).join("");
  }

  toggleTask(taskId) {
    const task = this.state.dailyTasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      this.saveState();
      this.renderDailyTasks();
    }
  }

  addNewTask() {
    const input = document.getElementById("new-task-input");
    const isRga = document.getElementById("new-task-rga")?.checked || false;
    if (!input || !input.value.trim()) return;

    this.state.dailyTasks.push({
      id: "task-" + Date.now(),
      text: input.value.trim(),
      completed: false,
      isRga: isRga
    });
    input.value = "";
    this.saveState();
    this.renderDailyTasks();
  }

  deleteTask(taskId) {
    this.state.dailyTasks = this.state.dailyTasks.filter(t => t.id !== taskId);
    this.saveState();
    this.renderDailyTasks();
  }

  resetDailyTasks() {
    this.state.dailyTasks.forEach(t => t.completed = false);
    this.saveState();
    this.renderDailyTasks();
    this.showToast("Daily tasks reset!");
  }

  // --- IDEA VIABILITY SCORECARD ---
  renderIdeas() {
    const container = document.getElementById("saved-ideas-container");
    if (!container) return;

    if (!this.state.savedIdeas || !this.state.savedIdeas.length) {
      container.innerHTML = `<p class="text-xs text-slate-500 italic p-4 text-center">No ideas scored yet. Score an idea above to evaluate viability!</p>`;
      return;
    }

    container.innerHTML = this.state.savedIdeas.map(i => `
      <div class="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
        <div>
          <h4 class="text-sm font-bold text-white mb-1">${i.name}</h4>
          <div class="flex items-center gap-3 text-xs text-slate-400">
            <span>Score: <strong class="text-emerald-400">${i.score}/100</strong></span>
            <span>Verdict: <strong class="text-slate-200">${i.verdict}</strong></span>
            <span class="text-slate-600">${i.date}</span>
          </div>
        </div>
        <button class="text-slate-600 hover:text-rose-400 text-xs px-2 py-1" onclick="app.deleteIdea('${i.id}')">Delete</button>
      </div>
    `).join("");
  }

  calculateIdeaScore() {
    const name = document.getElementById("idea-name")?.value.trim() || "Untitled Idea";
    const demand = parseInt(document.getElementById("score-demand")?.value) || 5;
    const speed = parseInt(document.getElementById("score-speed")?.value) || 5;
    const advantage = parseInt(document.getElementById("score-advantage")?.value) || 5;
    const margin = parseInt(document.getElementById("score-margin")?.value) || 5;

    // Weighted formula: Demand 30%, Speed 25%, Advantage 25%, Margin 20%
    const totalScore = Math.round((demand * 3.0) + (speed * 2.5) + (advantage * 2.5) + (margin * 2.0));

    let verdict = "High Risk / Reconsider";
    let badgeClass = "text-rose-400 bg-rose-500/10 border-rose-500/30";

    if (totalScore >= 75) {
      verdict = "🚀 High Probability (Build & Launch Now)";
      badgeClass = "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";
    } else if (totalScore >= 60) {
      verdict = "⚡ Viable (Refine Distribution First)";
      badgeClass = "text-amber-400 bg-amber-500/10 border-amber-500/30";
    }

    const scoreDisplay = document.getElementById("current-idea-score");
    const verdictDisplay = document.getElementById("current-idea-verdict");

    if (scoreDisplay) scoreDisplay.textContent = `${totalScore}/100`;
    if (verdictDisplay) {
      verdictDisplay.textContent = verdict;
      verdictDisplay.className = `text-xs px-3 py-1 rounded-full font-semibold border ${badgeClass}`;
    }

    return { name, demand, speed, advantage, margin, score: totalScore, verdict };
  }

  saveCurrentIdea() {
    const ideaData = this.calculateIdeaScore();
    this.state.savedIdeas.unshift({
      id: "idea-" + Date.now(),
      ...ideaData,
      date: new Date().toISOString().split("T")[0]
    });
    this.saveState();
    this.renderIdeas();
    this.showToast("Idea evaluation saved!");
  }

  deleteIdea(ideaId) {
    this.state.savedIdeas = this.state.savedIdeas.filter(i => i.id !== ideaId);
    this.saveState();
    this.renderIdeas();
  }

  // --- INCOME STREAMS VIEW ---
  renderStreams() {
    const container = document.getElementById("streams-list-container");
    if (!container) return;

    container.innerHTML = this.state.incomeStreams.map(s => `
      <tr class="border-b border-slate-800/80 hover:bg-slate-900/50 transition text-xs">
        <td class="py-3 px-4 font-semibold text-white">${s.name}</td>
        <td class="py-3 px-4">
          <span class="px-2 py-0.5 rounded-full ${s.type === 'Passive' ? 'bg-purple-500/20 text-purple-300' : s.type === 'Semi-Passive' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-amber-500/20 text-amber-300'}">
            ${s.type}
          </span>
        </td>
        <td class="py-3 px-4 font-mono text-emerald-400 font-bold">${this.state.currency}${Number(s.amount).toLocaleString()}/mo</td>
        <td class="py-3 px-4">
          <span class="px-2 py-0.5 rounded-full ${s.status === 'Generating' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${s.status}
          </span>
        </td>
        <td class="py-3 px-4 text-slate-400">${s.notes || '-'}</td>
        <td class="py-3 px-4 text-right">
          <button class="text-rose-400 hover:text-rose-300 text-xs" onclick="app.deleteStream('${s.id}')">Delete</button>
        </td>
      </tr>
    `).join("");
  }

  addNewStream() {
    const name = document.getElementById("stream-name")?.value.trim();
    const type = document.getElementById("stream-type")?.value;
    const amount = parseFloat(document.getElementById("stream-amount")?.value) || 0;
    const status = document.getElementById("stream-status")?.value;
    const notes = document.getElementById("stream-notes")?.value.trim() || "";

    if (!name) return;

    this.state.incomeStreams.push({
      id: "stream-" + Date.now(),
      name, type, amount, status, notes
    });

    document.getElementById("stream-name").value = "";
    document.getElementById("stream-amount").value = "";
    document.getElementById("stream-notes").value = "";

    this.saveState();
    this.renderStreams();
    this.renderOverview();
    this.showToast("Income stream added!");
  }

  deleteStream(streamId) {
    this.state.incomeStreams = this.state.incomeStreams.filter(s => s.id !== streamId);
    this.saveState();
    this.renderStreams();
    this.renderOverview();
  }

  // --- SETTINGS & EXPORT / IMPORT ---
  setupModalsAndEvents() {
    // Sliders in scorecard
    ["score-demand", "score-speed", "score-advantage", "score-margin"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", (e) => {
        const valSpan = document.getElementById(`${id}-val`);
        if (valSpan) valSpan.textContent = e.target.value;
        this.calculateIdeaScore();
      });
    });

    // Close modals
    document.getElementById("close-template-modal")?.addEventListener("click", () => {
      document.getElementById("template-modal")?.classList.add("hidden");
    });
  }

  exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.state, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `income_engine_backup_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    this.showToast("Data exported successfully!");
  }

  importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        this.state = { ...DEFAULT_STATE, ...parsed };
        this.saveState();
        location.reload();
      } catch (err) {
        alert("Invalid JSON backup file.");
      }
    };
    reader.readAsText(file);
  }
}

// Global instance
let app;
window.addEventListener("DOMContentLoaded", () => {
  app = new IncomeApp();
});
