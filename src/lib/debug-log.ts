type DebugPayload = {
  location: string;
  message: string;
  data?: Record<string, unknown>;
  hypothesisId: string;
  runId?: string;
};

export function debugLog({
  location,
  message,
  data,
  hypothesisId,
  runId = "pre-fix",
}: DebugPayload) {
  // #region agent log
  fetch("http://127.0.0.1:7344/ingest/478ce424-c60d-48af-9ec2-b2b158c573b9", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "18344e",
    },
    body: JSON.stringify({
      sessionId: "18344e",
      location,
      message,
      data,
      hypothesisId,
      runId,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
}
