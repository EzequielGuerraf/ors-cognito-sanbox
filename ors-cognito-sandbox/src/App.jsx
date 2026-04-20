import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "react-oidc-context";

const cognitoAuthConfig = {
  authority: "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_OZ9mPRNy6",
  client_id: "44hiee2ale8telijid9u5macan",
  redirect_uri: "http://localhost:3000",
  response_type: "code",
  scope: "openid email phone",
};

function Card({ title, children }) {
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #e5e7eb",
      borderRadius: 16,
      padding: 20,
      boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
      marginBottom: 16,
    }}>
      <h2 style={{ marginTop: 0, marginBottom: 12, fontSize: 18 }}>{title}</h2>
      {children}
    </div>
  );
}

function CodeBlock({ value }) {
  return (
    <pre
      style={{
        background: "#111827",
        color: "#f9fafb",
        padding: 16,
        borderRadius: 12,
        overflowX: "auto",
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
        fontSize: 12,
        lineHeight: 1.5,
        margin: 0,
      }}
    >
      {value}
    </pre>
  );
}

function Badge({ children }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "6px 10px",
        borderRadius: 999,
        background: "#eef2ff",
        color: "#3730a3",
        fontSize: 12,
        fontWeight: 600,
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      {children}
    </span>
  );
}

function AppContent() {
  const auth = useAuth();
  const [backendResponse, setBackendResponse] = useState(null);
  const [backendError, setBackendError] = useState(null);
  const [loadingBackend, setLoadingBackend] = useState(false);

  const signOutRedirect = () => {
    const clientId = "44hiee2ale8telijid9u5macan";
    const logoutUri = "http://localhost:3000";
    const cognitoDomain =
      "https://us-east-2oz9mprny6.auth.us-east-2.amazoncognito.com";

    window.location.href = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`;
  };

  useEffect(() => {
    const fetchBackendUser = async () => {
      if (!auth.isAuthenticated || !auth.user?.access_token) return;

      try {
        setLoadingBackend(true);
        setBackendError(null);

        const response = await fetch("http://localhost:4000/me", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${auth.user.access_token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Backend request failed");
        }

        setBackendResponse(data);
      } catch (error) {
        setBackendError(error.message);
      } finally {
        setLoadingBackend(false);
      }
    };

    fetchBackendUser();
  }, [auth.isAuthenticated, auth.user]);

  if (auth.isLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f3f4f6" }}>
        <div style={{ fontSize: 16, color: "#374151" }}>Loading auth...</div>
      </div>
    );
  }

  if (auth.error) {
    return (
      <div style={{ minHeight: "100vh", background: "#f3f4f6", padding: 24 }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <Card title="Auth error">
            <CodeBlock value={auth.error.message} />
          </Card>
        </div>
      </div>
    );
  }

  if (auth.isAuthenticated) {
    return (
      <div style={{ minHeight: "100vh", background: "#f3f4f6", padding: 24, color: "#111827" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ marginBottom: 20 }}>
            <h1 style={{ margin: 0, fontSize: 32 }}>ORS Cognito Sandbox</h1>
            <p style={{ marginTop: 8, color: "#4b5563" }}>
              Login completed successfully. This sandbox shows the Cognito flow plus the backend JWT validation step.
            </p>
            <div style={{ marginTop: 8 }}>
              <Badge>Authenticated</Badge>
              <Badge>{auth.user?.profile?.email || "No email"}</Badge>
            </div>
          </div>

          <Card title="Basic profile">
            <CodeBlock value={JSON.stringify(auth.user?.profile, null, 2)} />
          </Card>

          <Card title="Access token">
            <CodeBlock value={auth.user?.access_token || "No access token"} />
          </Card>

          <Card title="Backend /me response">
            {loadingBackend && <p style={{ marginTop: 0, color: "#4b5563" }}>Loading backend response...</p>}
            {backendError && <p style={{ color: "#b91c1c", marginTop: 0 }}>{backendError}</p>}
            {backendResponse && <CodeBlock value={JSON.stringify(backendResponse, null, 2)} />}
          </Card>

          <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
            <button
              onClick={() => auth.removeUser()}
              style={{
                padding: "12px 16px",
                borderRadius: 12,
                border: "1px solid #d1d5db",
                background: "#fff",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Clear local session
            </button>
            <button
              onClick={signOutRedirect}
              style={{
                padding: "12px 16px",
                borderRadius: 12,
                border: "none",
                background: "#111827",
                color: "#fff",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Sign out from Cognito
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "linear-gradient(180deg, #f9fafb 0%, #eef2ff 100%)", padding: 24 }}>
      <div
        style={{
          width: "100%",
          maxWidth: 560,
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 20,
          padding: 28,
          boxShadow: "0 12px 32px rgba(0,0,0,0.08)",
        }}
      >
        <h1 style={{ marginTop: 0, marginBottom: 12, fontSize: 32 }}>ORS Cognito Sandbox</h1>
        <p style={{ color: "#4b5563", lineHeight: 1.6 }}>
          Minimal app to test Cognito managed login, callback handling, token retrieval, and backend JWT validation.
        </p>
        <div style={{ marginTop: 16 }}>
          <Badge>SPA</Badge>
          <Badge>Cognito</Badge>
          <Badge>JWT</Badge>
          <Badge>Mock internal user</Badge>
        </div>
        <button
          onClick={() => auth.signinRedirect()}
          style={{
            marginTop: 20,
            width: "100%",
            padding: "14px 16px",
            borderRadius: 12,
            border: "none",
            background: "#111827",
            color: "#fff",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 15,
          }}
        >
          Sign in
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider {...cognitoAuthConfig}>
      <AppContent />
    </AuthProvider>
  );
}
