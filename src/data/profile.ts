import { ProfileSchema, type Profile } from "@/types/profile";

export const PROFILE: Profile = ProfileSchema.parse({
  name: "Shlomi Goland",
  monogram: "SG_",
  title: "Senior Full Stack Developer & Technical Lead",
  tagline: "Building dependable software, one practical system at a time.",
  location: "Tel Aviv District, Israel",
  email: "golandsh@gmail.com",
  linkedinUrl: "https://www.linkedin.com/in/shlomi-goland-37659346",
  githubUrl: "https://github.com/golandsh",
  portraitPath: "/images/shlomi-profile.jpg",
  availabilityStatus: "Open to Senior / Tech Lead Engineering Roles",
  heroLead:
    "Over a decade of hands-on full-stack experience across SaaS, payments, agritech, municipal systems, and enterprise software—focused on simplifying complex workflows, steady delivery, and practical AI-assisted engineering.",
  aboutParagraphs: [
    "I enjoy taking complicated, sometimes tangled systems and breaking them down into clear, maintainable software. Over the years across Tel Aviv's tech ecosystem, I have worked on subscription billing, automated email signature testing and rule engines, agronomy planning tools, national toll-road integrations, and enterprise broadcast scheduling.",
    "Alongside writing code, I value good teamwork and steady engineering habits—from helping build and mentor an engineering branch in Kyiv to picking up new stacks like Java and Vue on the job, and introducing practical AI workflows with LangChain, Gemini voice agents, Cursor, and Claude Code.",
  ],
  languages: ["Hebrew", "English", "Russian"],
  metrics: [
    {
      id: "experience",
      value: "10+ years",
      label: "Full-stack experience",
      detail: "SaaS, payments, agritech, municipal and enterprise systems",
    },
    {
      id: "integration",
      value: "4–6 → 1",
      label: "API calls per toll-road trip",
      detail: "Road 6 North integration redesign at Pango",
    },
    {
      id: "simplification",
      value: "1,000s → 5",
      label: "Lines of code",
      detail: "Duplicated multi-team service at Pilat Media",
    },
  ],
  pillars: [
    {
      id: "payments-revenue",
      title: "Payments & Rule Engines",
      description:
        "Untangling complex payment flows (from 40+ parameter legacy forms to recurring billing), maintaining Recurly lifecycles, and building domain-based signature rule engines.",
      proofPoint: "Recurly · Debt Restructuring · Dynamic Rules",
    },
    {
      id: "cloud-integrations",
      title: "Integrations & Simplification",
      description:
        "Consolidating chatty multi-call integrations into clean batched workflows (Road 6 North), building schema-mapping sync services, and trimming duplicated legacy code.",
      proofPoint: "AWS Lambda / SQS · Road 6 North · RAD Sync",
    },
    {
      id: "frontend-engines",
      title: "Product Frontends & Testing",
      description:
        "Building drag-and-drop editors, greenfield crop-planning apps in Vue and Java, and automated cross-client email testing workflows via the Email on Acid API.",
      proofPoint: "TypeScript · Vue.js · Angular · Email on Acid API",
    },
    {
      id: "leadership-ai",
      title: "Teamwork & Practical AI",
      description:
        "Supporting teammates through code reviews and mentoring while building real AI tools—from LangChain signature agents to embeddable Gemini voice agents.",
      proofPoint: "Kyiv Division · LangChain · Gemini Voice Agent",
    },
  ],
  career: [
    {
      id: "wisestamp",
      company: "WiseStamp",
      role: "Full Stack Developer",
      period: "May 2021 — Jul 2026",
      duration: "5 yrs 3 mos",
      location: "Tel Aviv, Israel",
      focusAreas: ["frontend-product", "cloud-payments", "leadership"],
      summary:
        "Worked on the core signature editor, rule-based assignment, automated Email on Acid testing, LangChain AI agents, Recurly billing, and CRM integrations.",
      highlights: [
        "Built the core editor engine and frontend architecture for a drag-and-drop experience, helping the team deliver features more smoothly.",
        "Built a rule-based dynamic signature assignment engine based on recipient email/domain (applying different signatures when external recipients are included), backed by extensive unit and service tests.",
        "Created an automated email testing tool using the Email on Acid API to test both code changes and rendered signatures across email clients.",
        "Engineered an AI-powered signature-generation capability using LangChain to automate custom signature creation and management.",
        "Introduced AI-assisted workflows with Cursor and Claude Code to speed up prototyping and everyday implementation.",
        "Owned the Recurly-integrated payment and subscription platform covering billing, refunds, lifecycle management, and compliance reporting, plus Pipedrive and Salesloft integrations.",
      ],
      technologies: [
        "Python",
        "Node.js",
        "TypeScript",
        "Vue.js",
        "LangChain",
        "Email on Acid API",
        "Docker",
        "GCP",
        "MongoDB",
        "Git",
        "Cursor",
        "Claude Code",
      ],
    },
    {
      id: "agmatix",
      company: "Agmatix",
      role: "Full Stack Developer",
      period: "Oct 2019 — Jan 2021",
      duration: "1 yr 4 mos",
      location: "Tel Aviv, Israel",
      focusAreas: ["frontend-product", "cloud-payments"],
      summary:
        "Picked up Java and Vue from scratch to build a greenfield agronomy platform helping farmers plan crop plantings and analyze crop-mineral data.",
      highlights: [
        "Built a greenfield system in Java and Vue.js—two languages learned on the job—to help farmers and agronomists plan crop plantings and analyze crop-mineral models.",
        "Delivered production APIs and data pipelines to support analysis and reporting workflows for agronomy teams.",
        "Maintained scalable cloud services on AWS with an emphasis on data integrity and long-term maintainability.",
      ],
      technologies: ["Java", "Vue.js", "AWS", "MongoDB", "Git"],
    },
    {
      id: "pango",
      company: "Pango Pay & Go",
      role: "Full Stack Developer",
      period: "Jan 2017 — Aug 2019",
      duration: "2 yrs 8 mos",
      location: "Petah Tikva, Israel",
      focusAreas: ["cloud-payments", "frontend-product"],
      summary:
        "Reworked the Road 6 North toll integration to cut multi-call traffic down to 1 call per trip, and migrated microservices toward AWS serverless.",
      highlights: [
        "Took over a broken Road 6 North integration, worked directly with the client, and redesigned it from 4–6 separate API calls per drive down to a single batched workflow per trip—cutting API traffic and simplifying camera-signal recognition.",
        "Migrated microservices toward serverless patterns using AWS Lambda and SQS, reducing operational overhead and improving scalability under load.",
        "Improved system reliability and observability through monitoring, alerting, and clearer incident-response habits.",
      ],
      technologies: ["C#", "Angular", "AWS", "SQS", "SQL Server", "Git"],
    },
    {
      id: "taldor",
      company: "Taldor",
      role: "Tech Lead Developer",
      period: "Jul 2014 — Jan 2017",
      duration: "2 yrs 7 mos",
      location: "Holon, Israel",
      focusAreas: ["leadership", "cloud-payments"],
      summary:
        "Led a backend engineering squad handling monetary transactions, financial auditing, and municipal web services.",
      highlights: [
        "Broke down a complex legacy payment system with 40+ input parameters into a clean, maintainable workflow and enabled automatic recurring payments.",
        "Led a backend squad responsible for monetary transactions, state-processing logic, and financial auditing pipelines.",
        "Worked closely with frontend teams and stakeholders to deliver reliable municipal web services.",
      ],
      technologies: ["C#", "ASP.NET", "SQL Server", "Git"],
    },
    {
      id: "pilat-media",
      company: "Pilat Media",
      role: "Backend Developer & Team Leader",
      period: "May 2009 — Jun 2014",
      duration: "5 yrs 2 mos",
      location: "Bnei Brak, Israel",
      focusAreas: ["leadership", "cloud-payments"],
      summary:
        "Focused on large-scale TV broadcast scheduling, simplified duplicated legacy services, and helped build the Kyiv engineering branch.",
      highlights: [
        "Worked primarily on large-scale television broadcast scheduling software, keeping performance steady and dependable.",
        "Refactored a duplicated multi-team service from thousands of lines of code down into a simple 5-line tool.",
        "Helped build an engineering division in Kyiv—participating in hiring, onboarding, mentoring, and supporting junior developers as they grew into team leads.",
      ],
      technologies: ["C#", "Oracle", "Git"],
    },
    {
      id: "advantech",
      company: "Advantech",
      role: "Software Programmer",
      period: "Mar 2007 — Apr 2009",
      duration: "2 yrs 2 mos",
      location: "Bnei Brak, Israel",
      focusAreas: ["cloud-payments", "frontend-product"],
      summary:
        "Built a shared schema-mapping synchronization service for RAD, brought and rewrote Mansion from Singapore to Israel, and migrated Magic modules to .NET.",
      highlights: [
        "Built a shared backend synchronization service for RAD using schema mappers so detached systems with different data models could exchange shared data automatically.",
        "Took over the Mansion affiliate project originally written in Singapore, brought it in-house, and rewrote it in Israel.",
        "Converted Pilat Media's Sales module from Magic to .NET.",
      ],
      technologies: [".NET", "C#", "WinForms", "Schema Mapping", "Web Systems"],
    },
    {
      id: "team",
      company: "Team",
      role: "Web Programmer",
      period: "Mar 2006 — Mar 2007",
      duration: "1 yr 1 mo",
      location: "Petah Tikva, Israel",
      focusAreas: ["frontend-product"],
      summary:
        "Built public-sector web software for institutional management and attendance-based funding.",
      highlights: [
        "Developed a web application for managing educational institutions and attendance-linked funding allocations for the Ministry of Education.",
      ],
      technologies: ["Web Development", "Databases"],
    },
  ],
  capabilities: [
    {
      id: "languages-frontend",
      title: "Languages & Frontend",
      items: [
        "TypeScript & JavaScript",
        "Python, Java & C#",
        "Vue.js & Angular",
        "React & Next.js",
        "HTML & CSS",
        "Drag-and-Drop Editors",
      ],
    },
    {
      id: "backend-integrations",
      title: "Backend & Integrations",
      items: [
        "Node.js & ASP.NET",
        "REST APIs & Microservices",
        "Serverless & Event-Driven",
        "Recurly Billing Platforms",
        "Pipedrive & Salesloft APIs",
        "Schema Mapping & Sync",
      ],
    },
    {
      id: "cloud-data",
      title: "Cloud, DevOps & Data",
      items: [
        "AWS (Lambda, SQS)",
        "Google Cloud Platform (GCP)",
        "Docker, Git & CI/CD",
        "MongoDB",
        "SQL Server & Oracle",
        "Monitoring & Observability",
      ],
    },
    {
      id: "ai-leadership",
      title: "AI & Leadership",
      items: [
        "Gemini Voice Agents",
        "LangChain & AI Agents",
        "Cursor & Claude Code",
        "Technical Leadership",
        "Mentoring & Code Reviews",
        "Automated Testing Workflows",
      ],
    },
  ],
  education: [
    {
      id: "java-spring-5",
      institution: "Professional Training",
      degree: "Java Spring 5 Course",
      field: "Backend Java & Spring Framework",
      period: "2020",
    },
    {
      id: "bar-ilan-ba",
      institution: "Bar-Ilan University",
      degree: "B.A.",
      field: "Logistics and Management",
      period: "2013 — 2014",
    },
    {
      id: "galil-maaravi",
      institution: "Western Galil Maaravi",
      degree: "Junior Engineer",
      field: "Software Development",
      period: "2000 — 2002",
    },
  ],
});
