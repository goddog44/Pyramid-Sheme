import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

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

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Utilisateur non trouvé" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Récupérer tous les types de machines actifs
    const { data: machineTypes, error: machineTypesError } = await supabase
      .from("machine_types")
      .select("*")
      .eq("is_active", true)
      .order("price", { ascending: true });

    if (machineTypesError) {
      return new Response(
        JSON.stringify({ error: "Erreur lors de la récupération des types de machines" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculer les informations pour chaque type
    const enrichedMachineTypes = machineTypes?.map((mt) => {
      const dailyEarnings = mt.price * mt.daily_return_rate;
      const totalReturn = dailyEarnings * mt.duration_days;
      const roi = ((totalReturn - mt.price) / mt.price) * 100;

      return {
        id: mt.id,
        price: mt.price,
        dailyReturnRate: mt.daily_return_rate,
        dailyEarnings,
        durationDays: mt.duration_days,
        totalReturn,
        roi,
        createdAt: mt.created_at,
      };
    }) || [];

    return new Response(
      JSON.stringify({ machineTypes: enrichedMachineTypes }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erreur interne" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
