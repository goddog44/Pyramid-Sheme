import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PurchaseRequest {
  machineTypeId: string;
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

    const { machineTypeId }: PurchaseRequest = await req.json();

    if (!machineTypeId) {
      return new Response(
        JSON.stringify({ error: "ID du type de machine requis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Récupérer le type de machine
    const { data: machineType, error: machineTypeError } = await supabase
      .from("machine_types")
      .select("*")
      .eq("id", machineTypeId)
      .eq("is_active", true)
      .maybeSingle();

    if (machineTypeError || !machineType) {
      return new Response(
        JSON.stringify({ error: "Type de machine invalide" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Récupérer l'utilisateur actuel
    const { data: currentUser, error: getUserError } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", user.id)
      .single();

    if (getUserError || !currentUser) {
      return new Response(
        JSON.stringify({ error: "Utilisateur non trouvé" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Vérifier le solde
    if (currentUser.points_balance < machineType.price) {
      return new Response(
        JSON.stringify({ error: "Solde insuffisant" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculer les gains journaliers et la date d'expiration
    const dailyEarnings = machineType.price * machineType.daily_return_rate;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + machineType.duration_days);

    // Déduire le prix de la machine
    const newBalance = currentUser.points_balance - machineType.price;

    // Mettre à jour le solde
    const { error: updateBalanceError } = await supabaseAdmin
      .from("users")
      .update({ points_balance: newBalance })
      .eq("id", user.id);

    if (updateBalanceError) {
      return new Response(
        JSON.stringify({ error: "Erreur lors de la mise à jour du solde" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Créer la machine
    const { data: newMachine, error: insertMachineError } = await supabaseAdmin
      .from("machines")
      .insert({
        user_id: user.id,
        price: machineType.price,
        daily_earnings: dailyEarnings,
        total_earned: 0,
        expiry_date: expiryDate.toISOString(),
        is_active: true,
      })
      .select()
      .single();

    if (insertMachineError || !newMachine) {
      // Rollback: rembourser l'utilisateur
      await supabaseAdmin
        .from("users")
        .update({ points_balance: currentUser.points_balance })
        .eq("id", user.id);

      return new Response(
        JSON.stringify({ error: "Erreur lors de la création de la machine" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Enregistrer la transaction d'achat
    await supabaseAdmin.from("transactions").insert({
      user_id: user.id,
      type: "machine_purchase",
      amount: -machineType.price,
      balance_after: newBalance,
      related_machine_id: newMachine.id,
      metadata: { machine_price: machineType.price },
    });

    // Si l'utilisateur a été parrainé, donner 25% au parrain
    if (currentUser.referred_by) {
      const referralBonus = machineType.price * 0.25;

      const { data: referrer, error: getReferrerError } = await supabaseAdmin
        .from("users")
        .select("points_balance")
        .eq("id", currentUser.referred_by)
        .single();

      if (!getReferrerError && referrer) {
        const newReferrerBalance = referrer.points_balance + referralBonus;

        await supabaseAdmin
          .from("users")
          .update({ points_balance: newReferrerBalance })
          .eq("id", currentUser.referred_by);

        await supabaseAdmin.from("transactions").insert({
          user_id: currentUser.referred_by,
          type: "referral_bonus",
          amount: referralBonus,
          balance_after: newReferrerBalance,
          related_user_id: user.id,
          related_machine_id: newMachine.id,
          metadata: { commission_rate: 0.25, machine_price: machineType.price },
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        machine: {
          id: newMachine.id,
          price: machineType.price,
          dailyEarnings,
          expiryDate: expiryDate.toISOString(),
        },
        newBalance,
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
