import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./vendor-map.css";

export interface MapVendor {
  id: string;
  name: string;
  company_name?: string | null;
  category?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  satisfaction?: number | null;
  photos?: string[] | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  website?: string | null;
}

interface VendorMapProps {
  vendors: MapVendor[];
  userPos?: { lat: number; lng: number } | null;
  onSelect: (vendor: MapVendor) => void;
  className?: string;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const VendorMap = ({ vendors, userPos, onSelect, className }: VendorMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const vendorsRef = useRef<MapVendor[]>(vendors);
  vendorsRef.current = vendors;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // Initialisation de la carte (une seule fois)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [46.98, 4.95],
      zoom: 8,
      scrollWheelZoom: true,
    });
    // Fonds de carte libres, sans clé (CARTO exige désormais une clé payante et affiche « API key required »).
    // Si le premier serveur refuse plusieurs tuiles, on bascule automatiquement sur le second.
    const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
    const primary = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution, maxZoom: 19, className: "vm-tiles",
    }).addTo(map);
    let failures = 0;
    primary.on("tileerror", () => {
      failures += 1;
      if (failures !== 4) return;
      map.removeLayer(primary);
      L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", {
        attribution: `${attribution} &copy; OSM France`, subdomains: "abc", maxZoom: 19, className: "vm-tiles",
      }).addTo(map);
    });
    markersRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Densité d'affichage selon le zoom : point → miniature → pastille complète
    const applyZoomClass = () => {
      const z = map.getZoom();
      const el = map.getContainer();
      el.classList.toggle("vm-z-dot", z < 8);
      el.classList.toggle("vm-z-mini", z >= 8 && z < 11);
    };
    applyZoomClass();
    map.on("zoomend", applyZoomClass);


    // Délégation de clic : bouton "Voir la fiche" dans les popups
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest?.("[data-open-vendor]");
      if (!el) return;
      const id = el.getAttribute("data-open-vendor");
      const v = vendorsRef.current.find((x) => x.id === id);
      if (v) {
        map.closePopup();
        onSelectRef.current(v);
      }
    };
    map.getContainer().addEventListener("click", onClick);

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Reconstruction des marqueurs quand les prestataires ou la position changent
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    userLayerRef.current?.clearLayers();

    const pts: L.LatLngExpression[] = [];

    vendors.forEach((v) => {
      if (v.latitude == null || v.longitude == null) return;
      const starred = (v.satisfaction ?? 0) > 0;
      const photo = v.photos?.[0];
      const label = escapeHtml(v.company_name || v.name);
      const initial = escapeHtml((v.company_name || v.name).trim().slice(0, 1).toUpperCase());

      const sub = escapeHtml([v.city, v.category].filter(Boolean).join(" · "));

      const html =
        `<div class="vm-pill${starred ? " vm-starred" : ""}">` +
        `<span class="vm-thumb">` +
        `<b>${initial}</b>` +
        (photo ? `<img src="${escapeHtml(photo)}" alt="" loading="lazy" onerror="this.remove()"/>` : "") +
        (starred ? `<i>★</i>` : "") +
        `</span>` +
        `<span class="vm-txt">` +
        `<span class="vm-name">${label}</span>` +
        (sub ? `<span class="vm-sub">${sub}</span>` : "") +
        `</span>` +
        `</div><span class="vm-tip"></span>`;

      const icon = L.divIcon({
        className: "vm-divicon",
        html,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -46],
      });

      const stars =
        starred && v.satisfaction
          ? `<div class="vm-pop-stars">${"★".repeat(Math.min(5, v.satisfaction))}${"☆".repeat(Math.max(0, 5 - v.satisfaction))}</div>`
          : "";

      const marker = L.marker([v.latitude, v.longitude], {
        icon,
        riseOnHover: true,
        zIndexOffset: Math.round((90 - v.latitude) * 20) + (starred ? 500 : 0),
      });
      const contacts =
        `<div class="vm-pop-contacts">` +
        (v.contact_phone
          ? `<a href="tel:${escapeHtml(v.contact_phone)}">☎ ${escapeHtml(v.contact_phone)}</a>`
          : "") +
        (v.contact_email
          ? `<a href="mailto:${escapeHtml(v.contact_email)}">✉ ${escapeHtml(v.contact_email)}</a>`
          : "") +
        (v.website
          ? `<a href="${escapeHtml(v.website)}" target="_blank" rel="noreferrer">↗ Site web</a>`
          : "") +
        `</div>`;

      marker.bindPopup(
        `<div class="vm-pop">` +
          (photo ? `<img src="${escapeHtml(photo)}" alt="" class="vm-pop-img" onerror="this.remove()"/>` : "") +
          `<div class="vm-pop-body"><div class="vm-pop-name">${label}</div>` +
          `<div class="vm-pop-meta">${escapeHtml([v.category, v.city].filter(Boolean).join(" · "))}</div>` +
          stars +
          contacts +
          `<button class="vm-pop-btn" data-open-vendor="${v.id}">Voir la fiche</button></div></div>`,
        { className: "vm-popup", closeButton: true }
      );
      marker.addTo(layer!);
      pts.push([v.latitude, v.longitude]);
    });

    if (userPos) {
      const userIcon = L.divIcon({
        className: "vm-user-wrap",
        html: '<div class="vm-user"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userPos.lat, userPos.lng], { icon: userIcon, interactive: false, zIndexOffset: 1000 }).addTo(
        userLayerRef.current!
      );
    }

    const all: L.LatLngExpression[] = userPos ? [...pts, [userPos.lat, userPos.lng]] : pts;
    if (all.length > 0) {
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(all), { padding: [55, 55], maxZoom: 12 });
    }
  }, [vendors, userPos]);

  return <div ref={containerRef} className={`vendor-map-root ${className || ""}`} />;
};
