import { Sparkles, Users, Shirt, ListChecks } from "lucide-react";

/**
 * Sections spécifiques au mariage traditionnel africain.
 * Toutes conditionnées par la présence de contenu — un champ vide = section masquée.
 */
export function AfricanSections({
  wedding,
  accent,
  primary,
  headingFont,
  dark,
}: {
  wedding: any;
  accent: string;
  primary: string;
  headingFont: string;
  dark: boolean;
}) {
  const bgSoft = dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)";
  const ambiance: string[] = Array.isArray(wedding.african_ambiance_images)
    ? wedding.african_ambiance_images.filter(Boolean)
    : [];

  return (
    <>
      {wedding.african_dot_text && (
        <section className="py-20 md:py-28 px-6" style={{ backgroundColor: bgSoft }}>
          <div className="max-w-4xl mx-auto text-center">
            <Sparkles className="w-8 h-8 mx-auto mb-4" style={{ color: accent }} strokeWidth={1.2} />
            <h2 style={{ fontFamily: headingFont, fontSize: 40, color: accent }} className="mb-2">La Dot</h2>
            <div className="w-16 h-px mx-auto mb-6" style={{ backgroundColor: accent }} />
            <p className="text-lg md:text-xl leading-relaxed opacity-90 whitespace-pre-line" style={{ fontFamily: headingFont }}>
              {wedding.african_dot_text}
            </p>
          </div>
        </section>
      )}

      {wedding.african_families_text && (
        <section className="py-20 md:py-28 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <Users className="w-8 h-8 mx-auto mb-4" style={{ color: accent }} strokeWidth={1.2} />
            <h2 style={{ fontFamily: headingFont, fontSize: 40, color: accent }} className="mb-2">Nos deux familles</h2>
            <div className="w-16 h-px mx-auto mb-6" style={{ backgroundColor: accent }} />
            <p className="text-lg leading-relaxed opacity-90 whitespace-pre-line" style={{ fontFamily: headingFont }}>
              {wedding.african_families_text}
            </p>
          </div>
        </section>
      )}

      {(wedding.african_dresscode_text || wedding.african_pagne_image_url) && (
        <section className="py-20 md:py-28 px-6" style={{ backgroundColor: bgSoft }}>
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-10 items-center">
            {wedding.african_pagne_image_url && (
              <div className="flex justify-center">
                <img
                  src={wedding.african_pagne_image_url}
                  alt="Pagne officiel"
                  className="max-h-80 object-cover shadow-elegant"
                  style={{ border: `4px solid ${accent}` }}
                />
              </div>
            )}
            <div className={wedding.african_pagne_image_url ? "" : "md:col-span-2 text-center"}>
              <Shirt className="w-8 h-8 mb-3" style={{ color: accent }} strokeWidth={1.2} />
              <h2 style={{ fontFamily: headingFont, fontSize: 36, color: accent }} className="mb-2">Le pagne</h2>
              <div className="w-12 h-px mb-5" style={{ backgroundColor: accent }} />
              {wedding.african_dresscode_text && (
                <p className="text-base md:text-lg leading-relaxed opacity-90 whitespace-pre-line" style={{ fontFamily: headingFont }}>
                  {wedding.african_dresscode_text}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {wedding.african_program_text && (
        <section className="py-20 md:py-28 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <ListChecks className="w-8 h-8 mx-auto mb-4" style={{ color: accent }} strokeWidth={1.2} />
              <h2 style={{ fontFamily: headingFont, fontSize: 40, color: accent }} className="mb-2">Programme cérémoniel</h2>
              <div className="w-16 h-px mx-auto" style={{ backgroundColor: accent }} />
            </div>
            <div
              className="p-8 md:p-10 rounded whitespace-pre-line text-base md:text-lg leading-loose"
              style={{ backgroundColor: bgSoft, borderLeft: `4px solid ${primary}`, fontFamily: headingFont }}
            >
              {wedding.african_program_text}
            </div>
          </div>
        </section>
      )}

      {ambiance.length > 0 && (
        <section className="py-20 md:py-28 px-6" style={{ backgroundColor: bgSoft }}>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <h2 style={{ fontFamily: headingFont, fontSize: 40, color: accent }} className="mb-2">Ambiance</h2>
              <div className="w-16 h-px mx-auto" style={{ backgroundColor: accent }} />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {ambiance.map((src, i) => (
                <img key={i} src={src} alt="" loading="lazy" className="w-full aspect-square object-cover shadow-soft" />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
