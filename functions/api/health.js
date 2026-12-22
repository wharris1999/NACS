export async function onRequestGet({ env }) {
  return Response.json({ ok: true, service: 'nacs-api', version: '0.3.0', integrations: {
    faceit: Boolean(env.FACEIT_API_KEY),
    supabase: Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY),
    vrs: env.SUPABASE_URL && env.SUPABASE_ANON_KEY ? 'database configured; official standings import required' : 'requires Supabase and official standings import'
  } });
}
