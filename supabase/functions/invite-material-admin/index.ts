// Hi5 Education Centre: secure invitation for materials-only administrators
// Deploy as Supabase Edge Function: invite-material-admin
// Required secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://hi5educentre256.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return respond({ error: "Please sign in as the Hi5 owner." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const token = authHeader.slice("Bearer ".length);

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: userData, error: userError } = await caller.auth.getUser(token);
    if (userError || !userData.user) return respond({ error: "Your session is invalid. Sign in again." }, 401);

    const { data: isOwner, error: ownerError } = await caller.rpc("is_admin");
    if (ownerError || isOwner !== true) return respond({ error: "Only the Hi5 owner can invite materials administrators." }, 403);

    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond({ error: "Enter a valid email address." }, 400);
    if (email === String(userData.user.email || "").toLowerCase()) return respond({ error: "The owner account cannot be added as a materials administrator." }, 400);

    const redirectTo = "https://hi5educentre256.github.io/admin.html";
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });

    if (!inviteError && invited.user) {
      const { data: approval, error: approvalError } = await caller.rpc("manage_hi5_material_admin", {
        p_email: email,
        p_action: "approve",
      });
      if (approvalError) {
        return respond({
          error: "The invitation was created, but materials access was not approved: " + approvalError.message +
            " The account is not yet authorised to enter the dashboard. Resolve the issue, then approve the account from Materials administrators.",
        }, 409);
      }
      return respond({ message: "Invitation sent to " + email + ". Materials-only access is approved and will be available after the person accepts the invitation.", detail: approval });
    }

    // If the email already belongs to an Auth account, approve that account instead of trying to create a duplicate.
    const { data: usersPage, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) return respond({ error: inviteError?.message || listError.message }, 400);
    const existing = usersPage.users.find((u) => (u.email || "").toLowerCase() === email);
    if (!existing) return respond({ error: inviteError?.message || "Could not create the invitation." }, 400);

    const { data: approval, error: approvalError } = await caller.rpc("manage_hi5_material_admin", {
      p_email: email,
      p_action: "approve",
    });
    if (approvalError) return respond({ error: approvalError.message }, 409);
    return respond({ message: "This email already has a Supabase account. Materials-only access has been approved; no new invitation email was sent.", detail: approval });
  } catch (error) {
    return respond({ error: error instanceof Error ? error.message : "Unexpected invitation error." }, 500);
  }
});