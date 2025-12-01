import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RegisterRequest {
  email: string;
  password: string;
  referralCode?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { email, password, referralCode }: RegisterRequest = await req.json();

    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: "Email et mot de passe requis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Vérifier si le parrain existe
    let referrerId: string | null = null;
    if (referralCode) {
      const { data: referrer, error: referrerError } = await supabase
        .from("users")
        .select("id")
        .eq("referral_code", referralCode)
        .maybeSingle();

      if (referrerError) {
        return new Response(
          JSON.stringify({ error: "Erreur lors de la vérification du code de parrainage" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!referrer) {
        return new Response(
          JSON.stringify({ error: "Code de parrainage invalide" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      referrerId = referrer.id;
    }

    // Créer l'utilisateur avec Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError || !authData.user) {
      return new Response(
        JSON.stringify({ error: authError?.message || "Erreur lors de la création du compte" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Générer un code de parrainage unique
    const { data: codeData } = await supabase.rpc("generate_referral_code");
    let referralCodeGenerated = codeData as string;

    // Vérifier l'unicité (rare collision)
    let attempts = 0;
    while (attempts < 10) {
      const { data: existing } = await supabase
        .from("users")
        .select("id")
        .eq("referral_code", referralCodeGenerated)
        .maybeSingle();

      if (!existing) break;

      const { data: newCode } = await supabase.rpc("generate_referral_code");
      referralCodeGenerated = newCode as string;
      attempts++;
    }

    // Insérer dans la table users
    const { error: insertError } = await supabase.from("users").insert({
      id: authData.user.id,
      email,
      password_hash: "managed_by_auth",
      referral_code: referralCodeGenerated,
      referred_by: referrerId,
      points_balance: 1000,
    });

    if (insertError) {
      // Supprimer l'utilisateur auth si l'insertion échoue
      await supabase.auth.admin.deleteUser(authData.user.id);
      return new Response(
        JSON.stringify({ error: "Erreur lors de la création du profil" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Enregistrer la transaction de bonus de création
    await supabase.from("transactions").insert({
      user_id: authData.user.id,
      type: "signup_bonus",
      amount: 1000,
      balance_after: 1000,
      metadata: { description: "Bonus de création de compte" },
    });

    return new Response(
      JSON.stringify({
        success: true,
        user: {
          id: authData.user.id,
          email: authData.user.email,
          referralCode: referralCodeGenerated,
          pointsBalance: 1000,
        },
      }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erreur interne" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
