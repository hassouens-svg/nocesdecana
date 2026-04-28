import { Link, useParams, useSearchParams } from "react-router-dom";
import { Sparkles } from "lucide-react";

const RsvpConfirmation = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const name = params.get("name") || "";

  return (
    <div className="min-h-screen bg-gradient-ivory flex items-center justify-center px-6">
      <div className="max-w-xl text-center animate-fade-up">
        <Sparkles className="w-12 h-12 text-gold-dark mx-auto mb-8" strokeWidth={1.2} />
        <div className="eyebrow mb-4">Réponse enregistrée</div>
        <h1 className="display text-4xl md:text-6xl text-soft-black mb-6 text-balance">
          Merci{name ? `, ${name}` : ""} !
        </h1>
        <div className="gold-divider" />
        <p className="text-lg text-foreground/70 leading-relaxed mb-10">
          Nous avons bien reçu votre réponse. Un email de confirmation va arriver dans quelques instants dans votre boîte mail.
        </p>
        <Link to={`/${slug}`} className="inline-block px-10 py-4 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all">
          Retour à la page
        </Link>
      </div>
    </div>
  );
};

export default RsvpConfirmation;
