import { useState } from "react";
import { Eye, MessageCircle, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import photo1 from "@/assets/souvenir-examples/1.asset.json";
import photo2 from "@/assets/souvenir-examples/2.asset.json";
import photo3 from "@/assets/souvenir-examples/3.asset.json";
import photo4 from "@/assets/souvenir-examples/4.asset.json";
import photo5 from "@/assets/souvenir-examples/5.asset.json";
import photo6 from "@/assets/souvenir-examples/6.asset.json";
import photo7 from "@/assets/souvenir-examples/7.asset.json";
import photo8 from "@/assets/souvenir-examples/8.asset.json";

const examples = [
  { image: photo1.url, source: 32403015, photographer: "Daniel & Hannah Snipes", title: "Le début d'une belle histoire", views: 508, author: "Marie", comment: "Cette lumière… quelle belle photo !" },
  { image: photo2.url, source: 35688711, photographer: "Filip Rankovic Grobgaard", title: "Juste vous deux", views: 492, author: "Paul", comment: "Vous avez l'air tellement heureux 😊" },
  { image: photo3.url, source: 37008311, photographer: "Alfredo Dacosta", title: "Le bonheur en un sourire", views: 521, author: "Sarah", comment: "Le sourire de la mariée dit tout ❤️" },
  { image: photo4.url, source: 16040256, photographer: "David Disponett", title: "Une parenthèse à deux", views: 503, author: "Julie", comment: "Beaucoup de bonheur à vous deux !" },
  { image: photo5.url, source: 6144678, photographer: "Jonathan Borba", title: "Un instant suspendu", views: 487, author: "Alex", comment: "Les fleurs, les regards… magnifique." },
  { image: photo6.url, source: 15522667, photographer: "Gideon Majambe", title: "Ensemble, tout simplement", views: 516, author: "Aminata", comment: "J'adore le bouquet et cette robe !" },
  { image: photo7.url, source: 32403031, photographer: "Daniel & Hannah Snipes", title: "Main dans la main", views: 498, author: "Thomas", comment: "Le noir et blanc rend ce moment intemporel." },
  { image: photo8.url, source: 16040254, photographer: "David Disponett", title: "Le premier pas de la suite", views: 509, author: "Léa", comment: "Trop belle cette complicité 🥰" },
];

function ExampleCard({ item }: { item: typeof examples[number] }) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [comments, setComments] = useState([{ author: item.author, comment: item.comment }]);

  function addComment() {
    if (!name.trim() || !message.trim()) return;
    setComments(previous => [...previous, { author: name.trim(), comment: message.trim() }]);
    setMessage("");
  }

  return (
    <article className="bg-card border border-border rounded-md overflow-hidden">
      <div className="relative">
        <Button variant="ghost" className="p-0 h-auto w-full rounded-none overflow-hidden" onClick={() => setZoom(true)} aria-label={`Agrandir : ${item.title}`}>
          <img src={item.image} alt={item.title} loading="lazy" className="w-full aspect-[4/5] object-cover" />
        </Button>
        <span className="absolute top-3 left-3 bg-background/95 text-foreground px-2 py-1 rounded-sm text-xs">Exemple</span>
      </div>
      <div className="p-4">
        <h3 className="display text-xl mb-2">{item.title}</h3>
        <a href={`https://www.pexels.com/photo/${item.source}/`} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline underline-offset-2">Photo : {item.photographer} · Pexels</a>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
          <span className="flex gap-1 items-center"><Eye className="w-3.5 h-3.5" />{item.views} vues · exemple</span>
          <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} className="text-xs h-8 px-1" aria-expanded={open}><MessageCircle />{comments.length} commentaire{comments.length > 1 ? "s" : ""}</Button>
        </div>
        {open && <div className="pt-3 space-y-3">
          <p className="text-xs text-muted-foreground">Commentaires fictifs de démonstration. Vos essais restent sur cette page.</p>
          {comments.map((comment, i) => <div key={i} className="bg-muted rounded-md p-3 text-sm"><p className="font-medium text-xs mb-1">{comment.author}</p><p className="break-words">{comment.comment}</p></div>)}
          <form onSubmit={e => { e.preventDefault(); addComment(); }} className="space-y-2">
            <input aria-label="Votre prénom pour l'exemple" placeholder="Votre prénom" value={name} onChange={e => setName(e.target.value)} maxLength={60} className="w-full min-w-0 rounded-md border border-input bg-background p-2 text-sm" />
            <div className="flex gap-2"><input aria-label="Commentaire d'essai" placeholder="Écrire un commentaire…" value={message} onChange={e => setMessage(e.target.value)} maxLength={500} className="w-full min-w-0 rounded-md border border-input bg-background p-2 text-sm" /><Button size="icon" type="submit" disabled={!name.trim() || !message.trim()} aria-label="Ajouter le commentaire d'essai"><Send /></Button></div>
          </form>
        </div>}
      </div>
      {zoom && <div role="dialog" aria-modal="true" aria-label={item.title} onClick={() => setZoom(false)} onKeyDown={e => { if (e.key === "Escape") setZoom(false); }} tabIndex={-1} className="fixed inset-0 z-50 bg-background/95 flex items-center justify-center p-5">
        <Button autoFocus size="icon" variant="outline" aria-label="Fermer la photo" onClick={() => setZoom(false)} className="absolute top-4 right-4"><X /></Button>
        <img src={item.image} alt={item.title} className="max-w-full max-h-[85vh] object-contain" />
      </div>}
    </article>
  );
}

export function SouvenirExamples() {
  return (
    <section className="mt-12 pt-8 border-t border-border" aria-label="Exemples de souvenirs">
      <h2 className="display text-3xl mb-3">Des instants à garder</h2>
      <p className="text-sm text-muted-foreground mb-6">8 vraies photos de mariage sous licence Pexels, proposées comme exemples — pas des mariages clients de Noces de Cana. Vues et commentaires illustratifs.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">{examples.map(item => <ExampleCard key={item.source} item={item} />)}</div>
      <a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer" className="inline-block mt-5 text-xs text-muted-foreground underline">Licence des photographies</a>
    </section>
  );
}