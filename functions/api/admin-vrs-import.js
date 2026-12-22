// Protected import endpoint. Submit rows only from a verified official Valve VRS export.
// Required JSON body: [{ team_name, region, rank, points, as_of, source_url }]
export async function onRequestPost({ request, env }) {
  if (!env.NACS_IMPORT_SECRET || request.headers.get('Authorization') !== `Bearer ${env.NACS_IMPORT_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({ error: 'Supabase service configuration missing.' }, { status: 503 });
  }
  const rows = await request.json();
  if (!Array.isArray(rows) || rows.length > 1000) return Response.json({ error: 'Expected an array of at most 1000 rows.' }, { status: 400 });
  const allowed = rows.every(r => r && typeof r.team_name === 'string' && Number.isInteger(Number(r.rank)) && Number.isFinite(Number(r.points)) && r.as_of);
  if (!allowed) return Response.json({ error: 'Each row needs team_name, numeric rank, numeric points and as_of.' }, { status: 400 });
  const payload = rows.map(r => ({ team_name: r.team_name, region: r.region || 'North America', rank: Number(r.rank), points: Number(r.points), as_of: r.as_of, source_url: r.source_url || null }));
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/vrs_snapshots`, {
    method: 'POST', headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(payload)
  });
  const result = await response.json();
  return Response.json(result, { status: response.status });
}
