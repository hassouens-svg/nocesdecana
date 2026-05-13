import { useState, useRef, useMemo, useEffect, Suspense } from "react";
import { Canvas, useThree, useLoader } from "@react-three/fiber";
import { OrbitControls, TransformControls, Html, Grid, Environment } from "@react-three/drei";
import * as THREE from "three";
import { TextureLoader } from "three";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Upload, Trash2, Plus, RotateCw, Move, Maximize2, Eye, X, Search, Wand2, Camera, Printer } from "lucide-react";

interface Plan3DModeProps {
  wedding: any;
  refreshWedding: () => void;
}

type TableShape = "round" | "rect" | "square";

interface RoomConfig {
  width_m: number;
  length_m: number;
  height_m: number;
  wall_color: string;
  floor_color: string;
  style?: string;
  photos?: { url: string; wall: "front" | "back" | "left" | "right" }[];
}

const DEFAULT_ROOM: RoomConfig = {
  width_m: 12, length_m: 16, height_m: 4,
  wall_color: "#F5F1E8", floor_color: "#8B7355", photos: [],
};

export default function Plan3DMode({ wedding, refreshWedding }: Plan3DModeProps) {
  const room: RoomConfig = useMemo(
    () => ({ ...DEFAULT_ROOM, ...(wedding.room_3d_config || {}) }),
    [wedding.room_3d_config],
  );

  const [tables, setTables] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [transformMode, setTransformMode] = useState<"translate" | "rotate">("translate");
  const [analyzing, setAnalyzing] = useState(false);
  const [seatModal, setSeatModal] = useState<{ tableId: string; seat: number } | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const exportPrint = () => {
    const canvas = canvasContainerRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) { toast.error("Canvas 3D introuvable"); return; }
    // Forcer un rendu frais avant capture
    const dataUrl = canvas.toDataURL("image/png");
    const w = window.open("", "_blank");
    if (!w) { toast.error("Autorise les pop-ups pour imprimer"); return; }
    const tablesList = tables.map(t => {
      const occ = guests.filter(g => g.table_id === t.id);
      return `<div style="margin-bottom:10px"><strong>${t.name}</strong> — ${occ.length}/${t.capacity || 8} sièges<br/><small>${occ.map(g => `${g.first_name} ${g.last_name || ""}`).join(", ") || "—"}</small></div>`;
    }).join("");
    w.document.write(`<!doctype html><html><head><title>Plan 3D — ${wedding.couple_name_1 || "Plan de table"}</title>
      <style>
        body{font-family:Georgia,serif;color:#1a1a1a;padding:24px;max-width:900px;margin:auto}
        h1{font-size:22px;margin:0 0 16px;border-bottom:2px solid #C9A96E;padding-bottom:8px}
        h2{font-size:14px;text-transform:uppercase;letter-spacing:2px;color:#888;margin:24px 0 8px}
        img{width:100%;height:auto;border:1px solid #ddd}
        .list{font-size:12px;line-height:1.5;column-count:2;column-gap:24px}
        @media print{button{display:none}}
      </style></head><body>
      <button onclick="window.print()" style="float:right;padding:8px 16px;background:#1a1a1a;color:#fff;border:0;cursor:pointer">🖨 Imprimer / PDF</button>
      <h1>Plan de table 3D</h1>
      <img src="${dataUrl}" alt="Plan 3D" />
      <h2>Tables (${tables.length})</h2>
      <div class="list">${tablesList || "<em>Aucune table</em>"}</div>
      <script>window.onload=()=>setTimeout(()=>window.print(),400)<\/script>
      </body></html>`);
    w.document.close();
  };

  const load = async () => {
    if (!wedding) return;
    const [{ data: t }, { data: g }] = await Promise.all([
      supabase.from("plan_tables").select("*").eq("wedding_id", wedding.id),
      supabase.from("guests").select("*").eq("wedding_id", wedding.id).order("first_name"),
    ]);
    setTables(t || []);
    setGuests(g || []);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [wedding?.id]);

  const selectedTable = tables.find((t) => t.id === selectedId);

  /* ---------- Upload + génération ---------- */
  const uploadPhoto = async (file: File, idx: number): Promise<string> => {
    const path = `${wedding.id}/${Date.now()}_${idx}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("room-photos").upload(path, file, { upsert: true });
    if (error) throw error;
    return supabase.storage.from("room-photos").getPublicUrl(path).data.publicUrl;
  };

  const generateRoom = async (dims: { width_m: number; length_m: number; height_m: number }, wallPhotos: { wall: "front"|"back"|"left"|"right"; file?: File; url?: string }[]) => {
    setAnalyzing(true);
    try {
      // 1. Upload des nouvelles photos
      const photos: { url: string; wall: "front"|"back"|"left"|"right" }[] = [];
      for (let i = 0; i < wallPhotos.length; i++) {
        const wp = wallPhotos[i];
        if (wp.url) photos.push({ url: wp.url, wall: wp.wall });
        else if (wp.file) {
          const url = await uploadPhoto(wp.file, i);
          photos.push({ url, wall: wp.wall });
        }
      }

      // 2. Couleur murs/sol via IA si on a au moins une photo (sinon défaut)
      let wall_color = room.wall_color || "#F5F1E8";
      let floor_color = room.floor_color || "#8B7355";
      if (photos.length > 0) {
        try {
          toast.info("Analyse des couleurs par l'IA…");
          const { data: ai } = await supabase.functions.invoke("analyze-room-photos", {
            body: { photoUrls: photos.map(p => p.url) },
          });
          if (ai?.wall_color) wall_color = ai.wall_color;
          if (ai?.floor_color) floor_color = ai.floor_color;
        } catch { /* on garde les défauts */ }
      }

      const newConfig: RoomConfig = { ...dims, wall_color, floor_color, photos };
      await supabase.from("weddings").update({ room_3d_config: newConfig as any }).eq("id", wedding.id);
      refreshWedding();
      toast.success("Salle 3D enregistrée !");
    } catch (e: any) {
      toast.error(e.message || "Erreur");
    } finally {
      setAnalyzing(false);
    }
  };


  const updateRoom = async (patch: Partial<RoomConfig>) => {
    const next = { ...room, ...patch };
    await supabase.from("weddings").update({ room_3d_config: next as any }).eq("id", wedding.id);
    refreshWedding();
  };

  /* ---------- Tables ---------- */
  const addTable = async (shape: TableShape) => {
    const name = `Table ${tables.length + 1}`;
    const { error } = await supabase.from("plan_tables").insert({
      wedding_id: wedding.id, name,
      shape, capacity: 8, chair_count: 8,
      position_3d: { x: 0, y: 0, z: 0 }, rotation_3d: 0,
      width: 1.6, length: 1.6, radius: 0.8,
      position_x: 0, position_y: 0, rotation: 0,
    });
    if (error) toast.error(error.message); else load();
  };

  const updateTable = async (id: string, patch: any) => {
    setTables(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
    await supabase.from("plan_tables").update(patch).eq("id", id);
  };

  const deleteTable = async (id: string) => {
    if (!confirm("Supprimer cette table ?")) return;
    await supabase.from("guests").update({ table_id: null, seat_number_3d: null }).eq("table_id", id);
    await supabase.from("plan_tables").delete().eq("id", id);
    setSelectedId(null);
    load();
  };

  /* ---------- Affectation chaise ---------- */
  const assignSeat = async (guestId: string) => {
    if (!seatModal) return;
    await supabase.from("guests").update({
      table_id: seatModal.tableId, seat_number_3d: seatModal.seat,
    }).eq("id", guestId);
    setSeatModal(null);
    load();
  };
  const clearSeat = async (tableId: string, seat: number) => {
    const occupant = guests.find(g => g.table_id === tableId && g.seat_number_3d === seat);
    if (occupant) await supabase.from("guests").update({ seat_number_3d: null, table_id: null }).eq("id", occupant.id);
    load();
  };

  const hasRoom = !!(wedding.room_3d_config && Object.keys(wedding.room_3d_config).length > 0);

  /* ============ Étape 1 : aucune salle générée ============ */
  if (!hasRoom) {
    return <SetupForm onGenerate={generateRoom} analyzing={analyzing} onSkip={() => updateRoom(DEFAULT_ROOM)} />;
  }

  /* ============ Étape 2 : éditeur 3D ============ */
  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-4 h-[calc(100vh-14rem)]">
      {/* ----- Canvas 3D ----- */}
      <div ref={canvasContainerRef} className="relative bg-soft-black border border-border overflow-hidden">
        <Canvas
          gl={{ preserveDrawingBuffer: true }}
          shadows
          camera={{ position: [room.width_m * 0.7, room.height_m * 1.5, room.length_m * 0.7], fov: 50 }}
          dpr={[1, 1.5]}
          onPointerMissed={() => setSelectedId(null)}
        >
          <Suspense fallback={<Html center className="text-ivory">Chargement…</Html>}>
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 15, 10]} intensity={0.8} castShadow />
            <Environment preset="apartment" />
            <Room config={room} />
            <Grid args={[room.width_m, room.length_m]} cellColor="#666" sectionColor="#999" fadeDistance={40} infiniteGrid={false} position={[0, 0.005, 0]} />
            {tables.map((t) => (
              <Table3D
                key={t.id}
                table={t}
                guests={guests.filter((g) => g.table_id === t.id)}
                selected={selectedId === t.id}
                onSelect={() => setSelectedId(t.id)}
                onSeatClick={(seat) => setSeatModal({ tableId: t.id, seat })}
                onTransform={(patch) => updateTable(t.id, patch)}
                transformMode={transformMode}
                roomBounds={{ w: room.width_m, l: room.length_m }}
              />
            ))}
            <OrbitControls
              makeDefault
              enableDamping
              maxPolarAngle={Math.PI / 2.05}
              target={[0, 1, 0]}
              minDistance={2}
              maxDistance={50}
            />
          </Suspense>
        </Canvas>

        {/* Toolbar canvas */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          <div className="bg-card/90 backdrop-blur border border-border p-1 flex gap-1">
            <button onClick={() => addTable("round")} className="px-3 py-2 text-xs hover:bg-secondary flex items-center gap-1" title="Table ronde">
              <Plus className="w-3 h-3" /> Ronde
            </button>
            <button onClick={() => addTable("rect")} className="px-3 py-2 text-xs hover:bg-secondary flex items-center gap-1" title="Table rectangulaire">
              <Plus className="w-3 h-3" /> Rect.
            </button>
            <button onClick={() => addTable("square")} className="px-3 py-2 text-xs hover:bg-secondary flex items-center gap-1" title="Table carrée">
              <Plus className="w-3 h-3" /> Carrée
            </button>
          </div>
          {selectedTable && (
            <div className="bg-card/90 backdrop-blur border border-border p-1 flex gap-1">
              <button onClick={() => setTransformMode("translate")} className={`px-3 py-2 text-xs flex items-center gap-1 ${transformMode === "translate" ? "bg-gold-dark text-ivory" : "hover:bg-secondary"}`} title="Déplacer">
                <Move className="w-3 h-3" />
              </button>
              <button onClick={() => setTransformMode("rotate")} className={`px-3 py-2 text-xs flex items-center gap-1 ${transformMode === "rotate" ? "bg-gold-dark text-ivory" : "hover:bg-secondary"}`} title="Pivoter">
                <RotateCw className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Bouton imprimer / PDF */}
        <button onClick={exportPrint}
          className="absolute top-3 right-3 bg-card/90 backdrop-blur border border-border px-3 py-2 text-xs hover:bg-secondary flex items-center gap-1.5"
          title="Imprimer ou exporter en PDF">
          <Printer className="w-3.5 h-3.5" /> Imprimer / PDF
        </button>

        <div className="absolute bottom-3 left-3 bg-card/90 backdrop-blur border border-border px-3 py-2 text-[10px] text-foreground/70">
          Clic-gauche : orbite · Clic-droit : pan · Molette : zoom · Clic table : sélectionner
        </div>
      </div>

      {/* ----- Panneau latéral ----- */}
      <aside className="bg-card border border-border overflow-y-auto">
        {selectedTable ? (
          <TablePanel
            table={selectedTable}
            guests={guests.filter(g => g.table_id === selectedTable.id)}
            onUpdate={(p) => updateTable(selectedTable.id, p)}
            onDelete={() => deleteTable(selectedTable.id)}
            onClose={() => setSelectedId(null)}
            onSeatClick={(s) => setSeatModal({ tableId: selectedTable.id, seat: s })}
            onSeatClear={(s) => clearSeat(selectedTable.id, s)}
          />
        ) : (
          <RoomPanel room={room} onUpdate={updateRoom} onRegenerate={generateRoom} analyzing={analyzing} stats={{ tables: tables.length, assigned: guests.filter(g => g.seat_number_3d).length }} />
        )}
      </aside>

      {/* ----- Modal d'affectation chaise ----- */}
      {seatModal && (
        <SeatAssignModal
          guests={guests}
          seatModal={seatModal}
          tables={tables}
          onAssign={assignSeat}
          onClose={() => setSeatModal(null)}
        />
      )}
    </div>
  );
}

/* ============================================================
   <Room /> : sol, plafond, 4 murs avec textures photos
   ============================================================ */
function Room({ config }: { config: RoomConfig }) {
  const { width_m, length_m, height_m, wall_color, floor_color, photos } = config;
  const halfW = width_m / 2;
  const halfL = length_m / 2;
  const photoUrls = (photos || []).map(p => p.url);
  const textures = useLoader(TextureLoader, photoUrls.length ? photoUrls : ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="]);
  const photoMap: Record<string, THREE.Texture | undefined> = {};
  (photos || []).forEach((p, i) => { if (textures[i]) photoMap[p.wall] = textures[i]; });

  const wallMat = (wall: "front" | "back" | "left" | "right") => {
    const tex = photoMap[wall];
    if (tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
      return <meshBasicMaterial map={tex} side={THREE.DoubleSide} />;
    }
    return <meshStandardMaterial color={wall_color} side={THREE.DoubleSide} />;
  };

  return (
    <group>
      {/* Sol */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width_m, length_m]} />
        <meshStandardMaterial color={floor_color} />
      </mesh>
      {/* Plafond */}
      <mesh position={[0, height_m, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width_m, length_m]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      {/* Mur arrière (back, z=-halfL) */}
      <mesh position={[0, height_m / 2, -halfL]}>
        <planeGeometry args={[width_m, height_m]} />
        {wallMat("back")}
      </mesh>
      {/* Mur avant (front, z=+halfL) */}
      <mesh position={[0, height_m / 2, halfL]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width_m, height_m]} />
        {wallMat("front")}
      </mesh>
      {/* Mur gauche */}
      <mesh position={[-halfW, height_m / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[length_m, height_m]} />
        {wallMat("left")}
      </mesh>
      {/* Mur droit */}
      <mesh position={[halfW, height_m / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[length_m, height_m]} />
        {wallMat("right")}
      </mesh>
    </group>
  );
}

/* ============================================================
   <Table3D /> : table + chaises + numéros + drag
   ============================================================ */
function Table3D({ table, guests, selected, onSelect, onSeatClick, onTransform, transformMode, roomBounds }: any) {
  const groupRef = useRef<THREE.Group>(null);
  const pos = table.position_3d || { x: 0, y: 0, z: 0 };
  const rot = table.rotation_3d || 0;
  const cap = table.capacity || 8;

  const handleObjectChange = () => {
    if (!groupRef.current) return;
    const p = groupRef.current.position;
    const r = groupRef.current.rotation.y;
    const half_w = roomBounds.w / 2 - 0.5;
    const half_l = roomBounds.l / 2 - 0.5;
    const x = Math.max(-half_w, Math.min(half_w, p.x));
    const z = Math.max(-half_l, Math.min(half_l, p.z));
    p.x = x; p.y = 0; p.z = z;
    onTransform({ position_3d: { x, y: 0, z }, rotation_3d: r });
  };

  // Positions des chaises
  const seats = useMemo(() => {
    const arr: { x: number; z: number; angle: number; num: number }[] = [];
    if (table.shape === "round") {
      const r = (table.radius || 0.8) + 0.5;
      for (let i = 0; i < cap; i++) {
        const a = (i / cap) * Math.PI * 2;
        arr.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, angle: a + Math.PI / 2, num: i + 1 });
      }
    } else {
      // rect/square : répartition sur les 4 côtés
      const w = (table.width || 1.6) / 2 + 0.4;
      const l = (table.length || 1.6) / 2 + 0.4;
      const perSide = Math.max(1, Math.ceil(cap / 4));
      let n = 0;
      const sides = [
        { sign: 1, axis: "z" as const, fixed: l, dir: 0 },
        { sign: -1, axis: "z" as const, fixed: -l, dir: Math.PI },
        { sign: 1, axis: "x" as const, fixed: w, dir: -Math.PI / 2 },
        { sign: -1, axis: "x" as const, fixed: -w, dir: Math.PI / 2 },
      ];
      for (const s of sides) {
        for (let i = 0; i < perSide && n < cap; i++) {
          const t = perSide === 1 ? 0 : (i / (perSide - 1) - 0.5) * (s.axis === "z" ? (table.width || 1.6) : (table.length || 1.6));
          if (s.axis === "z") arr.push({ x: t, z: s.fixed, angle: s.dir, num: ++n });
          else arr.push({ x: s.fixed, z: t, angle: s.dir, num: ++n });
        }
      }
    }
    return arr;
  }, [table.shape, table.capacity, table.radius, table.width, table.length]);

  const tableMesh = (
    <group ref={groupRef} position={[pos.x, 0, pos.z]} rotation={[0, rot, 0]} onClick={(e) => { e.stopPropagation(); onSelect(); }}>
      {/* Plateau */}
      <mesh position={[0, 0.75, 0]} castShadow>
        {table.shape === "round" ? (
          <cylinderGeometry args={[table.radius || 0.8, table.radius || 0.8, 0.05, 32]} />
        ) : (
          <boxGeometry args={[table.width || 1.6, 0.05, table.length || 1.6]} />
        )}
        <meshStandardMaterial color={selected ? "#C9A96E" : "#E8DFC8"} />
      </mesh>
      {/* Pied */}
      <mesh position={[0, 0.375, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 0.75, 8]} />
        <meshStandardMaterial color="#5C4530" />
      </mesh>
      {/* Étiquette nom + nb chaises */}
      <Html position={[0, 1, 0]} center distanceFactor={10} occlude={false}>
        <div className={`px-2 py-0.5 text-[10px] font-medium pointer-events-none whitespace-nowrap text-center ${selected ? "bg-gold-dark text-ivory" : "bg-card border border-border"}`}>
          <div>{table.name}</div>
          <div className="text-[8px] opacity-70">{cap} chaises</div>
        </div>
      </Html>
      {/* Marqueurs de sièges (plats, discrets) */}
      {seats.map((s) => {
        const occupant = guests.find((g: any) => g.seat_number_3d === s.num);
        return (
          <group key={s.num} position={[s.x, 0, s.z]}>
            {/* Petit disque au sol cliquable */}
            <mesh
              position={[0, 0.02, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              onClick={(e) => { e.stopPropagation(); onSelect(); onSeatClick(s.num); }}
            >
              <circleGeometry args={[0.18, 16]} />
              <meshBasicMaterial color={occupant ? "#7A8B6A" : "#C9A96E"} transparent opacity={0.85} />
            </mesh>
            <Html position={[0, 0.05, 0]} center distanceFactor={9} occlude={false}>
              <div className={`px-1 text-[9px] font-bold pointer-events-none whitespace-nowrap leading-tight ${occupant ? "text-white" : "text-soft-black"}`}>
                {s.num}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );

  if (selected) {
    return (
      <TransformControls
        mode={transformMode}
        showY={false}
        onObjectChange={handleObjectChange}
        size={0.6}
      >
        {tableMesh}
      </TransformControls>
    );
  }
  return tableMesh;
}

/* ============================================================
   Panneau latéral : édition table sélectionnée
   ============================================================ */
function TablePanel({ table, guests, onUpdate, onDelete, onClose, onSeatClick, onSeatClear }: any) {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="display text-lg">Édition table</h3>
        <button onClick={onClose} className="text-foreground/50 hover:text-foreground"><X className="w-4 h-4" /></button>
      </div>

      <div>
        <label className="text-[10px] uppercase tracking-widest text-foreground/60">Nom</label>
        <input
          value={table.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="w-full mt-1 px-3 py-2 bg-secondary/40 border border-border text-sm"
        />
      </div>

      <div>
        <label className="text-[10px] uppercase tracking-widest text-foreground/60">Forme</label>
        <div className="grid grid-cols-3 gap-1 mt-1">
          {(["round", "rect", "square"] as TableShape[]).map(s => (
            <button key={s} onClick={() => onUpdate({ shape: s })}
              className={`py-2 text-xs ${table.shape === s ? "bg-gold-dark text-ivory" : "bg-secondary/40 hover:bg-secondary"}`}>
              {s === "round" ? "Ronde" : s === "rect" ? "Rect." : "Carrée"}
            </button>
          ))}
        </div>
      </div>

      {table.shape === "round" ? (
        <NumberInput label="Rayon (m)" value={table.radius || 0.8} step={0.1} min={0.4} max={3}
          onChange={v => onUpdate({ radius: v })} />
      ) : (
        <>
          <NumberInput label="Largeur (m)" value={table.width || 1.6} step={0.1} min={0.5} max={6}
            onChange={v => onUpdate({ width: v })} />
          <NumberInput label="Longueur (m)" value={table.length || 1.6} step={0.1} min={0.5} max={10}
            onChange={v => onUpdate({ length: v })} />
        </>
      )}

      <NumberInput label="Nombre de chaises" value={table.capacity || 8} step={1} min={1} max={30}
        onChange={v => onUpdate({ capacity: v, chair_count: v })} />

      <div>
        <label className="text-[10px] uppercase tracking-widest text-foreground/60">Sièges ({guests.length}/{table.capacity})</label>
        <div className="grid grid-cols-4 gap-1 mt-1">
          {Array.from({ length: table.capacity || 8 }, (_, i) => {
            const num = i + 1;
            const occ = guests.find((g: any) => g.seat_number_3d === num);
            return (
              <button
                key={num}
                onClick={() => occ ? onSeatClear(num) : onSeatClick(num)}
                title={occ ? `${occ.first_name} ${occ.last_name || ""} (cliquer pour libérer)` : "Cliquer pour assigner"}
                className={`py-1.5 text-[10px] truncate ${occ ? "bg-green-700 text-white" : "bg-secondary/40 hover:bg-secondary border border-dashed border-border"}`}
              >
                {num}{occ && `·${occ.first_name[0]}`}
              </button>
            );
          })}
        </div>
      </div>

      <button onClick={onDelete}
        className="w-full py-2 border border-destructive/40 text-destructive text-xs hover:bg-destructive/5 flex items-center justify-center gap-2">
        <Trash2 className="w-3 h-3" /> Supprimer la table
      </button>
    </div>
  );
}

/* ============================================================
   Panneau latéral : édition salle (par défaut)
   ============================================================ */
function RoomPanel({ room, onUpdate, onRegenerate, analyzing, stats }: any) {
  const [editPhotos, setEditPhotos] = useState(false);
  return (
    <div className="p-4 space-y-4">
      <h3 className="display text-lg">Salle de réception</h3>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-secondary/40 p-2"><div className="text-foreground/60">Tables</div><div className="display text-xl">{stats.tables}</div></div>
        <div className="bg-secondary/40 p-2"><div className="text-foreground/60">Sièges occupés</div><div className="display text-xl">{stats.assigned}</div></div>
      </div>

      <NumberInput label="Largeur (m)" value={room.width_m} step={0.5} min={3} max={50} onChange={v => onUpdate({ width_m: v })} />
      <NumberInput label="Longueur (m)" value={room.length_m} step={0.5} min={3} max={50} onChange={v => onUpdate({ length_m: v })} />
      <NumberInput label="Hauteur (m)" value={room.height_m} step={0.5} min={2} max={10} onChange={v => onUpdate({ height_m: v })} />

      <div>
        <label className="text-[10px] uppercase tracking-widest text-foreground/60">Couleur murs</label>
        <input type="color" value={room.wall_color} onChange={e => onUpdate({ wall_color: e.target.value })}
          className="w-full h-9 mt-1 cursor-pointer" />
      </div>
      <div>
        <label className="text-[10px] uppercase tracking-widest text-foreground/60">Couleur sol</label>
        <input type="color" value={room.floor_color} onChange={e => onUpdate({ floor_color: e.target.value })}
          className="w-full h-9 mt-1 cursor-pointer" />
      </div>

      {room.photos?.length > 0 && (
        <div>
          <label className="text-[10px] uppercase tracking-widest text-foreground/60">Photos sur les murs ({room.photos.length})</label>
          <div className="grid grid-cols-2 gap-2 mt-1">
            {room.photos.map((p: any, i: number) => (
              <div key={i} className="aspect-square bg-secondary/40 overflow-hidden relative">
                <img src={p.url} alt="" className="w-full h-full object-cover" />
                <select
                  value={p.wall}
                  onChange={(e) => {
                    const next = [...room.photos];
                    next[i] = { ...p, wall: e.target.value };
                    onUpdate({ photos: next });
                  }}
                  className="absolute bottom-0 left-0 right-0 bg-soft-black/80 text-ivory text-[10px] px-1 py-0.5 border-0 outline-none"
                >
                  <option value="front">Avant</option>
                  <option value="back">Arrière</option>
                  <option value="left">Gauche</option>
                  <option value="right">Droite</option>
                </select>
                <button
                  onClick={() => onUpdate({ photos: room.photos.filter((_: any, x: number) => x !== i) })}
                  className="absolute top-1 right-1 bg-destructive text-white p-0.5 hover:bg-destructive/80"
                  title="Retirer">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <button onClick={() => setEditPhotos(true)}
        className={`w-full py-2 border border-dashed border-gold-dark text-gold-dark text-xs hover:bg-gold-dark/5 flex items-center justify-center gap-1 ${analyzing ? "opacity-50 pointer-events-none" : ""}`}>
        {analyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
        {analyzing ? "Génération…" : "Re-configurer dimensions & photos"}
      </button>

      {editPhotos && (
        <div className="fixed inset-0 z-50 bg-soft-black/70 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setEditPhotos(false)}>
          <div className="bg-background max-w-3xl w-full max-h-[95vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <SetupForm
              initial={room}
              analyzing={analyzing}
              onGenerate={async (dims, photos) => { await onRegenerate(dims, photos); setEditPhotos(false); }}
              onSkip={() => setEditPhotos(false)}
              isModal
            />
          </div>
        </div>
      )}

      <p className="text-[10px] text-foreground/50 leading-relaxed">
        Sélectionne une table dans la 3D pour l'éditer. Outils <Move className="w-3 h-3 inline" /> / <RotateCw className="w-3 h-3 inline" /> en haut du canvas pour déplacer/pivoter.
      </p>
    </div>
  );
}

/* ============================================================
   Formulaire de configuration : dimensions + photos par mur
   ============================================================ */
function SetupForm({ onGenerate, analyzing, onSkip, initial, isModal }: any) {
  const [width, setWidth] = useState(initial?.width_m || 12);
  const [length, setLength] = useState(initial?.length_m || 16);
  const [height, setHeight] = useState(initial?.height_m || 4);
  const [photos, setPhotos] = useState<{ file?: File; url?: string; preview?: string }[]>(
    () => (initial?.photos || []).map((p: any) => ({ url: p.url, preview: p.url }))
  );

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    const next = [...photos];
    Array.from(files).forEach(f => next.push({ file: f, preview: URL.createObjectURL(f) }));
    setPhotos(next);
  };
  const removePhoto = (i: number) => setPhotos(photos.filter((_, x) => x !== i));

  const submit = () => {
    // Réparti auto sur les 4 murs (front, back, left, right en boucle)
    const walls: ("front"|"back"|"left"|"right")[] = ["front", "back", "left", "right"];
    const used = photos
      .filter(p => p.file || p.url)
      .map((p, i) => ({ ...p, wall: walls[i % 4] }));
    onGenerate({ width_m: width, length_m: length, height_m: height }, used);
  };

  return (
    <div className={`${isModal ? "" : "max-w-3xl mx-auto"} bg-card border border-border p-6 md:p-8 space-y-6`}>
      <div className="text-center">
        <Camera className="w-10 h-10 mx-auto text-gold-dark mb-3" />
        <h3 className="display text-2xl mb-1">Configure ta salle de réception</h3>
        <p className="text-xs text-foreground/60 max-w-lg mx-auto">
          Renseigne les <strong>dimensions</strong> de ta salle puis ajoute autant de <strong>photos</strong> que tu veux. Le système les utilise comme texture des murs pour donner l'ambiance — tu obtiens un espace 3D fidèle aux proportions et à l'atmosphère de ta vraie salle.
        </p>
      </div>

      <div className="bg-gold-soft/20 border border-gold-dark/30 p-3 text-[11px] text-foreground/70 leading-relaxed">
        <strong>À savoir :</strong> la 3D ne reproduit pas trait-pour-trait ta salle (ça demanderait un scan 3D pro type Matterport). Mais avec les bonnes <strong>dimensions</strong> + tes <strong>photos d'ambiance</strong>, tu obtiens un espace fidèle pour placer tes tables et visualiser le rendu.
      </div>

      <div>
        <h4 className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Dimensions de la salle</h4>
        <div className="grid grid-cols-3 gap-3">
          <NumberInput label="Largeur (m)" value={width} step={0.5} min={3} max={50} onChange={setWidth} />
          <NumberInput label="Longueur (m)" value={length} step={0.5} min={3} max={50} onChange={setLength} />
          <NumberInput label="Hauteur (m)" value={height} step={0.5} min={2} max={10} onChange={setHeight} />
        </div>
      </div>

      <div>
        <h4 className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Photos de la salle (facultatif)</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <div key={i} className="relative aspect-video bg-secondary/40 overflow-hidden border border-border">
              <img src={p.preview} alt="" className="w-full h-full object-cover" />
              <button onClick={() => removePhoto(i)}
                className="absolute top-1 right-1 bg-destructive text-white p-1 hover:bg-destructive/80">
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          <label className="aspect-video border border-dashed border-gold-dark bg-secondary/20 hover:bg-gold-dark/5 cursor-pointer flex flex-col items-center justify-center text-[10px] text-gold-dark">
            <Upload className="w-4 h-4 mb-1" /> Ajouter des photos
            <input type="file" accept="image/*" multiple className="hidden"
              onChange={(e) => addPhotos(e.target.files)} />
          </label>
        </div>
        <p className="text-[10px] text-foreground/50 mt-2">
          Astuce : ajoute 1 à 4 photos prises depuis différents coins de la salle pour un rendu immersif. Les photos sont automatiquement appliquées sur les murs.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 pt-2">
        <button
          onClick={submit}
          disabled={analyzing}
          className="flex-1 py-3 bg-soft-black text-ivory text-sm flex items-center justify-center gap-2 disabled:opacity-50">
          {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
          {analyzing ? "Génération…" : "Générer ma salle 3D"}
        </button>
        <button onClick={onSkip} className="px-4 py-3 border border-border text-sm hover:bg-secondary">
          {isModal ? "Annuler" : "Salle vide"}
        </button>
      </div>
    </div>
  );
}


/* ============================================================
   Modal d'affectation d'invité à un siège
   ============================================================ */
function SeatAssignModal({ guests, seatModal, tables, onAssign, onClose }: any) {
  const [search, setSearch] = useState("");
  const table = tables.find((t: any) => t.id === seatModal.tableId);
  const available = guests
    .filter((g: any) => !g.seat_number_3d || g.table_id !== seatModal.tableId)
    .filter((g: any) => `${g.first_name} ${g.last_name || ""}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a: any, b: any) => (b.rsvp_status === "yes" ? 1 : 0) - (a.rsvp_status === "yes" ? 1 : 0));

  return (
    <div className="fixed inset-0 bg-soft-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-card border border-border max-w-md w-full max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="display text-lg">Assigner siège #{seatModal.seat}</h3>
            <p className="text-xs text-foreground/60">{table?.name}</p>
          </div>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" />
            <input value={search} onChange={e => setSearch(e.target.value)} autoFocus
              placeholder="Rechercher un invité…"
              className="w-full pl-10 pr-3 py-2 bg-secondary/40 border border-border text-sm focus:border-gold-dark focus:outline-none" />
          </div>
        </div>
        <div className="overflow-y-auto flex-1">
          {available.map((g: any) => (
            <button key={g.id} onClick={() => onAssign(g.id)}
              className="w-full text-left px-4 py-3 hover:bg-secondary/40 border-b border-border flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">{g.first_name} {g.last_name || ""}</div>
                <div className="text-[10px] text-foreground/60">
                  {g.rsvp_status === "yes" ? "✓ Confirmé" : g.rsvp_status === "no" ? "✗ Refusé" : "Sans réponse"}
                  {g.table_id && g.seat_number_3d && ` · déjà assigné siège ${g.seat_number_3d}`}
                </div>
              </div>
              <Plus className="w-4 h-4 text-gold-dark" />
            </button>
          ))}
          {available.length === 0 && (
            <div className="p-8 text-center text-xs text-foreground/50">Aucun invité disponible.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Helper UI
   ============================================================ */
function NumberInput({ label, value, onChange, step = 1, min = 0, max = 100 }: any) {
  return (
    <div>
      <label className="text-[10px] uppercase tracking-widest text-foreground/60">{label}</label>
      <input type="number" value={value} step={step} min={min} max={max}
        onChange={e => onChange(parseFloat(e.target.value) || min)}
        className="w-full mt-1 px-3 py-2 bg-secondary/40 border border-border text-sm" />
    </div>
  );
}
