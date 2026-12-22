export async function onRequestGet({ env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return Response.json({ error: 'VRS database is not configured yet.' }, { status: 503 });
  }
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/vrs_snapshots?select=*&order=as_of.desc,rank.asc&limit=250`, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` }
  });
  const body = await response.json();
  return Response.json(body, { status: response.status, headers: { 'Cache-Control': 'public, max-age=300' } });
}
