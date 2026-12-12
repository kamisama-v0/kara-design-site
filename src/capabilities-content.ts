export const CAPABILITIES = [
  {
    key: "web",
    title: "Web applications",
    kicker: "From storefront to dashboard",
    description: "Booking flows, storefronts, and internal dashboards. I choose React, SvelteKit, or Angular around the product and the team that will maintain it.",
    tags: ["React", "SvelteKit", "Angular"]
  },
  {
    key: "mobile",
    title: "Mobile apps",
    kicker: "For wherever work happens",
    description: "Apps for booking, checking in, or working in the field. I design the short paths people need on a phone and account for slow or spotty connections.",
    tags: ["iOS & Android", "Onboarding", "Field tools"]
  },
  {
    key: "api",
    title: "APIs & integrations",
    kicker: "Behind the interface",
    description: "APIs, webhooks, and integrations that carry an order or booking from one system to the next. I document what goes in, what comes back, and how to recover when a request fails.",
    tags: ["Go", "Node.js", "PostgreSQL"]
  },
  {
    key: "iot",
    title: "Connected devices",
    kicker: "Hardware to dashboard",
    description: "Turn sensor readings into a dashboard people can use. Think room conditions, equipment status, or an alert when a reading crosses a limit.",
    tags: ["IoT prototypes", "Telemetry", "Alerts"]
  },
  {
    key: "bots",
    title: "Bots & automation",
    kicker: "Less work by hand",
    description: "WhatsApp or Discord bots for routine replies, routing, and handoffs. I also connect the tools behind the conversation so teams don’t have to copy the same information twice.",
    tags: ["WhatsApp", "Discord", "Workflows"]
  }
] as const;

type ScreenSource = { label: string; href: string; type: string; alt: string; format: "landscape" | "portrait"; width: number; height: number };

export const SCREEN_SOURCES: Record<(typeof CAPABILITIES)[number]["key"], ScreenSource> = {
  web: { label: "Kara UI Dashboard Shell", href: "https://karaui.kamisama-v0.my.id/preview/blocks/dashboard-shell", type: "Demo", alt: "Kara UI Dashboard Shell demo with usage charts and a workspace sidebar.", format: "landscape", width: 720, height: 471 },
  mobile: { label: "Pocket Ledger", href: "/demos/pocket-ledger.html", type: "Interactive demo", alt: "Pocket Ledger mobile finance demo showing a sample balance, cash-flow graph, and recent transactions.", format: "portrait", width: 416, height: 760 },
  api: { label: "iPaymu API Docs", href: "https://docs.ipaymu.com/en", type: "Public reference", alt: "Public iPaymu API documentation showing checkout integration paths.", format: "landscape", width: 720, height: 440 },
  iot: { label: "Home Assistant", href: "https://demo.home-assistant.io/#/lovelace/0", type: "Public demo", alt: "Home Assistant demo dashboard with room sensors, controls and energy readings.", format: "landscape", width: 720, height: 507 },
  bots: { label: "Kara UI Chat App", href: "https://karaui.kamisama-v0.my.id/preview/agents/chat-app", type: "Demo", alt: "Kara UI Chat App demo with sample messages, a sidebar and a message composer.", format: "landscape", width: 720, height: 453 }
};
