import { useEffect } from "react";

type Meta = {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
};

const setTag = (selector: string, attr: string, value: string, create: () => HTMLElement) => {
  let el = document.head.querySelector(selector) as HTMLElement | null;
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
};

const ensureMeta = (key: "name" | "property", name: string, content: string) => {
  setTag(`meta[${key}="${name}"]`, "content", content, () => {
    const m = document.createElement("meta");
    m.setAttribute(key, name);
    return m;
  });
};

const ensureLink = (rel: string, href: string) => {
  setTag(`link[rel="${rel}"]`, "href", href, () => {
    const l = document.createElement("link");
    l.setAttribute("rel", rel);
    return l;
  });
};

/**
 * Met à jour <title>, meta description et balises OG / Twitter.
 * Le tag og:image utilise `image` si fourni (ex: 1ère photo de la galerie),
 * sinon retombe sur l'image par défaut du site.
 */
export function useDocumentMeta({ title, description, image, url }: Meta) {
  useEffect(() => {
    if (title) document.title = title;
    if (description) ensureMeta("name", "description", description);

    if (title) {
      ensureMeta("property", "og:title", title);
      ensureMeta("name", "twitter:title", title);
    }
    if (description) {
      ensureMeta("property", "og:description", description);
      ensureMeta("name", "twitter:description", description);
    }
    if (image) {
      ensureMeta("property", "og:image", image);
      ensureMeta("name", "twitter:image", image);
      ensureMeta("name", "twitter:card", "summary_large_image");
    }
    const finalUrl = url || (typeof window !== "undefined" ? window.location.href : "");
    if (finalUrl) {
      ensureMeta("property", "og:url", finalUrl);
      ensureLink("canonical", finalUrl);
    }
    ensureMeta("property", "og:type", "website");
    ensureMeta("property", "og:site_name", "Noces de Cana");
  }, [title, description, image, url]);
}
