import Logo from "./Logo";

export default function Footer() {
  return (
    <footer style={{ borderTop: "1px solid var(--border)", background: "var(--paper)" }}>
      <style>{`
        .footer-inner { max-width: 1320px; margin: 0 auto; padding: 36px 64px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
        .footer-link { font-size: 12px; color: var(--muted); text-decoration: none; transition: color .15s; }
        .footer-link:hover { color: var(--ink); }
        @media (max-width: 640px) {
          .footer-inner { padding: 28px 20px; flex-direction: column; align-items: center; text-align: center; gap: 16px; }
        }
      `}</style>
      <div className="footer-inner">
        <a href="/" style={{ color: "var(--ink)", textDecoration: "none", display: "flex", alignItems: "center" }}>
          <Logo height={20} />
        </a>
        <div style={{ display: "flex", gap: 28, flexWrap: "wrap", justifyContent: "center" }}>
          <a href="/nosotros"    className="footer-link">Nosotros</a>
          <a href="/guias"       className="footer-link">Guías</a>
          <a href="/precios"     className="footer-link">Precios</a>
          <a href="/carta"       className="footer-link">Carta de presentación</a>
          <a href="/comparacion" className="footer-link">Comparación</a>
          <a href="/#faq"        className="footer-link">Preguntas frecuentes</a>
          <a href="/terminos"   className="footer-link">Términos</a>
          <a href="/privacidad" className="footer-link">Privacidad</a>
          <a href="mailto:info@resumika.com" className="footer-link">Contacto</a>
        </div>
        <span style={{ fontSize: 11, color: "var(--hint)" }}>© 2026 resumika · México</span>
      </div>
    </footer>
  );
}
