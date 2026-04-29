import { Link } from "react-router-dom";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const AuthShell = ({ title, subtitle, children, footer }: AuthShellProps) => (
  <div className="min-h-screen bg-gradient-ivory flex flex-col">
    <header className="container-editorial py-8">
      <Link to="/" className="italiana text-2xl tracking-wider text-soft-black">Noces de Cana</Link>
    </header>
    <main className="flex-1 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="eyebrow mb-3">✦</div>
          <h1 className="display text-4xl md:text-5xl text-soft-black mb-3">{title}</h1>
          {subtitle && <p className="text-foreground/60">{subtitle}</p>}
        </div>
        <div className="bg-background p-8 md:p-10 shadow-soft">
          {children}
        </div>
        {footer && <div className="text-center mt-6 text-sm text-foreground/60">{footer}</div>}
      </div>
    </main>
  </div>
);
