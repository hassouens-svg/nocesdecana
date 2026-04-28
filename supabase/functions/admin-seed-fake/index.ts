// Admin-only: seeds a fictional wedding with rich test data.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const auth = req.headers.get("Authorization") || "";
    const { data: { user } } = await sb.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) throw new Error("unauthorized");
    const { data: adm } = await sb.from("admins").select("id").eq("user_id", user.id).maybeSingle();
    if (!adm) throw new Error("forbidden");

    const ts = Date.now();
    const email = `claire.julien.${ts}@demo-eternelle.app`;
    const password = "Demo2026!";
    const slug = `claire-et-julien-${ts.toString().slice(-5)}`;

    const { data: created, error: cErr } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
    if (cErr) throw cErr;
    const uid = created.user.id;

    const wDate = new Date(); wDate.setMonth(wDate.getMonth() + 6);
    const { data: wedding, error: wErr } = await sb.from("weddings").insert({
      user_id: uid, email, slug,
      partner1_name: "Claire", partner2_name: "Julien",
      wedding_date: wDate.toISOString().slice(0,10),
      plan: "premium",
      ceremony_location: "Église Saint-Pierre", ceremony_address: "Place de l'Église, Aix-en-Provence",
      ceremony_time: "15:00",
      reception_location: "Domaine de la Roseraie", reception_address: "Route des Vignes, Aix-en-Provence",
      reception_time: "19:00",
      welcome_message: "Nous sommes heureux de partager ce jour unique avec vous.",
      story_text: "Notre histoire a commencé par un café un matin de printemps...",
      template_id: "ivoire-sauge",
    }).select().single();
    if (wErr) throw wErr;

    const wid = wedding.id;

    // Guests
    const guests = [];
    const firsts = ["Sophie","Marc","Émilie","Antoine","Léa","Hugo","Camille","Nicolas","Marie","Thomas","Julie","Pierre","Inès","Maxime","Chloé","Lucas","Sarah","Adrien","Manon","Romain"];
    const lasts = ["Martin","Bernard","Dubois","Thomas","Robert","Petit","Richard","Durand","Moreau","Laurent"];
    const sides = ["bride","groom"];
    const groups = ["famille","amis","collegues"];
    const statuses = ["confirmed","confirmed","confirmed","declined","no_response"];
    for (let i = 0; i < 40; i++) {
      guests.push({
        wedding_id: wid,
        first_name: firsts[i % firsts.length],
        last_name: lasts[i % lasts.length],
        email: `invite${i}@demo.app`,
        side: sides[i % 2], group_type: groups[i % 3],
        rsvp_status: statuses[i % statuses.length],
        guest_count: (i % 3) + 1,
      });
    }
    await sb.from("guests").insert(guests);

    // Tasks
    const tasks = [
      { title: "Choisir le traiteur", category: "Restauration", priority: "high", status: "done" },
      { title: "Réserver le photographe", category: "Prestataires", priority: "high", status: "done" },
      { title: "Envoyer les faire-parts", category: "Communication", priority: "high", status: "in_progress" },
      { title: "Essayage robe", category: "Tenue", priority: "medium", status: "in_progress" },
      { title: "Choisir la musique", category: "Animation", priority: "medium", status: "todo" },
      { title: "Composer le plan de table", category: "Organisation", priority: "medium", status: "todo" },
      { title: "Acheter les alliances", category: "Tenue", priority: "high", status: "todo" },
      { title: "Réserver lune de miel", category: "Voyage", priority: "low", status: "todo" },
    ].map(t => ({ ...t, wedding_id: wid }));
    await sb.from("tasks").insert(tasks);

    // Budget
    const budget = [
      { category: "Lieu de réception", vendor_name: "Domaine de la Roseraie", estimated_amount: 8000, actual_amount: 8200, payment_status: "partial" },
      { category: "Traiteur", vendor_name: "Saveurs & Co", estimated_amount: 6000, actual_amount: 6500, payment_status: "deposit" },
      { category: "Photographe", vendor_name: "Studio Lumière", estimated_amount: 2500, actual_amount: 2500, payment_status: "paid" },
      { category: "DJ / Animation", vendor_name: "DJ Maxime", estimated_amount: 1200, actual_amount: 1200, payment_status: "deposit" },
      { category: "Robe & costume", estimated_amount: 3000, actual_amount: 2750, payment_status: "paid" },
      { category: "Fleurs", vendor_name: "Le Jardin Fleuri", estimated_amount: 1500, actual_amount: 1400, payment_status: "none" },
      { category: "Faire-parts", estimated_amount: 600, actual_amount: 580, payment_status: "paid" },
    ].map(b => ({ ...b, wedding_id: wid }));
    await sb.from("budget_items").insert(budget);

    // Vendors
    await sb.from("vendors").insert([
      { wedding_id: wid, name: "Domaine de la Roseraie", service_type: "Lieu", contract_amount: 8200, deposit_paid: 4000, payment_status: "partial", contact_email: "contact@roseraie.fr" },
      { wedding_id: wid, name: "Studio Lumière", service_type: "Photographe", contract_amount: 2500, deposit_paid: 2500, payment_status: "paid" },
      { wedding_id: wid, name: "Saveurs & Co", service_type: "Traiteur", contract_amount: 6500, deposit_paid: 2000, payment_status: "deposit" },
    ]);

    // Menus
    await sb.from("menus").insert({
      wedding_id: wid, moment: "diner",
      starters: [{ name: "Terrine de foie gras maison" }, { name: "Tartare de saumon, agrumes" }],
      mains: [{ name: "Filet de bœuf, sauce périgueux" }, { name: "Poisson du marché, beurre blanc" }],
      desserts: [{ name: "Pièce montée" }, { name: "Sélection de fromages" }],
      dietary_options: ["vegetarien","sans-gluten"],
    });

    // Guestbook
    await sb.from("guestbook_entries").insert([
      { wedding_id: wid, name: "Sophie", message: "Vous êtes magnifiques, tous mes vœux de bonheur !", is_approved: true, is_pinned: true },
      { wedding_id: wid, name: "Marc", message: "Bravo à vous deux, beaucoup d'amour pour la suite.", is_approved: true },
      { wedding_id: wid, name: "Émilie", message: "Quelle belle journée en perspective !", is_approved: false },
    ]);

    // Gifts
    await sb.from("gift_items").insert([
      { wedding_id: wid, title: "Service à thé en porcelaine", price: 120, description: "Pour les matins en amoureux" },
      { wedding_id: wid, title: "Week-end gastronomique", price: 350, reserved_by_name: "Famille Dupont" },
      { wedding_id: wid, title: "Robot pâtissier", price: 280 },
    ]);

    await sb.from("cagnotte").insert({ wedding_id: wid, title: "Voyage de noces — Bali", goal_amount: 4000, current_amount: 1850, description: "Aidez-nous à partir loin." });

    return new Response(JSON.stringify({ success: true, email, password, slug, wedding_id: wid }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
