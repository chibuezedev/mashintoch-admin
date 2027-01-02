// What the admin API answers (mashintoch-server/src/admin).

export type Product = "chatterly" | "perceptos";

export type Role = "viewer" | "support" | "admin" | "owner";

export interface Me {
  admin: { id: string; email: string; name: string | null; role: Role };
  expiresAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface UserRow {
  id: string;
  name: string | null;
  email: string;
  status: string;
  admin: boolean;
  verified: boolean;
  createdAt: string | null;
  lastSeenAt: string | null;
  products: Product[];
  plans: Record<Product, string>;
  tags: string[];
  pendingDeletion: string | null;
}

export interface Signups {
  items: { date: string; count: number }[];
  today: number;
  last7: number;
  inRange: number;
  total: number;
  verified: number;
}

export interface EmailRow {
  id: string;
  type: string;
  to: string;
  subject: string | null;
  body: string | null;
  by: string | null;
  status: "sent" | "failed" | "pending";
  error: string | null;
  sentAt: string;
}

export interface AuditRow {
  id: string;
  at: string;
  by: string;
  action: string;
  target: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  reason: string | null;
}

export interface Internal {
  tags: string[];
  notes: { id: string; text: string; by: string; at: string }[];
}

export interface UserDetail {
  profile: {
    id: string;
    name: string | null;
    email: string;
    status: string;
    admin: boolean;
    adminRole: Role | null;
    verified: boolean;
    createdAt: string | null;
    onboarding: { completed: boolean; selectedProduct: string | null; creatorType: string | null };
    pendingDeletion: { requestedAt: string; scheduledFor: string } | null;
    productUpdates: boolean;
    signInMethods: { password: boolean; google: boolean; apple: boolean };
    products: Product[];
  };
  sessions: { id: string; device: string; os: string | null; browser: string | null; place: { city?: string; region?: string; country?: string } | null; signedInAt: string; lastActiveAt: string }[];
  perceptos: {
    account: {
      plan: string;
      planId: string;
      monthlyCredits: number;
      usedCredits: number;
      reservedCredits: number;
      creditsLeft: number;
      periodEnd: string;
      billedBy: string | null;
      planStatus: string;
      pendingPlan: string | null;
      pastDueAt: string | null;
      videoBeta: boolean;
      card: { brand: string | null; last4: string } | null;
    } | null;
    keys: { id: string; name: string; prefix: string; lastFour: string; status: string; scopes: string[] | null; lastUsed: string | null; revokedAt: string | null; createdAt: string }[];
    pipelines: number;
    usage: {
      days: number;
      totals: { succeeded: number; failed: number; credits: number; videoSeconds: number };
      byEndpoint: { endpoint: string; calls: number; errors: number; credits: number; p50Ms: number | null; p95Ms: number | null }[];
    };
    reservations: Reservation[];
    requests: RequestRow[];
  };
  chatterly: {
    account: { plan: string; planStatus: string; pendingPlan: string | null; balance: number; planCredits: number; topupCredits: number; periodEnd: string } | null;
    counts: { shows: number; episodes: number; sessions: number };
    shows: { id: string; name: string; format: string; visibility: string; createdAt: string }[];
    episodes: { id: string; title: string; number: number | null; status: string; scheduledAt: string | null; startedAt: string | null; endedAt: string | null; recordingStatus: string; createdAt: string }[];
    sessions: { id: string; mode: string; status: string; durationSec: number; endReason: string | null; createdAt: string }[];
    usage: { days: number; byKind: { kind: string; credits: number; quantity: number }[] };
  };
  payments: PaymentRow[];
  emails: EmailRow[];
  received: { id: string; subject: string; text: string; at: string }[];
  internal: Internal;
  activity: { at: string; type: string; summary: string }[];
  audit: AuditRow[];
}

export type InboxSource = "mail" | "contact" | "newsletter" | "hub" | "guests";

export interface InboxRow {
  id: string;
  source: InboxSource;
  name: string | null;
  email: string | null;
  text: string | null;
  meta: {
    subject?: string;
    to?: string[];
    cc?: string[];
    replyTo?: string | null;
    date?: string | null;
    attachments?: { name: string; type: string; size: number; kept: boolean }[];
    company?: string | null;
    from?: string | null;
    consent?: boolean;
    unsubscribedAt?: string | null;
    url?: string;
    count?: number;
    review?: string;
    kind?: string;
    sendStatus?: string;
    sentAt?: string | null;
    episode?: string | null;
    hostId?: string;
  };
  createdAt: string;
  readAt: string | null;
  repliedAt: string | null;
  archivedAt: string | null;
  notes: { text: string; by: string; at: string }[];
}

export interface InboxDetail extends InboxRow {
  html: string | null;
  user: { id: string; email: string; name: string | null } | null;
  emails: EmailRow[];
  canReply: boolean;
}

export interface InboxCounts {
  unread: number;
  sources: Record<InboxSource, { total: number; unread: number }>;
}

export interface Draft {
  to: { email: string; name: string | null };
  from: string;
  replyTo: string;
  subject: string | null;
  quote: string | null;
  templates: { id: string; name: string; subject: string; body: string }[];
}

export interface Template {
  id: string;
  name: string;
  subject: string;
  body: string;
  edited: boolean;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface Figures {
  from: string;
  signups: number;
  revenueUsd: number;
  payments: number;
  failedPayments: number;
}
export interface Overview {
  today: Figures;
  week: Figures;
  inbox: InboxCounts;
  failedRenewals: number;
}

export type AlertKind = "signup" | "failedPayment" | "serviceDown" | "digest";
export interface Settings {
  alerts: Record<AlertKind, boolean>;
  digestHour: number;
  timeZone: string;
  to: string;
  mailbox: { configured: boolean; retentionDays: number };
}

export type GivenRole = Exclude<Role, "owner">;
export interface Team {
  members: { id: string; user: Person | null; role: Role; addedBy: string; addedAt: string }[];
  invites: { id: string; email: string; role: GivenRole; invitedBy: string; createdAt: string; expiresAt: string; expired: boolean }[];
  sessions: { id: string; user: Person | null; device: string; browser: string | null; os: string | null; ip: string | null; signedInAt: string; lastSeenAt: string; expiresAt: string; current: boolean }[];
}
export interface Invite {
  email: string;
  role: GivenRole;
  invitedBy: string;
  expiresAt: string;
  hasPassword: boolean;
  newPasswordMin: number;
}

export interface SearchResults {
  users: Person[];
  payments: { reference: string; product: Product; display: string; status: string; createdAt: string; user: Person | null }[];
  keys: { id: string; name: string | null; prefix: string; lastFour: string; status: string; user: Person | null }[];
  inbox: { id: string; source: InboxSource; name: string | null; email: string | null; title: string | null; createdAt: string }[];
}

export interface PaymentRow {
  product: Product;
  reference: string;
  item: string;
  origin: string;
  display: string;
  mode: "test" | "live";
  status: string;
  method: string | null;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
  receipt: { number: string; sentAt: string | null } | null;
  paystackUrl: string | null;
}

export interface AuditRow {
  id: string;
  at: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string | null;
  target: string | null;
  userId: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  reason: string | null;
  ip: string | null;
}

export type Audience = "newsletter" | "users" | "everyone";
export interface Campaign {
  id: string;
  audience: Audience;
  subject: string;
  body: string;
  status: "sending" | "done" | "stopped";
  sentBy: string;
  createdAt: string;
  finishedAt: string | null;
  counts: { total: number; waiting: number; sent: number; failed: number; skipped: number };
}

export interface LogStats {
  requests: number;
  errors: number;
  credits: number;
  videoSeconds: number;
  p50Ms: number | null;
  p95Ms: number | null;
}
export interface Metrics {
  days: number;
  per: "day" | "week";
  items: { date: string; signups: number; activated: number; shows: number }[];
  totals: { signups: number; activated: number; shows: number; activatedEver: number };
  log: { days: number; items: ({ date: string } & LogStats)[]; tasks: ({ task: string } & LogStats)[]; totals: LogStats };
  activeKeys: { from: string; to: string; keys: number }[];
  conversion: { users: number; paying: number; newlyPaying: number };
  mrr: { usd: number; chatterly: { usd: number; plans: number }; perceptos: { usd: number; plans: number } };
}

export interface Health {
  checkedAt: string;
  services: { id: string; name: string; status: "up" | "down" | "unknown" | "off"; ms: number | null; detail: string | null }[];
  queues: { videoJobs: number; oldestVideoJob: string | null; guestEmails: number; campaignEmails: number };
  backup: { state: "ok" | "failed" | "late" | "never"; at: string | null; sizeBytes: number | null; note: string | null };
}

export type Person = { id: string; email: string; name: string | null };

export interface RequestRow {
  id: string;
  endpoint: string;
  task: string | null;
  key: string | null;
  status: number;
  errorType: string | null;
  latencyMs: number | null;
  credits: number;
  videoSeconds: number | null;
  createdAt: string;
}

export interface Reservation {
  id: string;
  endpoint: string;
  credits: number;
  key: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface FailedRenewal {
  product: Product;
  user: Person | null;
  plan: string;
  state: string;
  periodEnd: string;
  failedAt: string | null;
  endsAt: string | null;
  card: { brand: string | null; last4: string } | null;
}

export interface Revenue {
  mode: "live" | "test";
  months: { month: string; chatterly: number; perceptos: number }[];
  items: { product: Product; month: string; currency: string; amount: number; usd: number; count: number; refunded: number; refunds: number }[];
}

export interface HubCard {
  slug: string;
  title: string;
  summary: string;
  task: string;
  modality: string;
  params: number | null;
  licence: { weights: string; rating: string; commercial: string; gated: boolean };
  status: string;
  runs: { cloud: boolean; onDevice: boolean };
  tags: string[];
  listed: boolean;
  updatedAt: string;
}

export interface HubModel extends HubCard {
  cardMd: string | null;
  registryId: string | null;
  runtime: string | null;
  licence: HubCard["licence"] & { code?: string; data?: string; reason: string; url?: string };
  source: { kind: string; url: string; repo?: string; revision?: string };
  files: { name: string; url: string; sha256: string; sizeBytes?: number; format: string }[];
  createdBy: string | null;
  updatedBy: string | null;
}

export interface Suggestion {
  id: string;
  url: string;
  host: string;
  note: string | null;
  count: number;
  status: "pending" | "accepted" | "rejected";
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  modelSlug: string | null;
  createdAt: string;
  user: Person | null;
}
