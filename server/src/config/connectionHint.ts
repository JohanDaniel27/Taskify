type DriverError = {
  name?: string;
  code?: string | number;
  message?: string;
  cause?: unknown;
  reason?: { servers?: Map<string, {error?: unknown}> };
};

// Render logs are shared. Return only fixed messages, never raw driver text or connection strings.
export function connectionHint(error: unknown): string {
  const errors: DriverError[] = [];
  const visit = (input: unknown) => {
    if (!input || typeof input !== "object" || errors.includes(input)) return;
    const err = input as DriverError;
    errors.push(err);
    visit(err.cause);
    err.reason?.servers?.forEach(server => visit(server.error));
  };
  visit(error);
  const matches = (pattern: RegExp) => errors.some(e =>
    pattern.test([e.name, e.code, e.message].join(" ")));
  if (matches(/authentication failed|bad auth|AuthenticationFailed/i) || errors.some(e => e.code === 18))
    return "Authentication rejected. Check Atlas database user, encoded password and authSource.";
  if (matches(/MongoParseError|Invalid scheme|URIError|invalid connection string/i))
    return "Invalid DATABASE_URL. Check the MongoDB URI format and credential encoding.";
  if (matches(/ENOTFOUND|ENODATA|EAI_AGAIN|querySrv|queryTxt/i))
    return "DNS lookup failed. Check the cluster hostname and Atlas cluster status.";
  if (matches(/certificate|CERT_|SELF_SIGNED/i))
    return "Certificate verification failed. Check the host and TLS trust chain.";
  if (matches(/TLS|SSL|ECONNRESET|socket.*closed/i))
    return "Connection closed during handshake. Check the Atlas IP access list and TLS connectivity.";
  if (matches(/ServerSelection|ETIMEDOUT|ECONNREFUSED|network|timed out/i))
    return "No reachable database server. Check Atlas network access for Render outbound ranges and cluster availability.";
  return "Check database configuration and Atlas availability.";
}
