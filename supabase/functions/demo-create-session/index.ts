// Creates a temporary demo account (valid 5 minutes) fully populated with sample data.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const FIRSTS = ["Sophie","Marc","Émilie","Antoine","Léa","Hugo","Camille","Nicolas","Marie","Thomas","Julie","Pierre","Inès","Maxime","Chloé","Lucas","Sarah","Adrien","Manon","Romain","Clara","Paul","Alice","Victor","Élise","Mathieu","Jeanne","Louis","Anaïs","Étienne","Charlotte","Gabriel","Margot","Raphaël","Olivia","Arthur","Pauline","Vincent","Léna","Florent"];
const LASTS = ["Martin","Bernard","Dubois","Thomas","Robert","Petit","Richard","Durand","Moreau","Laurent","Simon","Michel","Lefèvre","Leroy","Roux","David","Bertrand","Morel","Fournier","Girard","Bonnet","Dupont","Lambert","Fontaine","Rousseau","Vincent","Müller","Lemoine","Faure","Mercier"];
const SIDES = ["bride","groom"];
const GROUPS = ["famille","amis","collegues"];
const RSVPS = ["confirmed","confirmed","confirmed","confirmed","declined","no_response"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const ts = Date.now();
    const uniq = Math.random().toString(36).slice(2, 8);
    const email = `demo-${ts}-${uniq}@nocesdecana.demo`;
    const password = `Demo!${Math.random().toString(36).slice(2, 10)}A1`;
    const slug = `demo-${ts.toString().slice(-6)}${uniq}`;

    const { data: created, error: cErr } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
    if (cErr) throw cErr;
    const uid = created.user.id;

    const wDate = new Date(); wDate.setMonth(wDate.getMonth() + 6);
    const expires = new Date(Date.now() + 5 * 60 * 1000);

    const { data: wedding, error: wErr } = await sb.from("weddings").insert({
      user_id: uid, email, slug,
      partner1_name: "Claire", partner2_name: "Julien",
      wedding_date: wDate.toISOString().slice(0, 10),
      plan: "premium",
      ceremony_location: "Église Saint-Pierre", ceremony_address: "Place de l'Église, Aix-en-Provence", ceremony_time: "15:00",
      reception_location: "Domaine de la Roseraie", reception_address: "Route des Vignes, Aix-en-Provence", reception_time: "19:00",
      welcome_message: "Bienvenue dans notre démo — explorez toutes les fonctionnalités pendant 5 minutes.",
      story_text: "Notre histoire a commencé par un café un matin de printemps...",
      template_id: "ivoire-sauge",
      couple_photo_url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
      hero_image_url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80",
      is_demo: true,
      demo_expires_at: expires.toISOString(),
      tour_completed: false,
    }).select().single();
    if (wErr) throw wErr;

    const wid = wedding.id;

    // 25 tables of 8 placed on a grid
    const tables = [];
    for (let i = 0; i < 25; i++) {
      const col = i % 5, row = Math.floor(i / 5);
      tables.push({
        wedding_id: wid,
        name: `Table ${i + 1}`,
        shape: "round",
        capacity: 8,
        chair_count: 8,
        position_x: 120 + col * 180,
        position_y: 120 + row * 180,
      });
    }
    const { data: insertedTables, error: tErr } = await sb.from("plan_tables").insert(tables).select("id");
    if (tErr) throw tErr;

    // 200 guests, assigned to tables (8 per table)
    const guests = [];
    for (let i = 0; i < 200; i++) {
      guests.push({
        wedding_id: wid,
        first_name: FIRSTS[i % FIRSTS.length],
        last_name: LASTS[(i * 3) % LASTS.length],
        email: `invite${i}@demo.app`,
        side: SIDES[i % 2],
        group_type: GROUPS[i % 3],
        rsvp_status: RSVPS[i % RSVPS.length],
        guest_count: 1,
        table_id: insertedTables[Math.floor(i / 8)]?.id ?? null,
        seat_number: (i % 8) + 1,
      });
    }
    // batch insert (200 rows is fine in a single call)
    const { error: gErr } = await sb.from("guests").insert(guests);
    if (gErr) throw gErr;

    // Tasks
    await sb.from("tasks").insert([
      { wedding_id: wid, title: "Choisir le traiteur", category: "Restauration", priority: "high", status: "done", progress: 100 },
      { wedding_id: wid, title: "Réserver le photographe", category: "Prestataires", priority: "high", status: "done", progress: 100 },
      { wedding_id: wid, title: "Envoyer les faire-parts", category: "Communication", priority: "high", status: "in_progress", progress: 60 },
      { wedding_id: wid, title: "Essayage robe", category: "Tenue", priority: "medium", status: "in_progress", progress: 40 },
      { wedding_id: wid, title: "Choisir la musique", category: "Animation", priority: "medium", status: "todo", progress: 0 },
      { wedding_id: wid, title: "Composer le plan de table", category: "Organisation", priority: "medium", status: "done", progress: 100 },
      { wedding_id: wid, title: "Acheter les alliances", category: "Tenue", priority: "high", status: "todo", progress: 0 },
      { wedding_id: wid, title: "Réserver lune de miel", category: "Voyage", priority: "low", status: "todo", progress: 0 },
    ]);

    // Budget
    await sb.from("budget_items").insert([
      { wedding_id: wid, category: "Lieu de réception", vendor_name: "Domaine de la Roseraie", estimated_amount: 8000, actual_amount: 8200, payment_status: "deposit" },
      { wedding_id: wid, category: "Traiteur", vendor_name: "Saveurs & Co", estimated_amount: 12000, actual_amount: 12500, payment_status: "deposit" },
      { wedding_id: wid, category: "Photographe", vendor_name: "Studio Lumière", estimated_amount: 2500, actual_amount: 2500, payment_status: "paid" },
      { wedding_id: wid, category: "DJ / Animation", vendor_name: "DJ Maxime", estimated_amount: 1200, actual_amount: 1200, payment_status: "deposit" },
      { wedding_id: wid, category: "Robe & costume", estimated_amount: 3000, actual_amount: 2750, payment_status: "paid" },
      { wedding_id: wid, category: "Fleurs", vendor_name: "Le Jardin Fleuri", estimated_amount: 1500, actual_amount: 1400, payment_status: "none" },
      { wedding_id: wid, category: "Faire-parts", estimated_amount: 600, actual_amount: 580, payment_status: "paid" },
    ]);

    // Vendors
    await sb.from("vendors").insert([
      { wedding_id: wid, name: "Domaine de la Roseraie", service_type: "Lieu", contract_amount: 8200, deposit_paid: 4000, payment_status: "partial", contact_email: "contact@roseraie.fr" },
      { wedding_id: wid, name: "Studio Lumière", service_type: "Photographe", contract_amount: 2500, deposit_paid: 2500, payment_status: "paid" },
      { wedding_id: wid, name: "Saveurs & Co", service_type: "Traiteur", contract_amount: 12500, deposit_paid: 4000, payment_status: "deposit" },
      { wedding_id: wid, name: "Le Jardin Fleuri", service_type: "Fleuriste", contract_amount: 1400, deposit_paid: 0, payment_status: "none" },
    ]);

    // Menu
    await sb.from("menus").insert({
      wedding_id: wid, moment: "diner",
      starters: [{ name: "Terrine de foie gras maison" }, { name: "Tartare de saumon, agrumes" }],
      mains: [{ name: "Filet de bœuf, sauce périgueux" }, { name: "Poisson du marché, beurre blanc" }],
      desserts: [{ name: "Pièce montée" }, { name: "Sélection de fromages" }],
      dietary_options: ["vegetarien", "sans-gluten"],
    });

    // Guestbook
    await sb.from("guestbook_entries").insert([
      { wedding_id: wid, name: "Sophie", message: "Vous êtes magnifiques, tous mes vœux !", is_approved: true, is_pinned: true },
      { wedding_id: wid, name: "Marc", message: "Bravo à vous deux !", is_approved: true },
    ]);

    // Gifts + cagnotte
    await sb.from("gift_items").insert([
      { wedding_id: wid, title: "Service à thé en porcelaine", price: 120 },
      { wedding_id: wid, title: "Week-end gastronomique", price: 350, reserved_by_name: "Famille Dupont" },
      { wedding_id: wid, title: "Robot pâtissier", price: 280 },
    ]);
    await sb.from("cagnotte").insert({ wedding_id: wid, title: "Voyage de noces — Bali", goal_amount: 4000, current_amount: 1850, description: "Aidez-nous à partir loin." });

    return new Response(JSON.stringify({ success: true, email, password, slug, wedding_id: wid, expires_at: expires.toISOString() }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
