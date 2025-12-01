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

    // Récupérer les données de l'utilisateur
    const { data: userData, error: getUserError } = await supabase
      .from("users")
      .select(`
        id,
        email,
        referral_code,
        referred_by,
        points_balance,
        last_daily_bonus,
        created_at
      `)
      .eq("id", user.id)
      .single();

    if (getUserError || !userData) {
      return new Response(
        JSON.stringify({ error: "Utilisateur non trouvé" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Récupérer les machines actives
    const { data: machines, error: machinesError } = await supabase
      .from("machines")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    // Récupérer les transactions récentes
    const { data: transactions, error: transactionsError } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    // Compter les filleuls
    const { count: referralsCount } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("referred_by", user.id);

    // Vérifier si le bonus quotidien est disponible
    const today = new Date().toISOString().split("T")[0];
    const canCollectDailyBonus = userData.last_daily_bonus !== today;

    return new Response(
      JSON.stringify({
        user: {
          id: userData.id,
          email: userData.email,
          referralCode: userData.referral_code,
          pointsBalance: userData.points_balance,
          lastDailyBonus: userData.last_daily_bonus,
          canCollectDailyBonus,
          referralsCount: referralsCount || 0,
          createdAt: userData.created_at,
        },
        machines: machines || [],
        recentTransactions: transactions || [],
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
