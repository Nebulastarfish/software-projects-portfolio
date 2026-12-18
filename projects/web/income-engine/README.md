# IncomeForge - Wealth & Monetization Engine ⚡

An interactive, high-leverage dashboard and execution matrix built to help engineers and creators plan, launch, track, and scale online income streams.

---

## 🚀 Quick Start

### Option 1: One-Click Launch (Windows)
Double-click `launch.bat` in this folder. It will instantly launch the application in your default browser.

### Option 2: Open in Browser
Double-click `index.html` directly or open it with any web browser (Chrome, Brave, Edge).

### Option 3: Local Dev Server (Optional)
If you prefer running a local server:
```powershell
python -m http.server 8080
# Or using npx:
npx serve .
```
Then visit: `http://localhost:8080`

---

## 🛠 Features & Modules

1. **📊 Command Center (Overview)**:
   - Tracks your Net Target MRR and current earnings.
   - Milestone progress badges: $1K (Validation) → $5K (Freedom) → $10K (Scale) → $25K+ (Empire).
   - Real-time daily target computation (`(Target - Current) / 30`).
   - Dynamic doughnut chart displaying cashflow diversification across income streams.

2. **📖 Monetization Playbooks**:
   - Curated step-by-step blueprints covering:
     - **AI Micro-SaaS & Workflow Agents** (Tech stack, validation test, cold outreach).
     - **Faceless YouTube Shorts & Video Automation** (Niches, AI script prompts, monetization stacking).
     - **High-Ticket AI Automation Consulting** (B2B offer packaging, lead audits, retainer pricing).
     - **Digital Products & Dev Toolkits** (Templates, boilerplates, sales copy).
     - **Programmatic SEO & Micro-Directories** (Data scraping, long-tail ranking, directory sponsors).
   - Clickable **"View Templates & Prompts"** modal with 1-click clipboard copy.

3. **🧮 ROI & Growth Simulators**:
   - **Micro-SaaS Subscription Planner**: Calculates required paying customers and website visitors needed from price point and target revenue.
   - **Shorts & Video Monetization**: Simulates daily views, RPM earnings, affiliate commissions, and total monthly income.
   - **Compound Wealth & Reinvestment Engine**: Dynamic Chart.js line graph projecting multi-year compounding growth based on initial capital, monthly additions, and annual return.

4. **⚡ Daily Execution Matrix (RGAs)**:
   - Tracks high-leverage Revenue-Generating Activities (RGAs).
   - Dynamic completion progress bar and streak tracker.
   - Ability to add custom tasks, mark as RGA, and reset daily.

5. **💡 Idea Viability Scorecard**:
   - Evaluates business and software ideas using a weighted 4-factor formula:
     - *Market Demand & Pain (30%)*
     - *Speed to Prototype (25%)*
     - *Distribution Advantage (25%)*
     - *Pricing Power & Margin (20%)*
   - Produces an automated viability verdict (High Probability / Viable / High Risk).
   - Saves evaluated concepts locally.

6. **💵 Income Streams Management**:
   - Full CRUD management of individual income streams with leverage type (Active, Semi-Passive, Passive) and monthly run-rate.

7. **💾 Persistence & Backup**:
   - All state is automatically persisted in your browser's `localStorage`.
   - Built-in **Export JSON** and **Import JSON** buttons to backup or transfer data.

---

## 📂 File Structure

```text
income_engine/
├── index.html       # Single-page dashboard UI (Tailwind CSS, Chart.js)
├── app.js           # Core state management, calculators, and event handlers
├── playbooks.js     # Curated database of blueprints, prompts, and cold outreach copy
├── launch.bat       # Windows 1-click launcher
└── README.md        # Documentation and guide
```
