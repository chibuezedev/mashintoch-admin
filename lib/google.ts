// Google Identity Services: obtains a Google ID token for POST
// /v1/auth/google. renderGoogleButton() draws Google's own button (used by
// the sign-in screens); getGoogleIdToken() is the One Tap / FedCM prompt.

const GIS_SRC = "https://accounts.google.com/gsi/client";
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
export const GOOGLE_ENABLED = !!CLIENT_ID;

interface CredentialResponse {
  credential?: string;
}

interface PromptMomentNotification {
  isSkippedMoment?: () => boolean;
  isDismissedMoment?: () => boolean;
  getDismissedReason?: () => string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
    use_fedcm_for_prompt?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  prompt: (listener?: (notification: PromptMomentNotification) => void) => void;
  renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void;
}

interface GoogleButtonOptions {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  logo_alignment?: "left" | "center";
  width?: number;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

export class GoogleSignInError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoogleSignInError";
  }
}

let scriptLoading: Promise<GoogleAccountsId> | null = null;

function loadGis(): Promise<GoogleAccountsId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  scriptLoading ??= new Promise<GoogleAccountsId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () =>
      window.google?.accounts?.id
        ? resolve(window.google.accounts.id)
        : reject(new GoogleSignInError("Google sign-in failed to load."));
    script.onerror = () => {
      scriptLoading = null;
      script.remove();
      reject(new GoogleSignInError("Couldn't load Google sign-in. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}

// initialize() is called once; each sign-in attempt waits on this.
let pending: { resolve: (idToken: string) => void; reject: (error: Error) => void } | null = null;
let initialized = false;
// The rendered button reports here; the prompt flow uses `pending`.
let buttonListener: ((outcome: { idToken: string } | { error: Error }) => void) | null = null;

const settle = (outcome: { idToken: string } | { error: Error }) => {
  const current = pending;
  pending = null;
  if (!current) return;
  if ("idToken" in outcome) current.resolve(outcome.idToken);
  else current.reject(outcome.error);
};

async function ready(): Promise<GoogleAccountsId> {
  if (!CLIENT_ID) throw new GoogleSignInError("Google sign-in isn't configured.");
  const gis = await loadGis();

  if (!initialized) {
    gis.initialize({
      client_id: CLIENT_ID,
      callback: ({ credential }) => {
        const outcome = credential
          ? { idToken: credential }
          : { error: new GoogleSignInError("Google didn't return a credential.") };
        if (pending) settle(outcome);
        else buttonListener?.(outcome);
      },
      use_fedcm_for_prompt: true,
      cancel_on_tap_outside: true,
    });
    initialized = true;
  }
  return gis;
}

// Draws Google's "Continue with Google" button (outline, pill) into
// `parent`. Each click that returns a credential calls onIdToken.
export async function renderGoogleButton(
  parent: HTMLElement,
  handlers: { onIdToken: (idToken: string) => void; onError: (error: Error) => void },
  options: { text?: GoogleButtonOptions["text"]; width?: number; theme?: GoogleButtonOptions["theme"] } = {},
): Promise<() => void> {
  const gis = await ready();
  buttonListener = (outcome) =>
    "idToken" in outcome ? handlers.onIdToken(outcome.idToken) : handlers.onError(outcome.error);
  gis.renderButton(parent, {
    type: "standard",
    theme: options.theme ?? "outline",
    shape: "pill",
    size: "large",
    text: options.text ?? "continue_with",
    logo_alignment: "center",
    width: Math.min(400, Math.max(200, Math.round(options.width ?? parent.clientWidth))),
  });
  return () => {
    buttonListener = null;
    parent.replaceChildren();
  };
}

export async function getGoogleIdToken(): Promise<string> {
  const gis = await ready();

  settle({ error: new GoogleSignInError("Google sign-in was restarted.") });
  return new Promise<string>((resolve, reject) => {
    pending = { resolve, reject };
    gis.prompt((notification) => {
      if (notification.isSkippedMoment?.()) {
        settle({
          error: new GoogleSignInError(
            "Google sign-in isn't available right now. Make sure you're signed in to Google in this browser, then try again.",
          ),
        });
      } else if (
        notification.isDismissedMoment?.() &&
        notification.getDismissedReason?.() !== "credential_returned"
      ) {
        settle({ error: new GoogleSignInError("Google sign-in was cancelled.") });
      }
    });
  });
}
