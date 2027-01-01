// What the admin API answers (mashintoch-server/src/admin).

export type Product = "chatterly" | "perceptos";

export interface Me {
  admin: { id: string; email: string; name: string | null };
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

export interface UserDetail {
  profile: {
    id: string;
    name: string | null;
    email: string;
    status: string;
    admin: boolean;
    verified: boolean;
    createdAt: string | null;
    onboarding: { completed: boolean; selectedProduct: string | null; creatorType: string | null };
    pendingDeletion: { requestedAt: string; scheduledFor: string } | null;
    signInMethods: { password: boolean; google: boolean; apple: boolean };
    products: Product[];
  };
  sessions: { id: string; device: string; os: string | null; browser: string | null; place: { city?: string; region?: string; country?: string } | null; signedInAt: string; lastActiveAt: string }[];
  perceptos: {
    account: {
      plan: string;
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
    requests: { id: string; endpoint: string; task: string | null; key: string | null; status: number; errorType: string | null; latencyMs: number | null; credits: number; createdAt: string }[];
  };
  chatterly: {
    account: { plan: string; planStatus: string; pendingPlan: string | null; balance: number; planCredits: number; topupCredits: number; periodEnd: string } | null;
    counts: { shows: number; episodes: number; sessions: number };
    shows: { id: string; name: string; format: string; visibility: string; createdAt: string }[];
    episodes: { id: string; title: string; number: number | null; status: string; scheduledAt: string | null; startedAt: string | null; endedAt: string | null; recordingStatus: string; createdAt: string }[];
    sessions: { id: string; mode: string; status: string; durationSec: number; endReason: string | null; createdAt: string }[];
    usage: { days: number; byKind: { kind: string; credits: number; quantity: number }[] };
  };
  payments: {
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
  }[];
  emails: EmailRow[];
  activity: { at: string; type: string; summary: string }[];
  audit: AuditRow[];
}

export type InboxSource = "contact" | "newsletter" | "hub" | "guests";

export interface InboxRow {
  id: string;
  source: InboxSource;
  name: string | null;
  email: string | null;
  text: string | null;
  meta: {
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
  notes: { text: string; by: string; at: string }[];
}

export interface InboxDetail extends InboxRow {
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
  templates: { id: string; name: string; subject: string; body: string }[];
}
