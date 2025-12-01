import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

/**
 * Cette fonction doit être appelée quotidiennement (via un cron job)
 * pour calculer et distribuer les gains de toutes les machines actives.
 */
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

    const today = new Date().toISOString().split("T")[0];

    // Récupérer toutes les machines actives qui n'ont pas encore reçu leurs gains aujourd'hui
    const { data: machines, error: machinesError } = await supabase
      .from("machines")
      .select("*")
      .eq("is_active", true)
      .lt("expiry_date", new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())
      .neq("last_earnings_date", today);

    if (machinesError) {
      return new Response(
        JSON.stringify({ error: "Erreur lors de la récupération des machines" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!machines || machines.length === 0) {
      return new Response(
        JSON.stringify({ message: "Aucune machine à traiter", processed: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let processedCount = 0;
    let expiredCount = 0;

    for (const machine of machines) {
      const expiryDate = new Date(machine.expiry_date);
      const now = new Date();

      // Vérifier si la machine a expiré
      if (now >= expiryDate) {
        await supabase
          .from("machines")
          .update({ is_active: false })
          .eq("id", machine.id);
        expiredCount++;
        continue;
      }

      // Calculer les jours depuis le dernier calcul
      const lastEarningsDate = new Date(machine.last_earnings_date);
      const daysSinceLastEarnings = Math.floor(
        (now.getTime() - lastEarningsDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysSinceLastEarnings < 1) {
        continue;
      }

      // Calculer les gains à ajouter (peut être multiple de jours si le cron a sauté)
      const earningsToAdd = machine.daily_earnings * daysSinceLastEarnings;
      const newTotalEarned = machine.total_earned + earningsToAdd;

      // Mettre à jour la machine
      await supabase
        .from("machines")
        .update({
          total_earned: newTotalEarned,
          last_earnings_date: today,
        })
        .eq("id", machine.id);

      // Récupérer le solde actuel de l'utilisateur
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("points_balance")
        .eq("id", machine.user_id)
        .single();

      if (userError || !user) {
        continue;
      }

      const newBalance = user.points_balance + earningsToAdd;

      // Mettre à jour le solde de l'utilisateur
      await supabase
        .from("users")
        .update({ points_balance: newBalance })
        .eq("id", machine.user_id);

      // Enregistrer la transaction
      await supabase.from("transactions").insert({
        user_id: machine.user_id,
        type: "machine_earnings",
        amount: earningsToAdd,
        balance_after: newBalance,
        related_machine_id: machine.id,
        metadata: {
          days_processed: daysSinceLastEarnings,
          daily_earnings: machine.daily_earnings,
        },
      });

      processedCount++;
    }

    return new Response(
      JSON.stringify({
        success: true,
        processed: processedCount,
        expired: expiredCount,
        total: machines.length,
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
