// IncomeForge - Actionable Monetization Playbooks Database
const PLAYBOOKS_DATA = [
  {
    id: "ai-micro-saas",
    title: "AI Micro-SaaS & Workflow Agents",
    tag: "High Leverage",
    tagColor: "emerald",
    timeToFirstDollar: "14 - 30 Days",
    potentialMRR: "$1,000 - $15,000 / mo",
    difficulty: "Medium",
    overview: "Build razor-sharp, single-purpose software solutions solving painful manual workflows for businesses. Charge a recurring subscription ($29 - $149/mo) where the value delivered exceeds 10x the price.",
    steps: [
      {
        step: 1,
        title: "Identify a High-Pain B2B Workflow",
        detail: "Look for repetitive human labor in sales, real estate, customer support, or e-commerce. Examples: automated invoice reconciliation, AI review responder, PDF document parser to CRM, or localized SEO content generator."
      },
      {
        step: 2,
        title: "The 48-Hour Pre-Validation Test",
        detail: "Do NOT write full code before validating. Create a clean 1-page landing page (using Tailwind, Carrd, or Framer) with a 60-second interactive demo or video. Put a Stripe preorder link at $19/mo. If 5 people pay, build it."
      },
      {
        step: 3,
        title: "Lean Tech Stack for Rapid Launch",
        detail: "Frontend: HTML/Tailwind or Next.js. Backend: FastAPI or Node.js. Database: Supabase or SQLite. LLM: OpenAI / Gemini Flash API (cheap and low latency). Billing: Stripe or Lemon Squeezy."
      },
      {
        step: 4,
        title: "Distribution & First 10 Customers",
        detail: "Direct outbound on LinkedIn & X to 100 targeted decision-makers. Offer a 14-day free trial in exchange for a 15-minute onboarding call and testimonial. Launch on Product Hunt, Hacker News, and niche subreddits."
      }
    ],
    templates: [
      {
        title: "Cold LinkedIn / Email Pitch for Beta Users",
        content: `Hey [First Name],\n\nNoticed you're leading [Team/Operation] at [Company]. Most teams spend 5-10 hours weekly manually handling [Painful Task, e.g., organizing client inquiries from emails into spreadsheets].\n\nI built a lightweight tool that automates this entire flow directly into [Tool/CRM] in under 30 seconds using AI.\n\nWould you be open to a 2-minute walkthrough or trying it completely free for 30 days to see if it saves your team time?\n\nBest,\n[Your Name]`
      }
    ],
    tools: ["Next.js / Vite", "Supabase", "Gemini API / Claude API", "Stripe Checkout", "PostHog Analytics"]
  },
  {
    id: "faceless-youtube-shorts",
    title: "Faceless Video Automation & Shorts",
    tag: "High Scale",
    tagColor: "cyan",
    timeToFirstDollar: "7 - 21 Days",
    potentialMRR: "$500 - $8,000 / mo",
    difficulty: "Easy - Medium",
    overview: "Harness viral short-form algorithms (YouTube Shorts, Instagram Reels, TikTok) with automated high-retention video content monetized via Affiliate Marketing, YouTube AdSense, and Brand Sponsorships.",
    steps: [
      {
        step: 1,
        title: "Select a High-RPM Niche",
        detail: "Focus on niches with high purchasing intent or curiosity: Personal Finance & Investing, AI & Tech Tools, Psychology & Human Behavior, Stoicism/Discipline, or Luxury Business Case Studies."
      },
      {
        step: 2,
        title: "AI Production Pipeline",
        detail: "1. Script: Generate 50-70 word hook-heavy scripts (Question -> Curiosity Gap -> Rapid Value -> Call-to-action).\n2. Voiceover: Natural AI voice (ElevenLabs or OpenAI Audio).\n3. Visuals: Curated B-roll, Midjourney/Flux images, or dynamic stock footage.\n4. Captions: Animated word-by-word subtitles with emoji highlights."
      },
      {
        step: 3,
        title: "Monetization Stacking",
        detail: "Don't rely solely on views! Place high-ticket affiliate links in the pinned comment (e.g. trading platforms, SaaS tools, hardware). A channel with 500k views/month can make $2,000+ through affiliate conversions alone."
      },
      {
        step: 4,
        title: "Batching & Consistency",
        detail: "Dedicate 1 day a week to batch-create 14-21 shorts. Post 2-3 videos daily at peak hours (11:00 AM, 3:00 PM, 7:00 PM). Maintain the cadence for 60 consecutive days."
      }
    ],
    templates: [
      {
        title: "Viral Script Generation Prompt",
        content: `You are a viral YouTube Shorts scriptwriter with 10M+ views. Write a 55-second high-retention script on: [TOPIC].\n\nStructure:\n- Hook (0-3s): Provocative question or contrarian statement that stops the scroll.\n- Curiosity Gap (3-10s): Why 99% of people get this wrong.\n- Meat (10-40s): 3 rapid-fire actionable takeaways with concrete examples.\n- Twist / Insight (40-50s): The counterintuitive truth.\n- CTA (50-55s): Pinpoint comment prompt to drive algorithmic engagement.`
      }
    ],
    tools: ["ElevenLabs", "CapCut / Remotion", "Canva / Figma", "Claude / ChatGPT", "Tubebuddy / VidIQ"]
  },
  {
    id: "ai-automation-consulting",
    title: "High-Ticket AI Automation Consulting (B2B)",
    tag: "Immediate Cash",
    tagColor: "amber",
    timeToFirstDollar: "7 - 14 Days",
    potentialMRR: "$3,000 - $20,000 / mo",
    difficulty: "Medium",
    overview: "Help traditional businesses (law firms, real estate agencies, clinics, accounting firms) implement AI workflows and automated pipelines. Charge $1,500 - $5,000 upfront setup fees plus monthly maintenance retainers.",
    steps: [
      {
        step: 1,
        title: "Package 2 Standardized Solutions",
        detail: "Don't sell 'custom coding'. Sell clear deliverables: 1. 24/7 AI Lead Responder (answers customer inquiries within 10 seconds via WhatsApp/SMS/Web and books calendar appointments). 2. Automated Document & Invoice Ingestion."
      },
      {
        step: 2,
        title: "Build One Flawless Demo",
        detail: "Create a live demo using Make.com, n8n, or Python that connects a mock website lead form to an SMS/WhatsApp auto-responder and Google Calendar. Record a 90-second personalized Loom video showcasing it."
      },
      {
        step: 3,
        title: "Direct Prospecting",
        detail: "Search Google Maps or local business directories for high-ticket service businesses with slow response times. Test their chat/contact forms. If they take > 1 hour to respond, send a Loom video showing how your system solves it immediately."
      },
      {
        step: 4,
        title: "Closing & Retainers",
        detail: "Offer: '$1,500 one-time setup + $350/month ongoing maintenance & server monitoring'. 5 clients equals $1,750/month in guaranteed recurring revenue with minimal ongoing maintenance."
      }
    ],
    templates: [
      {
        title: "The 'Found a Leak in Your Funnel' Email",
        content: `Hi [Name],\n\nI was looking into [Business Name] and tested your inquiry form yesterday afternoon. It took [X hours/days] to get a response.\n\nStudies show that reaching out within 5 minutes increases lead conversion by 391%. Every hour of delay is revenue lost to competitors.\n\nI built a quick 60-second video demonstrating how an automated AI assistant can qualify your incoming leads 24/7 and instantly book appointments into your calendar: [Loom Link]\n\nHappy to set this up for you this week if it makes sense. Let me know!\n\nBest,\n[Your Name]`
      }
    ],
    tools: ["n8n (Self-hosted) / Make.com", "Twilio / WhatsApp Business API", "OpenAI / Gemini API", "Loom", "Calendly"]
  },
  {
    id: "digital-assets-developer-kits",
    title: "Digital Products, Templates & Dev Toolkits",
    tag: "100% Passive Margin",
    tagColor: "purple",
    timeToFirstDollar: "3 - 10 Days",
    potentialMRR: "$500 - $6,000 / mo",
    difficulty: "Easy",
    overview: "Package your technical knowledge, code scripts, Figma designs, or Notion systems into reusable digital assets. Zero marginal cost of reproduction: build once, sell infinitely.",
    steps: [
      {
        step: 1,
        title: "Identify Reusable Assets",
        detail: "What have you already built? Production-ready boilerplate code, custom automation scripts, prompts database, UI component kits, or productivity workspaces."
      },
      {
        step: 2,
        title: "High-Perceived-Value Packaging",
        detail: "Create beautiful preview mockups, comprehensive README documentation, video walkthrough, and sample use cases. Price between $19 and $99."
      },
      {
        step: 3,
        title: "Distribution & Marketplaces",
        detail: "Distribute across Gumroad, Lemon Squeezy, GitHub (open core with paid pro features), Product Hunt, and niche developer communities."
      }
    ],
    templates: [
      {
        title: "Gumroad / Lemon Squeezy Sales Copy Framework",
        content: `Stop wasting 40+ hours building [Component/Setup] from scratch.\n\nIntroducing [Product Name] — the battle-tested toolkit designed for [Target Audience] who want to [Desired Result] without the headaches.\n\nWhat's included:\n- [Feature 1 with tangible benefit]\n- [Feature 2 with tangible benefit]\n- Complete documentation & lifetime updates\n\nClick "Buy Now" to get instant access and deploy today.`
      }
    ],
    tools: ["Gumroad / Lemon Squeezy", "GitHub", "Figma", "Stripe"]
  },
  {
    id: "programmatic-seo-directories",
    title: "Programmatic SEO & Niche Micro-Directories",
    tag: "Compounding Traffic",
    tagColor: "blue",
    timeToFirstDollar: "30 - 60 Days",
    potentialMRR: "$1,000 - $10,000 / mo",
    difficulty: "Medium",
    overview: "Aggregate structured data (e.g. 'Best Remote Jobs for Developers in Germany', 'AI Tools for Architects', 'Local EV Charging Stations') and generate thousands of SEO-optimized landing pages that rank on long-tail Google searches.",
    steps: [
      {
        step: 1,
        title: "Find an Underserved Keyword Pattern",
        detail: "Look for high-intent search patterns with low competition: '[Tool/Service] alternatives for [Industry]', '[Role] salaries in [City]'. Use tools like Ahrefs, Ubersuggest, or Google Keyword Planner."
      },
      {
        step: 2,
        title: "Gather Structured Dataset",
        detail: "Scrape or use public APIs to compile a clean database of 500 - 5,000 high-quality entries with rich attributes (pricing, ratings, features, locations)."
      },
      {
        step: 3,
        title: "Template & Dynamic Generation",
        detail: "Build clean, static HTML or Next.js pages with proper schema markup (Schema.org / JSON-LD) for rich Google snippets and blazing load times."
      },
      {
        step: 4,
        title: "Monetization Channels",
        detail: "1. Featured placement fees ($49-$199/month for top listing). 2. Affiliate links for each tool/service. 3. Lead generation forms sold to local businesses."
      }
    ],
    templates: [
      {
        title: "Directory Featured Listing Outreach",
        content: `Hi [Founder],\n\nWe recently launched [Directory Name], a curated resource for [Niche Audience]. We currently have over [X] monthly visitors looking specifically for [Product Category].\n\nYour tool [Tool Name] is already listed, but currently in the standard position. We have 2 featured sponsor spots opening up this month which include:\n- #1 Top-of-page badge\n- Direct do-follow link and highlighted CTA\n- Inclusion in our bi-weekly newsletter\n\nWould you like me to reserve a featured spot for [Tool Name] for the next 30 days?\n\nBest,\n[Your Name]`
      }
    ],
    tools: ["Next.js / Astro", "Python Scrapers (BeautifulSoup / Playwright)", "Airtable / Supabase", "Google Search Console"]
  }
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = { PLAYBOOKS_DATA };
}
