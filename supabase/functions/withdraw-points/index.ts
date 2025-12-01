import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const MINIMUM_WITHDRAWAL = 1000;
const WITHDRAWAL_FEE_RATE = 0.20; // 20%

interface WithdrawRequest {
  amount: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Non authentifié" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Utilisateur non trouvé" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { amount }: WithdrawRequest = await req.json();

    // Validation du montant
    if (!amount || amount <= 0) {
      return new Response(
        JSON.stringify({ error: "Montant invalide" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (amount < MINIMUM_WITHDRAWAL) {
      return new Response(
        JSON.stringify({ 
          error: `Le montant minimum de retrait est de ${MINIMUM_WITHDRAWAL} points` 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Récupérer l'utilisateur
    const { data: currentUser, error: getUserError } = await supabaseAdmin
      .from("users")
      .select("points_balance")
      .eq("id", user.id)
      .single();

    if (getUserError || !currentUser) {
      return new Response(
        JSON.stringify({ error: "Utilisateur non trouvé" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Vérifier le solde
    if (currentUser.points_balance < amount) {
      return new Response(
        JSON.stringify({ error: "Solde insuffisant" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculer les frais et le montant net
    const fee = amount * WITHDRAWAL_FEE_RATE;
    const netAmount = amount - fee;
    const newBalance = currentUser.points_balance - amount;

    // Mettre à jour le solde
    const { error: updateError } = await supabaseAdmin
      .from("users")
      .update({ points_balance: newBalance })
      .eq("id", user.id);

    if (updateError) {
      return new Response(
        JSON.stringify({ error: "Erreur lors du retrait" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Enregistrer la transaction
    await supabaseAdmin.from("transactions").insert({
      user_id: user.id,
      type: "withdrawal",
      amount: -amount,
      balance_after: newBalance,
      metadata: {
        gross_amount: amount,
        fee: fee,
        net_amount: netAmount,
        fee_rate: WITHDRAWAL_FEE_RATE,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        grossAmount: amount,
        fee,
        netAmount,
        newBalance,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erreur interne" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
