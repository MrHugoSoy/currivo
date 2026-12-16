"use client";
import { useState, useRef, useEffect } from "react";
import CVPreview from "./CVPreview";
import { AuthModal } from "./AuthModal";
import ReviewModal from "./ReviewModal";
import type { TemplateId, CVData } from "@/lib/templates/types";
import { PREVIEW_TEMPLATES } from "@/lib/templates/previews";
import { supabase } from "@/lib/supabase";
import { authFetch, getAccessToken } from "@/lib/authFetch";
import { saveCVText } from "@/app/editar/actions";
import { isEffectivelyPro } from "@/lib/pro";
import { track, getUtmSource } from "@/lib/track";

const ADMIN_EMAILS = ["hugoivanrf@gmail.com"];

// Name + puesto travel together so the sample never mismatches (e.g. a
// masculine name paired with a feminine-coded Spanish job title).
interface SampleProfile { name: string; puesto: string; }

const SAMPLES_MX: SampleProfile[] = [
  { name: "María García López",      puesto: "Diseñadora Gráfica" },
  { name: "Carlos Hernández Ruiz",   puesto: "Contador Público" },
  { name: "Ana Martínez Soto",       puesto: "Enfermera Especialista" },
  { name: "Jorge Ramírez Torres",    puesto: "Ingeniero de Software" },
  { name: "Sofía López Mendoza",     puesto: "Arquitecta" },
  { name: "Diego Flores Castillo",   puesto: "Desarrollador Web" },
  { name: "Valentina Cruz Jiménez",  puesto: "Psicóloga Clínica" },
  { name: "Luis Morales Vega",       puesto: "Chef Ejecutivo" },
  { name: "Fernanda Reyes Guzmán",   puesto: "Abogada Corporativa" },
  { name: "Alejandro Vargas Núñez",  puesto: "Gerente de Marketing" },
  { name: "Daniela Romero Peña",     puesto: "Médica General" },
  { name: "Iván Sánchez Ríos",       puesto: "Analista Financiero" },
  { name: "Paola Ortiz Delgado",     puesto: "Coordinadora de RRHH" },
  { name: "Roberto Navarro Luna",    puesto: "Ingeniero Civil" },
  { name: "Camila Aguilar Ramos",    puesto: "Administradora de Empresas" },
];

const SAMPLES_US: SampleProfile[] = [
  { name: "James Wilson",        puesto: "Graphic Designer" },
  { name: "Emily Johnson",       puesto: "Software Engineer" },
  { name: "Michael Brown",       puesto: "Marketing Manager" },
  { name: "Sarah Davis",         puesto: "Data Analyst" },
  { name: "David Martinez",      puesto: "Project Manager" },
  { name: "Jessica Taylor",      puesto: "UX Designer" },
  { name: "Christopher Anderson",puesto: "Financial Analyst" },
  { name: "Amanda Thomas",       puesto: "Sales Representative" },
  { name: "Daniel Jackson",      puesto: "HR Specialist" },
  { name: "Ashley White",        puesto: "Operations Manager" },
  { name: "Joshua Harris",       puesto: "Full Stack Developer" },
  { name: "Megan Clark",         puesto: "Product Manager" },
  { name: "Matthew Lewis",       puesto: "Business Analyst" },
  { name: "Brittany Robinson",   puesto: "Registered Nurse" },
  { name: "Ryan Walker",         puesto: "Civil Engineer" },
];

const SAMPLES_CA: SampleProfile[] = [
  { name: "Liam Chen",           puesto: "Software Developer" },
  { name: "Emma Tremblay",       puesto: "Project Manager" },
  { name: "Noah Patel",          puesto: "Registered Nurse" },
  { name: "Olivia Dubois",       puesto: "Financial Analyst" },
  { name: "Ethan Kim",           puesto: "Marketing Coordinator" },
  { name: "Sophia Nguyen",       puesto: "Civil Engineer" },
  { name: "Lucas Okafor",        puesto: "HR Manager" },
  { name: "Isabella Singh",      puesto: "UX Designer" },
  { name: "Mason Lavoie",        puesto: "Data Scientist" },
  { name: "Ava Kowalski",        puesto: "Accountant" },
  { name: "Aiden Fernandez",     puesto: "Bilingual Customer Service" },
  { name: "Mia Johansson",       puesto: "Supply Chain Analyst" },
  { name: "Carter Williams",     puesto: "Environmental Engineer" },
  { name: "Zoe Lefebvre",        puesto: "Digital Marketing Specialist" },
  { name: "Owen Sharma",         puesto: "Warehouse Supervisor" },
];
const TONES = ["Profesional", "Creativo", "Formal", "Moderno"];
const INDUSTRIES = ["Diseño", "Tecnología", "Marketing", "Educación", "Salud", "Finanzas", "Construcción", "Manufactura", "Logística", "Ventas", "Recursos Humanos", "Legal", "Gastronomía", "Turismo", "Medios"];
const DISPONIBILIDAD_OPTIONS = ["Inmediata", "15 días", "1 mes", "2 meses", "A convenir"];
const COMMON_LANGUAGES = ["Español","English","Français","Português","Deutsch","Italiano","中文 (Mandarín)","日本語","한국어","العربية","Русский","Nederlands","Polski","Türkçe","हिन्दी","Tagalog","Vietnamese"];
const LEVELS_ES = ["Nativo","Fluido","Avanzado (C1)","Intermedio Alto (B2)","Intermedio (B1)","Elemental (A2)"];
const LEVELS_EN = ["Native","Fluent","Advanced (C1)","Upper Intermediate (B2)","Intermediate (B1)","Elementary (A2)"];
const SOCIAL_TYPES = ["LinkedIn","GitHub","Portfolio","Behance","Twitter/X","Dribbble","Otro"];

// Template definitions inline (replaces TemplateSelector import)
const TEMPLATE_DEFS = [
  { id: "clasico" as TemplateId,     nombre: "Clásico",      libre: true },
  { id: "moderno" as TemplateId,     nombre: "Moderno",      libre: true },
  { id: "minimalista" as TemplateId, nombre: "Minimalista",  libre: false },
  { id: "oscuro" as TemplateId,      nombre: "Oscuro",       libre: false },
];

type Market = "mx" | "us" | "ca";
const MARKETS: { id: Market; flag: string; label: string; hint: string }[] = [
  { id: "mx", flag: "🇲🇽", label: "México",  hint: "Con foto, datos personales, objetivo" },
  { id: "us", flag: "🇺🇸", label: "USA",     hint: "Resume 1 pág, logros, ATS-friendly" },
  { id: "ca", flag: "🇨🇦", label: "Canadá",  hint: "2 págs, voluntariado, soft skills" },
];
const DIFF_NOTES: Record<Market, { bg: string; border: string; color: string; icon: string; text: string }> = {
  mx: { bg: "#edf4ef", border: "rgba(42,82,54,.15)", color: "#1a3a22", icon: "📋", text: "<strong>Formato México:</strong> Incluye foto, edad, estado civil y objetivo profesional. La foto es esperada y positiva para los reclutadores mexicanos." },
  us: { bg: "#e8f0fb", border: "rgba(26,74,138,.15)", color: "#0c2a5c", icon: "⚖️", text: "<strong>US Resume:</strong> Sin foto, edad ni estado civil — incluirlos puede ser motivo de rechazo. 1 página, logros con números, optimizado para ATS." },
  ca: { bg: "#fef8ec", border: "rgba(138,74,0,.15)", color: "#5a3000", icon: "🍁", text: "<strong>Canadian Resume:</strong> Sin foto ni datos personales. El voluntariado tiene mucho peso. Bilingüismo inglés/francés es una ventaja enorme." },
};

// Block icons & colors per section
const BLOCK_META: Record<string, { icon: string; color: string }> = {
  personal:        { icon: "👤", color: "rgba(74,144,96,.2)" },
  experiencia:     { icon: "💼", color: "rgba(74,120,200,.15)" },
  redes:           { icon: "🔗", color: "rgba(255,255,255,.06)" },
  idiomas:         { icon: "🌐", color: "rgba(200,150,50,.15)" },
  habilidades:     { icon: "⚡", color: "rgba(74,144,96,.18)" },
  certificaciones: { icon: "🏆", color: "rgba(200,150,50,.12)" },
  educacion:       { icon: "🎓", color: "rgba(74,120,200,.15)" },
  ia:              { icon: "✦",  color: "rgba(255,255,255,.06)" },
};

export interface ExperienciaEntry { puesto: string; empresa: string; periodo: string; descripcion: string; }
export interface RedSocial { tipo: string; url: string; }
export interface EducacionEntry { carrera: string; institucion: string; anio: string; }
export interface CertificacionEntry { nombre: string; institucion: string; anio: string; }
export interface CVFormData {
  nombre: string; puesto: string; ciudad: string; email: string; telefono?: string;
  tono: string; industria: string; mercado: Market;
  edad?: string; estadoCivil?: string; disponibilidad?: string;
  voluntariado?: string; photoUrl?: string;
  certificaciones?: CertificacionEntry[];
  languages?: Array<{ language: string; level: string }>;
  templateId: TemplateId; sinExperiencia?: boolean;
  experiencias: ExperienciaEntry[];
  redesSociales?: RedSocial[];
  habilidades?: string[];
  educacion?: EducacionEntry[];
  vacante?: string;
  idiomaCv?: "en" | "fr";
  // Quick mode: current CV pasted as text, or experience in the user's own words.
  textoLibre?: string;
}
const DEFAULT_FORM: CVFormData = {
  nombre: "", puesto: "", ciudad: "", email: "", telefono: "",
  tono: "Profesional", industria: "Diseño", mercado: "mx", templateId: "clasico",
  languages: [{ language: "Spanish", level: "Nativo" }],
  sinExperiencia: false,
  experiencias: [{ puesto: "", empresa: "", periodo: "", descripcion: "" }],
  redesSociales: [], habilidades: [],
  educacion: [{ carrera: "", institucion: "", anio: "" }],
  certificaciones: [], disponibilidad: "Inmediata", vacante: "",
  idiomaCv: "en", textoLibre: "",
};

interface GeneratorProps { initialData?: Record<string, unknown>; editSlug?: string; }

export default function Generator({ initialData, editSlug }: GeneratorProps = {}) {
  const [form, setForm] = useState<CVFormData>(() => {
    if (!initialData) return DEFAULT_FORM;
    const merged = { ...DEFAULT_FORM, ...initialData };
    if (typeof merged.languages === "string") {
      merged.languages = merged.languages
        ? (merged.languages as string).split(", ").map((e: string) => {
            const m = e.match(/^(.+?)\s*\((.+)\)$/);
            return m ? { language: m[1].trim(), level: m[2].trim() } : { language: e.trim(), level: "Nativo" };
          })
        : DEFAULT_FORM.languages;
    }
    if (!Array.isArray(merged.experiencias) || !merged.experiencias.length) merged.experiencias = DEFAULT_FORM.experiencias;
    if (!Array.isArray(merged.educacion) || !merged.educacion.length) merged.educacion = DEFAULT_FORM.educacion;
    if (!Array.isArray(merged.redesSociales)) merged.redesSociales = [];
    if (!Array.isArray(merged.habilidades)) merged.habilidades = [];
    if (!merged.idiomaCv) merged.idiomaCv = "en";
    return merged as CVFormData;
  });

  const [initialCvText, setInitialCvText] = useState<string | null>(
    (initialData?.cv_text as string) ?? null
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [userId, setUserId] = useState<string | undefined>(undefined);
  // True for a Supabase anonymous session: the free CV is made without sign-up,
  // and the user is asked for an email only to save it / download the PDF.
  const [isAnonymous, setIsAnonymous] = useState(false);
  // Quick mode (default for new CVs): 4 fields + one free-text box. The full
  // 8-section form stays one click away under "Agregar más detalles".
  const [quickMode, setQuickMode] = useState(!editSlug && !initialData);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [showAuth, setShowAuth] = useState<"register" | "login" | null>(null);
  const [showVacante, setShowVacante] = useState(false);
  const [pendingAutoSubmit, setPendingAutoSubmit] = useState(false);
  const [draftBanner, setDraftBanner] = useState(false);
  const [draftData, setDraftData] = useState<(CVFormData & { _savedAt?: string }) | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<Date | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const handleGenerateRef = useRef<() => void>(() => {});

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      setIsAdmin(ADMIN_EMAILS.includes(user?.email ?? ""));
      setUserId(user?.id);
      setIsAnonymous(user?.is_anonymous === true);
      setAuthLoaded(true);
      if (user?.id) {
        const { data: profile } = await supabase.from("profiles").select("is_pro, pro_plan, pro_expires_at").eq("user_id", user.id).single();
        setIsPro(isEffectivelyPro(profile));
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_e, session) => {
      setIsAdmin(ADMIN_EMAILS.includes(session?.user?.email ?? ""));
      setUserId(session?.user?.id);
      setIsAnonymous(session?.user?.is_anonymous === true);
      setAuthLoaded(true);
      if (session?.user?.id) {
        const { data: profile } = await supabase.from("profiles").select("is_pro, pro_plan, pro_expires_at").eq("user_id", session.user.id).single();
        setIsPro(isEffectivelyPro(profile));
      } else {
        setIsPro(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => { if (!editSlug) track("crear_view"); }, [editSlug]);

  // Detect existing draft once auth loads (only for logged-in users, not in edit mode)
  useEffect(() => {
    if (!authLoaded || !userId || editSlug) return;
    const key = `resumika_draft_${userId}`;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as CVFormData & { _savedAt?: string };
      if (parsed._savedAt) { setDraftData(parsed); setDraftBanner(true); }
    } catch {}
  }, [authLoaded, userId, editSlug]);

  // Auto-save draft on form changes (debounced 2s, only for logged-in users)
  useEffect(() => {
    if (!userId || !authLoaded || result || editSlug) return;
    const timeout = setTimeout(() => {
      try {
        localStorage.setItem(`resumika_draft_${userId}`, JSON.stringify({ ...form, _savedAt: new Date().toISOString() }));
      } catch {}
    }, 2000);
    return () => clearTimeout(timeout);
  }, [form, userId, authLoaded, result, editSlug]);

  useEffect(() => {
    const raw = localStorage.getItem("currivo_edit_draft");
    if (!raw) return;
    localStorage.removeItem("currivo_edit_draft");
    try {
      const draft = JSON.parse(raw);
      if (typeof draft.languages === "string") {
        draft.languages = draft.languages
          ? draft.languages.split(", ").map((e: string) => {
              const m = e.match(/^(.+?)\s*\((.+)\)$/);
              return m ? { language: m[1].trim(), level: m[2].trim() } : { language: e.trim(), level: "Fluido" };
            })
          : [{ language: "Spanish", level: "Nativo" }];
      }
      if (!Array.isArray(draft.experiencias) || !draft.experiencias.length) draft.experiencias = DEFAULT_FORM.experiencias;
      if (!Array.isArray(draft.educacion) || !draft.educacion.length) draft.educacion = DEFAULT_FORM.educacion;
      setForm(f => ({ ...f, ...draft }));
    } catch { /* ignore */ }
  }, []);

  // Restore pending form after email confirmation redirect
  useEffect(() => {
    const raw = localStorage.getItem("resumika_pending_form");
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      setForm(f => ({ ...f, ...saved }));
      setPendingAutoSubmit(true);
    } catch {
      localStorage.removeItem("resumika_pending_form");
    }
  }, []);

  // Keep ref current so the auto-submit effect always calls the latest version
  useEffect(() => { handleGenerateRef.current = handleGenerate; });

  // Auto-submit when user authenticates with a pending form
  useEffect(() => {
    if (!pendingAutoSubmit || !userId || !authLoaded || loading) return;
    localStorage.removeItem("resumika_pending_form");
    setPendingAutoSubmit(false);
    setShowAuth(null);
    handleGenerateRef.current();
  }, [pendingAutoSubmit, userId, authLoaded, loading]);

  const set = (k: keyof CVFormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }));

  const selectMarket = (m: Market) => { setForm(f => ({ ...f, mercado: m })); setResult(null); setSlug(null); };

  const handleSaveDraft = () => {
    if (!userId) return;
    try {
      localStorage.setItem(`resumika_draft_${userId}`, JSON.stringify({ ...form, _savedAt: new Date().toISOString() }));
      setDraftSavedAt(new Date());
      setTimeout(() => setDraftSavedAt(null), 3000);
    } catch {}
  };

  const loadDraft = () => {
    if (!draftData) return;
    const { _savedAt, ...formData } = draftData;
    void _savedAt;
    if (!Array.isArray(formData.experiencias) || !formData.experiencias.length) formData.experiencias = DEFAULT_FORM.experiencias;
    if (!Array.isArray(formData.educacion) || !formData.educacion.length) formData.educacion = DEFAULT_FORM.educacion;
    if (!Array.isArray(formData.redesSociales)) formData.redesSociales = [];
    if (!Array.isArray(formData.habilidades)) formData.habilidades = [];
    if (!Array.isArray(formData.certificaciones)) formData.certificaciones = [];
    setForm(f => ({ ...f, ...formData }));
    setDraftBanner(false);
  };

  const discardDraft = () => {
    if (userId) { try { localStorage.removeItem(`resumika_draft_${userId}`); } catch {} }
    setDraftBanner(false);
    setDraftData(null);
  };

  const handleGenerate = async () => {
    // Validate before anything else, so nobody is asked for an account (or
    // waits) only to learn a field was missing.
    if (!form.nombre || !form.puesto) { setError("Por favor completa nombre y puesto deseado."); return; }
    const hasFreeText = (form.textoLibre ?? "").trim().length >= 30;
    if (!form.sinExperiencia && !hasFreeText && form.experiencias.every(e => !e.descripcion.trim())) {
      setError(quickMode
        ? "Pega tu CV actual o cuéntanos tu experiencia en unas líneas, o marca que no tienes experiencia."
        : "Describe al menos una experiencia, o marca que no tienes experiencia.");
      return;
    }
    setError(null); setLimitReached(false); setLoading(true);
    track("generate_click", { quick: quickMode });
    try {
      // No account needed for the free CV: start an anonymous Supabase session.
      // If anonymous sign-ins are off in Supabase, fall back to the old flow.
      const { data: { session } } = await supabase.auth.getSession();
      let currentUserId = session?.user?.id;
      if (!currentUserId) {
        const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
        if (anonError || !anonData.user) {
          localStorage.setItem("resumika_pending_form", JSON.stringify(form));
          setPendingAutoSubmit(true);
          setShowAuth("register");
          return;
        }
        currentUserId = anonData.user.id;
        setUserId(currentUserId);
        setIsAnonymous(true);
      }
      const res = await authFetch("/api/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, editSlug: editSlug ?? undefined, userId: currentUserId, utmSource: getUtmSource() }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "LIMIT_REACHED") { setLimitReached(true); return; }
        throw new Error(data.error || "Error generando CV");
      }
      setResult(data.cv); setInitialCvText(null); setSlug(data.slug ?? null);
      track("cv_generated", { quick: quickMode });
      if (userId) { try { localStorage.removeItem(`resumika_draft_${userId}`); } catch {} }
      setDraftBanner(false);
      setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    } finally { setLoading(false); }
  };

  // Starts on a deterministic sample (index 0) so server and client agree on
  // first paint, then swaps to a random one after mount to avoid a hydration mismatch.
  // Name + puesto are picked as a pair (see SampleProfile) so they always agree.
  const [sampleProfiles, setSampleProfiles] = useState({ mx: SAMPLES_MX[0], us: SAMPLES_US[0], ca: SAMPLES_CA[0] });
  useEffect(() => {
    setSampleProfiles({
      mx: SAMPLES_MX[Math.floor(Math.random() * SAMPLES_MX.length)],
      us: SAMPLES_US[Math.floor(Math.random() * SAMPLES_US.length)],
      ca: SAMPLES_CA[Math.floor(Math.random() * SAMPLES_CA.length)],
    });
  }, []);
  const sampleNames = { mx: sampleProfiles.mx.name, us: sampleProfiles.us.name, ca: sampleProfiles.ca.name };
  const samplePuestos = { mx: sampleProfiles.mx.puesto, us: sampleProfiles.us.puesto, ca: sampleProfiles.ca.puesto };
  const sampleEmail = `${sampleProfiles[form.mercado].name.split(" ")[0]
    .toLowerCase()
    .normalize("NFD").replace(/\p{Mn}/gu, "")}@${form.mercado === "mx" ? "correo.com" : "email.com"}`;

  const selectedMarket = MARKETS.find(m => m.id === form.mercado)!;
  const note = DIFF_NOTES[form.mercado];
  const isMx = form.mercado === "mx";
  const isUs = form.mercado === "us";
  const vacanteActiva = (form.vacante ?? "").length > 50;
  const selectedTonos = form.tono ? form.tono.split(",").map(s => s.trim()).filter(Boolean) : [];
  const selectedIndustrias = form.industria ? form.industria.split(",").map(s => s.trim()).filter(Boolean) : [];

  const fieldBase: React.CSSProperties = {
    width: "100%", background: "rgba(255,255,255,.05)",
    border: "1px solid rgba(255,255,255,.08)", borderRadius: 6,
    padding: "9px 12px", fontFamily: "inherit", fontSize: 12,
    color: "rgba(248,245,239,.9)", outline: "none",
  };

  const generateControls = (
    <>
                {error && <p style={{ fontSize: 12, color: "#f87171", marginBottom: 8 }}>{error}</p>}
                {limitReached && (
                  <div style={{ background: "rgba(74,144,96,.1)", border: "1px solid rgba(74,144,96,.3)", borderRadius: 8, padding: "14px 16px", marginBottom: 10 }}>
                    <p style={{ fontSize: 13, color: "rgba(248,245,239,.9)", marginBottom: 10, lineHeight: 1.5 }}>
                      {vacanteActiva
                        ? "Ya usaste tu CV gratis. Con Pro puedes adaptar tu CV a esta vacante — y a cada vacante a la que apliques, sin límite."
                        : "Ya usaste tu CV gratis. Con Pro generas CVs ilimitados y los adaptas con IA a cada vacante a la que apliques."}
                    </p>
                    <a href="/#precios" style={{ display: "inline-block", background: "var(--green-mid)", color: "#fff", borderRadius: 6, padding: "8px 18px", fontSize: 12, fontWeight: 500, textDecoration: "none" }}>
                      Ver planes →
                    </a>
                  </div>
                )}
                <button onClick={handleGenerate} disabled={loading || limitReached}
                  style={{ width: "100%", background: "var(--green-mid)", color: "#fff", border: "none", borderRadius: 8, padding: 14, fontSize: 13, fontWeight: 500, fontFamily: "inherit", cursor: (loading || limitReached) ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: (loading || limitReached) ? 0.4 : 1, transition: "background .2s" }}>
                  {loading ? <><Spinner />Generando...</>
                    : editSlug ? <>✦ Actualizar mi CV</>
                    : vacanteActiva ? <>🎯 Generar CV optimizado para la vacante</>
                    : <>✦ Generar CV para {selectedMarket.flag} {selectedMarket.label}</>}
                </button>
                {userId && !editSlug && (
                  <button onClick={handleSaveDraft}
                    style={{ width: "100%", background: "none", color: draftSavedAt ? "#7dd4a0" : "rgba(255,255,255,.32)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 8, padding: "10px", fontSize: 12, fontFamily: "inherit", cursor: "pointer", marginTop: 8, transition: "color .2s, border-color .2s", borderColor: draftSavedAt ? "rgba(74,144,96,.35)" : "rgba(255,255,255,.1)" }}>
                    {draftSavedAt ? "✓ Borrador guardado" : "Guardar borrador"}
                  </button>
                )}
                {!isAdmin && <p style={{ textAlign: "center", fontSize: 9, color: "rgba(255,255,255,.18)", marginTop: 8, letterSpacing: "0.5px" }}>El primero es gratis · Sin tarjeta · Sin registro</p>}
                <p style={{ textAlign: "center", fontSize: 9, color: "rgba(255,255,255,.18)", marginTop: 6, letterSpacing: "0.5px" }}>
                  🔒 No vendemos tus datos ·{" "}
                  <a href="/privacidad" style={{ color: "rgba(255,255,255,.32)" }}>Política de privacidad</a>
                </p>
    </>
  );

  const TOTAL_STEPS = 8;
  const steps = [
    isMx ? "Datos personales" : isUs ? "Personal Data" : "Personal Data / Données",
    isMx ? "Experiencia" : isUs ? "Experience" : "Experience / Expérience",
    isMx ? "Redes y perfiles" : isUs ? "Links & Profiles" : "Links & Profiles",
    isMx ? "Idiomas" : isUs ? "Languages" : "Languages / Langues",
    isMx ? "Habilidades" : isUs ? "Skills" : "Skills",
    isMx ? "Certificaciones" : "Certifications",
    isMx ? "Educación" : isUs ? "Education" : "Education",
    isMx ? "Preferencias de IA" : "AI Preferences",
  ];

  return (
    <>
      <style>{`
        @media (max-width: 960px) {
          .gen-grid { grid-template-columns: 1fr !important; }
          .gen-preview-col { display: none !important; }
          .gen-preview-col.gen-preview-col-active {
            display: block !important; position: static !important;
            max-height: none !important; margin-top: 20px;
          }
          .gen-market { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 600px) {
          .gen-wrap { padding: 0 16px !important; }
          .gen-section { padding: 48px 0 !important; }
          .actions-grid { grid-template-columns: 1fr !important; }
          .field-row { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <section id="generador" className="gen-section" style={{ background: "var(--surface-dark)", padding: "88px 0" }}>
        <div className="gen-wrap" style={{ maxWidth: 1320, margin: "0 auto", padding: "0 40px" }}>

          {/* This is the page's only heading (/crear has no h1 otherwise) —
              kept at the same small eyebrow-label size, just semantically
              an <h1> instead of a <div>. */}
          <h1 style={{ fontSize: 10, letterSpacing: "2.5px", textTransform: "uppercase", color: "rgba(255,255,255,.2)", fontWeight: 500, marginBottom: 32, display: "flex", alignItems: "center", gap: 12 }}>
            {editSlug ? "Editar CV" : "Generador de CV con IA"}
            <span style={{ flex: 1, height: 1, background: "rgba(255,255,255,.07)", display: "block" }} />
            {editSlug && <span style={{ fontSize: 10, color: "rgba(255,255,255,.3)", letterSpacing: 0 }}>Editando · tus datos están precargados</span>}
          </h1>

          {/* ── DRAFT BANNER ── */}
          {draftBanner && draftData?._savedAt && !result && (
            <div style={{ background: "rgba(74,144,96,.1)", border: "1px solid rgba(74,144,96,.28)", borderRadius: 10, padding: "14px 18px", marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>📋</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: "#7dd4a0" }}>Tienes un borrador guardado</div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)", marginTop: 2 }}>
                  {new Date(draftData._savedAt).toLocaleDateString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <button onClick={loadDraft} style={{ fontSize: 11, color: "#7dd4a0", background: "rgba(42,82,54,.2)", border: "1px solid rgba(74,144,96,.35)", borderRadius: 6, padding: "7px 16px", cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                Continuar →
              </button>
              <button onClick={discardDraft} style={{ fontSize: 11, color: "rgba(255,255,255,.28)", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                Descartar
              </button>
            </div>
          )}

          {/* ── MARKET SELECTOR — mejorado ── */}
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 10, color: "rgba(255,255,255,.28)", letterSpacing: "1px", textTransform: "uppercase", marginBottom: 10 }}>¿Para qué mercado?</p>
            <div className="gen-market" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
              {MARKETS.map(m => (
                <button key={m.id} onClick={() => selectMarket(m.id)}
                  style={{
                    border: `1px solid ${form.mercado === m.id ? "rgba(74,144,96,.55)" : "rgba(255,255,255,.08)"}`,
                    borderRadius: 10, padding: "16px", background: form.mercado === m.id ? "rgba(42,82,54,.18)" : "rgba(255,255,255,.02)",
                    cursor: "pointer", textAlign: "left", transition: "all .15s", position: "relative",
                  }}>
                  {form.mercado === m.id && (
                    <span style={{ position: "absolute", top: 10, right: 10, fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 3, background: "rgba(74,144,96,.2)", color: "#7dd4a0", border: "1px solid rgba(74,144,96,.3)", letterSpacing: ".5px" }}>
                      Activo
                    </span>
                  )}
                  {/* Explicit color — this panel is always dark regardless of site
                      theme, but var(--ink) equals var(--surface-dark) in light mode,
                      which made the flag invisible without an override. */}
                  <div style={{ fontSize: 24, marginBottom: 8, color: "rgba(255,255,255,.9)" }}>{m.flag}</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: form.mercado === m.id ? "#7dd4a0" : "rgba(255,255,255,.8)", fontFamily: "inherit", marginBottom: 3 }}>{m.label}</div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)", fontFamily: "inherit", lineHeight: 1.4 }}>{m.hint}</div>
                </button>
              ))}
            </div>
          </div>

          {/* ── ADAPTADOR POR VACANTE — más visual ── */}
          <div style={{ marginBottom: 24 }}>
            <button onClick={() => setShowVacante(v => !v)}
              className={showVacante ? undefined : "vacante-cta-glow"}
              style={{
                display: "flex", alignItems: "center", gap: 12, width: "100%",
                background: showVacante ? "rgba(42,82,54,.18)" : "linear-gradient(135deg, rgba(74,144,96,.16), rgba(125,212,160,.05))",
                border: `1px solid ${showVacante ? "rgba(74,144,96,.45)" : "rgba(125,212,160,.4)"}`,
                borderRadius: 10, padding: "14px 18px", cursor: "pointer", fontFamily: "inherit", transition: "all .2s",
                position: "relative",
              }}>
              {!showVacante && (
                <span style={{
                  position: "absolute", top: -8, left: 14, fontSize: 9, fontWeight: 700, letterSpacing: ".5px",
                  padding: "2px 8px", borderRadius: 20, background: "#7dd4a0", color: "#0f2417",
                  textTransform: "uppercase",
                }}>
                  {isMx ? "✨ Recomendado" : "✨ Recommended"}
                </span>
              )}
              <div className="vacante-cta-icon" style={{ width: 38, height: 38, borderRadius: 9, background: "rgba(125,212,160,.22)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>🎯</div>
              <div style={{ textAlign: "left", flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: showVacante ? "#7dd4a0" : "#a8ebc4" }}>
                  {isMx ? "Adaptar a una vacante específica" : "Tailor to a specific job posting"}
                </div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,.4)", marginTop: 2 }}>
                  {isMx ? "Pega la descripción y la IA optimiza tu CV con las keywords exactas" : "Paste the job description and AI optimizes your CV with exact keywords"}
                </div>
              </div>
              <span style={{ fontSize: 10, color: "rgba(255,255,255,.25)", transform: showVacante ? "rotate(180deg)" : "none", transition: "transform .2s", flexShrink: 0 }}>▼</span>
            </button>
            {showVacante && (
              <div style={{ marginTop: 8, background: "rgba(255,255,255,.02)", border: "1px solid rgba(74,144,96,.18)", borderRadius: 10, padding: 16 }}>
                <label style={{ display: "block", fontSize: 10, color: "rgba(255,255,255,.35)", marginBottom: 8, letterSpacing: "0.5px" }}>
                  {isMx ? "Descripción de la vacante (pega el texto completo)" : "Job Description (paste the full text)"}
                </label>
                <textarea value={form.vacante ?? ""} onChange={e => setForm(f => ({ ...f, vacante: e.target.value }))} rows={6}
                  placeholder={isMx ? "Pega aquí la descripción completa del puesto..." : "Paste the full job description here..."}
                  style={{ ...fieldBase, resize: "vertical", lineHeight: 1.6 }} />
                {vacanteActiva && (
                  <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#7dd4a0", flexShrink: 0 }} />
                    <span style={{ fontSize: 10, color: "#7dd4a0" }}>
                      {isMx ? "✓ Vacante detectada — la IA optimizará tu CV para este puesto" : "✓ Job posting detected — AI will tailor your CV for this specific role"}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── FORM + PREVIEW GRID ── */}
          <div className="gen-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, alignItems: "start" }}>

            {/* FORM COL */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>

              {quickMode ? (
                <>
                  {/* ── MODO RÁPIDO ── */}
                  <FB step={1} total={2} title={isMx ? "Lo básico" : isUs ? "The basics" : "The basics / L'essentiel"} icon={BLOCK_META.personal.icon} iconBg={BLOCK_META.personal.color}>
                    <FR>
                      <F label={isMx ? "Nombre completo" : isUs ? "Full Name" : "Full Name / Nom complet"} placeholder={sampleNames[form.mercado]} value={form.nombre} onChange={set("nombre")} />
                      <F label={isMx ? "Puesto deseado" : isUs ? "Job Title" : "Job Title / Titre"} placeholder={samplePuestos[form.mercado]} value={form.puesto} onChange={set("puesto")} />
                    </FR>
                    <FR>
                      <F label={isMx ? "Ciudad" : isUs ? "City, State" : "City, Province"} placeholder={isMx ? "León, Gto." : isUs ? "Austin, TX" : "Toronto, ON"} value={form.ciudad} onChange={set("ciudad")} />
                      <F label="Email" placeholder={sampleEmail} value={form.email} onChange={set("email")} />
                    </FR>
                  </FB>

                  <FB step={2} total={2} title={isMx ? "Tu experiencia" : "Your experience / Votre expérience"} icon={BLOCK_META.experiencia.icon} iconBg={BLOCK_META.experiencia.color}>
                    <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.38)", marginBottom: 5 }}>
                      {isMx
                        ? "Pega tu CV actual o cuéntanos tu experiencia con tus palabras"
                        : "Pega tu CV actual (en español está bien) o cuéntanos tu experiencia — la IA lo convierte al formato de " + selectedMarket.label}
                    </label>
                    <textarea
                      value={form.textoLibre ?? ""}
                      onChange={e => setForm(f => ({ ...f, textoLibre: e.target.value }))}
                      onFocus={() => track("quick_text_focus")}
                      rows={10}
                      maxLength={8000}
                      placeholder={"Ej.\nDiseñadora gráfica en Agencia Pixel, León, 2019 – hoy: identidad de marca para 30 clientes, coordino a 2 diseñadores.\nLic. en Diseño Gráfico, Universidad de Guanajuato, 2018.\nInglés intermedio. Illustrator, Photoshop, Figma."}
                      style={{ ...fieldBase, resize: "vertical", lineHeight: 1.6, marginBottom: 10 }}
                    />
                    <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, cursor: "pointer" }}>
                      <input type="checkbox" checked={form.sinExperiencia ?? false} onChange={e => setForm(f => ({ ...f, sinExperiencia: e.target.checked }))} style={{ accentColor: "var(--green-mid)", width: 14, height: 14 }} />
                      <span style={{ fontSize: 11, color: "rgba(255,255,255,.45)" }}>{isUs ? "I have no work experience" : "No tengo experiencia laboral"}</span>
                    </label>
                    {generateControls}
                  </FB>

                  <button type="button" onClick={() => { setQuickMode(false); track("quick_expand"); }}
                    style={{ background: "none", border: "1px dashed rgba(255,255,255,.14)", borderRadius: 8, padding: "12px 14px", color: "rgba(255,255,255,.5)", fontSize: 12, fontFamily: "inherit", cursor: "pointer", textAlign: "left" }}>
                    ＋ {isMx ? "Agregar más detalles (opcional): foto, idiomas, educación, plantilla, tono…" : "Add more details (optional): languages, education, template, tone…"}
                  </button>
                </>
              ) : (
                <>
              {/* 1. DATOS PERSONALES */}
              <FB step={1} total={TOTAL_STEPS} title={steps[0]} icon={BLOCK_META.personal.icon} iconBg={BLOCK_META.personal.color}>
                <FR>
                  <F label={isMx ? "Nombre completo" : isUs ? "Full Name" : "Full Name / Nom complet"} placeholder={sampleNames[form.mercado]} value={form.nombre} onChange={set("nombre")} />
                  <F label={isMx ? "Puesto deseado" : isUs ? "Job Title" : "Job Title / Titre"} placeholder={samplePuestos[form.mercado]} value={form.puesto} onChange={set("puesto")} />
                </FR>
                <FR>
                  <F label={isMx ? "Ciudad" : isUs ? "City, State" : "City, Province"} placeholder={isMx ? "León, Gto." : isUs ? "Austin, TX" : "Toronto, ON"} value={form.ciudad} onChange={set("ciudad")} />
                  <F label="Email" placeholder={sampleEmail} value={form.email} onChange={set("email")} />
                </FR>
                <FR>
                  <F label={isMx ? "Teléfono" : isUs ? "Phone" : "Phone / Téléphone"} placeholder={isMx ? "+52 477 123 4567" : isUs ? "+1 (555) 123-4567" : "+1 (416) 123-4567"} value={form.telefono ?? ""} onChange={set("telefono")} />
                  {isMx ? <F label="Edad (opcional)" placeholder="28 años" value={form.edad ?? ""} onChange={set("edad")} /> : <div />}
                </FR>
                {form.mercado === "ca" && (
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.38)", marginBottom: 8 }}>
                      In which language do you want your CV? / Dans quelle langue voulez-vous votre CV?
                    </label>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {(["en", "fr"] as const).map(lang => {
                        const labels = { en: "🇨🇦 English", fr: "🇫🇷 Français" };
                        const hints  = { en: "For most provinces — Ontario, BC, Alberta", fr: "Pour le Québec et les postes du gouvernement fédéral" };
                        const active = (form.idiomaCv ?? "en") === lang;
                        return (
                          <button key={lang} type="button" onClick={() => setForm(f => ({ ...f, idiomaCv: lang }))}
                            style={{
                              padding: "6px 14px", borderRadius: 6, fontFamily: "inherit", fontSize: 12, cursor: "pointer", transition: "all .15s",
                              border: `1px solid ${active ? "rgba(74,144,96,.55)" : "rgba(255,255,255,.12)"}`,
                              background: active ? "rgba(42,82,54,.25)" : "rgba(255,255,255,.03)",
                              color: active ? "#7dd4a0" : "rgba(255,255,255,.55)",
                            }}>
                            <div>{labels[lang]}</div>
                            <div style={{ fontSize: 9, color: active ? "rgba(125,212,160,.7)" : "rgba(255,255,255,.25)", marginTop: 2 }}>{hints[lang]}</div>
                          </button>
                        );
                      })}
                    </div>
                    <p style={{ fontSize: 10, color: "rgba(255,255,255,.3)", marginTop: 8, marginBottom: 0 }}>
                      {(form.idiomaCv ?? "en") === "fr"
                        ? "✓ Votre CV sera rédigé en français professionnel canadien"
                        : "✓ Your CV will be generated in professional Canadian English"}
                    </p>
                  </div>
                )}
                {isMx && (
                  <>
                    <FR>
                      <F label="Estado civil (opcional)" placeholder="Soltero/a" value={form.estadoCivil ?? ""} onChange={set("estadoCivil")} />
                      <div style={{ marginBottom: 10 }}>
                        <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.38)", marginBottom: 5 }}>Disponibilidad</label>
                        <select value={form.disponibilidad ?? "Inmediata"} onChange={e => setForm(f => ({ ...f, disponibilidad: e.target.value }))} style={{ ...fieldBase, cursor: "pointer" }}>
                          {DISPONIBILIDAD_OPTIONS.map(d => <option key={d} value={d} style={{ background: "#1c1a16" }}>{d}</option>)}
                        </select>
                      </div>
                    </FR>
                    <PhotoUpload value={form.photoUrl} onChange={url => setForm(f => ({ ...f, photoUrl: url }))} />
                  </>
                )}
              </FB>

              {/* 2. EXPERIENCIA */}
              <FB step={2} total={TOTAL_STEPS} title={steps[1]} icon={BLOCK_META.experiencia.icon} iconBg={BLOCK_META.experiencia.color}>
                {(form.textoLibre ?? "").trim() && (
                  <F label={isMx ? "Texto de tu CV (modo rápido)" : "Your CV text (quick mode)"} placeholder="" value={form.textoLibre ?? ""} onChange={e => setForm(f => ({ ...f, textoLibre: e.target.value }))} textarea />
                )}
                <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, cursor: "pointer" }}>
                  <input type="checkbox" checked={form.sinExperiencia ?? false} onChange={e => setForm(f => ({ ...f, sinExperiencia: e.target.checked }))} style={{ accentColor: "var(--green-mid)", width: 14, height: 14 }} />
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,.45)" }}>{isUs ? "I have no work experience" : "No tengo experiencia laboral"}</span>
                </label>
                {!form.sinExperiencia && <ExperienceSelector experiencias={form.experiencias} onChange={exp => setForm(f => ({ ...f, experiencias: exp }))} market={form.mercado} />}
                {form.sinExperiencia && <p style={{ fontSize: 11, color: "rgba(255,255,255,.3)", lineHeight: 1.6 }}>{isUs ? "The AI will focus on education, skills, and personal projects." : "La IA se enfocará en educación, habilidades y proyectos — sin inventar experiencia."}</p>}
                {form.mercado === "ca" && (
                  <div style={{ marginTop: 12 }}>
                    <F label="Volunteer Work / Voluntariado (important in Canada)" placeholder="Ej. Voluntario en banco de alimentos..." value={form.voluntariado ?? ""} onChange={e => setForm(f => ({ ...f, voluntariado: e.target.value }))} textarea />
                  </div>
                )}
              </FB>

              {/* 3. REDES */}
              <FB step={3} total={TOTAL_STEPS} title={steps[2]} icon={BLOCK_META.redes.icon} iconBg={BLOCK_META.redes.color}>
                <SocialLinksSelector links={form.redesSociales ?? []} onChange={links => setForm(f => ({ ...f, redesSociales: links }))} market={form.mercado} />
              </FB>

              {/* 4. IDIOMAS */}
              <FB step={4} total={TOTAL_STEPS} title={steps[3]} icon={BLOCK_META.idiomas.icon} iconBg={BLOCK_META.idiomas.color}>
                <LanguageSelector languages={form.languages ?? []} onChange={langs => setForm(f => ({ ...f, languages: langs }))} market={form.mercado} />
              </FB>

              {/* 5. HABILIDADES */}
              <FB step={5} total={TOTAL_STEPS} title={steps[4]} icon={BLOCK_META.habilidades.icon} iconBg={BLOCK_META.habilidades.color}>
                <SkillsSelector skills={form.habilidades ?? []} onChange={s => setForm(f => ({ ...f, habilidades: s }))} market={form.mercado} />
              </FB>

              {/* 6. CERTIFICACIONES */}
              <FB step={6} total={TOTAL_STEPS} title={steps[5]} icon={BLOCK_META.certificaciones.icon} iconBg={BLOCK_META.certificaciones.color}>
                <p style={{ fontSize: 10, color: "rgba(255,255,255,.28)", marginBottom: 12, lineHeight: 1.6 }}>
                  {isMx ? "Solo agrega certificaciones que realmente tienes. Si no tienes, deja en blanco." : "Only add certifications you actually have. Leave blank if none."}
                </p>
                <CertificacionesSelector certificaciones={form.certificaciones ?? []} onChange={c => setForm(f => ({ ...f, certificaciones: c }))} market={form.mercado} />
              </FB>

              {/* 7. EDUCACIÓN */}
              <FB step={7} total={TOTAL_STEPS} title={steps[6]} icon={BLOCK_META.educacion.icon} iconBg={BLOCK_META.educacion.color}>
                <EducacionSelector educacion={form.educacion ?? [{ carrera: "", institucion: "", anio: "" }]} onChange={edu => setForm(f => ({ ...f, educacion: edu }))} market={form.mercado} />
              </FB>

              {/* 8. PREFERENCIAS IA */}
              <FB step={8} total={TOTAL_STEPS} title={steps[7]} icon={BLOCK_META.ia.icon} iconBg={BLOCK_META.ia.color}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 11, color: "rgba(255,255,255,.38)", display: "block", marginBottom: 8 }}>{isMx ? "Tono" : "Tone"}</label>
                  <PillGroup
                    options={TONES}
                    selected={selectedTonos}
                    onToggle={v => setForm(f => {
                      const cur = f.tono ? f.tono.split(",").map(s => s.trim()).filter(Boolean) : [];
                      const next = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
                      return { ...f, tono: next.join(", ") };
                    })}
                    onAddCustom={v => setForm(f => {
                      const cur = f.tono ? f.tono.split(",").map(s => s.trim()).filter(Boolean) : [];
                      return cur.includes(v) ? f : { ...f, tono: [...cur, v].join(", ") };
                    })}
                    addLabel={isMx ? "+ Otro" : "+ Other"}
                    customPlaceholder={isMx ? "Ej. Emprendedor..." : "e.g. Entrepreneurial..."}
                  />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 11, color: "rgba(255,255,255,.38)", display: "block", marginBottom: 8 }}>{isMx ? "Industria" : "Industry"}</label>
                  <PillGroup
                    options={INDUSTRIES}
                    selected={selectedIndustrias}
                    onToggle={v => setForm(f => {
                      const cur = f.industria ? f.industria.split(",").map(s => s.trim()).filter(Boolean) : [];
                      const next = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
                      return { ...f, industria: next.join(", ") };
                    })}
                    onAddCustom={v => setForm(f => {
                      const cur = f.industria ? f.industria.split(",").map(s => s.trim()).filter(Boolean) : [];
                      return cur.includes(v) ? f : { ...f, industria: [...cur, v].join(", ") };
                    })}
                    addLabel={isMx ? "+ Otra" : "+ Other"}
                    customPlaceholder={isMx ? "Ej. Agricultura..." : "e.g. Agriculture..."}
                  />
                </div>

                {/* ── TEMPLATE SELECTOR MEJORADO ── */}
                <div style={{ marginBottom: 18 }}>
                  <label style={{ fontSize: 11, color: "rgba(255,255,255,.38)", display: "block", marginBottom: 10 }}>{isMx ? "Plantilla" : "Template"}</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {TEMPLATE_DEFS.map(t => {
                      const isSelected = form.templateId === t.id;
                      const isLocked = !t.libre && !isAdmin && !isPro;
                      return (
                        <button key={t.id} type="button"
                          onClick={() => { if (!isLocked) setForm(f => ({ ...f, templateId: t.id })); }}
                          style={{ border: `1px solid ${isSelected ? "rgba(74,144,96,.5)" : "rgba(255,255,255,.08)"}`, borderRadius: 8, overflow: "hidden", cursor: isLocked ? "default" : "pointer", background: "none", padding: 0, position: "relative", textAlign: "left", transition: "border-color .15s", opacity: isLocked ? 0.6 : 1 }}>
                          {isSelected && (
                            <div style={{ position: "absolute", top: 7, right: 7, width: 16, height: 16, borderRadius: "50%", background: "var(--green-mid)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#fff", zIndex: 2 }}>✓</div>
                          )}
                          {/* Preview thumbnail */}
                          <div style={{ height: 72, padding: "10px 10px 6px", background: t.id === "oscuro" ? "#0f0e0c" : t.id === "moderno" ? "#f8f5ef" : "#f8f5ef", display: "flex", gap: t.id === "moderno" ? 5 : 0 }}>
                            {t.id === "moderno" ? (
                              <>
                                <div style={{ width: "32%", background: "#2a5236", borderRadius: 2, padding: 5 }}>
                                  <div style={{ height: 3, background: "rgba(255,255,255,.5)", borderRadius: 1, marginBottom: 3 }} />
                                  <div style={{ height: 3, background: "rgba(255,255,255,.3)", borderRadius: 1, width: "70%" }} />
                                </div>
                                <div style={{ flex: 1, padding: "3px 0" }}>
                                  <div style={{ height: 5, background: "#1a1814", borderRadius: 1, width: "60%", marginBottom: 4 }} />
                                  <div style={{ height: 3, background: "#ddd", borderRadius: 1, marginBottom: 3 }} />
                                  <div style={{ height: 3, background: "#ddd", borderRadius: 1, width: "80%" }} />
                                </div>
                              </>
                            ) : (
                              <div style={{ flex: 1 }}>
                                <div style={{ height: t.id === "oscuro" ? 5 : 6, background: t.id === "oscuro" ? "rgba(255,255,255,.85)" : "#1a1814", borderRadius: 1, width: "50%", marginBottom: t.id === "minimalista" ? 7 : 5 }} />
                                {t.id !== "minimalista" && <div style={{ height: 3, background: t.id === "oscuro" ? "#4a9060" : "#2a5236", borderRadius: 1, width: "30%", marginBottom: 5 }} />}
                                {t.id !== "minimalista" && <div style={{ height: 1, background: t.id === "oscuro" ? "rgba(255,255,255,.15)" : "#ddd", marginBottom: 6 }} />}
                                <div style={{ height: 3, background: t.id === "oscuro" ? "rgba(255,255,255,.2)" : "#ddd", borderRadius: 1, width: "85%", marginBottom: 3 }} />
                                <div style={{ height: 3, background: t.id === "oscuro" ? "rgba(255,255,255,.2)" : "#ddd", borderRadius: 1, width: "65%" }} />
                              </div>
                            )}
                          </div>
                          <div style={{ padding: "7px 10px", borderTop: `1px solid ${t.id === "oscuro" ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.08)"}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: t.id === "oscuro" ? "#161512" : "#f0ece4" }}>
                            <span style={{ fontSize: 11, color: isSelected ? "#7dd4a0" : t.id === "oscuro" ? "rgba(255,255,255,.6)" : "#4a443c" }}>{t.nombre}</span>
                            <span style={{ fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 3,
                              background: t.libre ? "rgba(74,144,96,.15)" : "rgba(200,150,50,.12)",
                              color: t.libre ? "#7dd4a0" : "#d4a050",
                              border: `1px solid ${t.libre ? "rgba(74,144,96,.2)" : "rgba(200,150,50,.2)"}`,
                            }}>
                              {t.libre ? "Gratis" : "Pro"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {generateControls}
              </FB>
                </>
              )}
            </div>

            {/* ── PREVIEW COL — STICKY ── */}
            <div className={`gen-preview-col${(loading || result) ? " gen-preview-col-active" : ""}`} ref={previewRef} style={{ position: "sticky", top: 72, maxHeight: "calc(100vh - 90px)", overflowY: "auto" }}>
              {result ? (
                <>
                  <GeneratedResult text={result} market={form.mercado} slug={slug} templateId={form.templateId} nombre={form.nombre} puesto={form.puesto} ciudad={form.ciudad} email={form.email} photoUrl={form.photoUrl} userId={userId} isAnonymous={isAnonymous} />
                  {isAnonymous && slug && (
                    <SaveCvCard slug={slug} defaultEmail={form.email} onLogin={() => setShowAuth("login")} />
                  )}
                  {slug && <ShareCard slug={slug} market={form.mercado} />}
                </>
              ) : initialCvText ? (
                <div style={{ background: "var(--paper)", borderRadius: 8, overflow: "hidden", border: "1px solid var(--border)", boxShadow: "0 20px 56px rgba(0,0,0,.5)" }}>
                  <div style={{ background: "var(--warm)", padding: "10px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 500 }}>✦ CV guardado — actualiza para regenerar</span>
                  </div>
                  <div style={{ overflowX: "auto", overflowY: "visible" }}>
                    <div style={{ minWidth: 680 }}>
                      {(() => {
                        const Preview = PREVIEW_TEMPLATES[form.templateId] ?? PREVIEW_TEMPLATES.clasico;
                        const cvData: CVData = { nombre: form.nombre, puesto: form.puesto, ciudad: form.ciudad, email: form.email, mercado: form.mercado, cv_text: initialCvText, photoUrl: form.photoUrl };
                        return <Preview data={cvData} />;
                      })()}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <CVPreview market={form.mercado} photoUrl={form.photoUrl} templateId={form.templateId} formData={form} />
                  {loading && (
                    <div style={{ position: "absolute", inset: 0, borderRadius: 8, background: "rgba(28,26,22,.88)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
                      <Spinner large />
                      <p style={{ fontSize: 13, color: "rgba(248,245,239,.4)", textAlign: "center", padding: "0 24px" }}>
                        {vacanteActiva ? (isMx ? "Optimizando tu CV para la vacante..." : "Tailoring your CV for the job posting...") : `Generando CV para ${selectedMarket.flag} ${selectedMarket.label}...`}
                      </p>
                    </div>
                  )}
                </>
              )}
              <div style={{ marginTop: 10, background: note.bg, border: `1px solid ${note.border}`, color: note.color, borderRadius: 6, padding: "8px 12px", fontSize: 11, display: "flex", gap: 7, alignItems: "flex-start", lineHeight: 1.5 }}>
                <span style={{ fontSize: 13, flexShrink: 0 }}>{note.icon}</span>
                <span dangerouslySetInnerHTML={{ __html: note.text }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {showAuth && <AuthModal initialTab={showAuth} onClose={() => setShowAuth(null)} />}
    </>
  );
}

// ─── Form Block con icono y paso numerado ───
function FB({ title, children, step, total, icon, iconBg }: {
  title: string; children: React.ReactNode;
  step: number; total: number; icon: string; iconBg: string;
}) {
  return (
    <div style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 10, padding: 22, transition: "border-color .2s" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <div style={{ width: 26, height: 26, borderRadius: 7, background: iconBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, flexShrink: 0 }}>
          {icon}
        </div>
        <div style={{ fontSize: 11, letterSpacing: "1.5px", textTransform: "uppercase", color: "rgba(255,255,255,.75)", fontWeight: 600, flex: 1 }}>{title}</div>
        <div style={{
          fontSize: 10, fontWeight: 600, color: "#7dd4a0", fontVariantNumeric: "tabular-nums",
          background: "rgba(74,144,96,.18)", border: "1px solid rgba(74,144,96,.3)",
          borderRadius: 20, padding: "2px 8px", flexShrink: 0,
        }}>{step}/{total}</div>
      </div>
      {children}
    </div>
  );
}
function FR({ children }: { children: React.ReactNode }) {
  return <div className="field-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{children}</div>;
}
function F({ label, placeholder, value, onChange, textarea }: {
  label: string; placeholder: string; value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void; textarea?: boolean;
}) {
  const base: React.CSSProperties = { width: "100%", background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none" };
  return (
    <div style={{ marginBottom: 10 }}>
      <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.38)", marginBottom: 5 }}>{label}</label>
      {textarea ? <textarea placeholder={placeholder} value={value} onChange={onChange} rows={3} style={{ ...base, resize: "none" }} /> : <input type="text" placeholder={placeholder} value={value} onChange={onChange} style={base} />}
    </div>
  );
}
function PillGroup({ options, selected, onToggle, onAddCustom, addLabel, customPlaceholder }: {
  options: string[]; selected: string[]; onToggle: (v: string) => void;
  onAddCustom: (v: string) => void; addLabel: string; customPlaceholder: string;
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const customTags = selected.filter(s => !options.includes(s));

  const commitCustom = () => {
    const v = customValue.trim();
    if (v) onAddCustom(v);
    setCustomValue("");
    setCustomOpen(false);
  };

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
        {options.map(o => {
          const active = selected.includes(o);
          return (
            <button key={o} type="button" onClick={() => onToggle(o)}
              style={{ border: "1px solid", borderColor: active ? "rgba(74,144,96,.5)" : "rgba(255,255,255,.08)", borderRadius: 100, padding: "4px 12px", fontSize: 10, fontFamily: "inherit", color: active ? "#7dd4a0" : "rgba(255,255,255,.32)", background: active ? "rgba(42,82,54,.15)" : "none", cursor: "pointer" }}>
              {o}
            </button>
          );
        })}
        {customTags.map(o => (
          <button key={o} type="button" onClick={() => onToggle(o)}
            style={{ border: "1px solid rgba(74,144,96,.5)", borderRadius: 100, padding: "4px 12px", fontSize: 10, fontFamily: "inherit", color: "#7dd4a0", background: "rgba(42,82,54,.15)", cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
            {o} <span style={{ fontSize: 9, opacity: .6 }}>✕</span>
          </button>
        ))}
        <button type="button" onClick={() => setCustomOpen(v => !v)}
          style={{ border: "1px dashed rgba(255,255,255,.2)", borderRadius: 100, padding: "4px 12px", fontSize: 10, fontFamily: "inherit", color: "rgba(255,255,255,.4)", background: "none", cursor: "pointer" }}>
          {addLabel}
        </button>
      </div>
      {customOpen && (
        <input type="text" autoFocus value={customValue}
          onChange={e => setCustomValue(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commitCustom(); } }}
          onBlur={commitCustom}
          placeholder={customPlaceholder}
          style={{ marginTop: 8, width: "100%", background: "rgba(255,255,255,.05)", border: "1px solid rgba(74,144,96,.35)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none" }} />
      )}
    </div>
  );
}
function PhotoUpload({ value, onChange }: { value?: string; onChange: (url: string | undefined) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 2 * 1024 * 1024) { alert("La foto no puede superar 2MB."); e.target.value = ""; return; }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };
  return (
    <div style={{ marginBottom: 10 }}>
      <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.38)", marginBottom: 5 }}>Foto (opcional)</label>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {value ? (
          <>
            <img src={value} alt="Vista previa" style={{ width: 48, height: 48, borderRadius: 6, objectFit: "cover", border: "1px solid rgba(255,255,255,.12)" }} />
            <button type="button" onClick={() => { onChange(undefined); if (inputRef.current) inputRef.current.value = ""; }}
              style={{ fontSize: 10, color: "#f87171", background: "none", border: "1px solid rgba(248,113,113,.3)", borderRadius: 4, padding: "3px 8px", cursor: "pointer", fontFamily: "inherit" }}>Quitar</button>
          </>
        ) : (
          <button type="button" onClick={() => inputRef.current?.click()}
            style={{ fontSize: 11, color: "rgba(255,255,255,.6)", background: "rgba(255,255,255,.04)", border: "1px dashed rgba(255,255,255,.15)", borderRadius: 6, padding: "8px 16px", cursor: "pointer", fontFamily: "inherit" }}>+ Subir foto</button>
        )}
        <span style={{ fontSize: 9, color: "rgba(255,255,255,.2)" }}>JPG · PNG · WEBP · Máx. 2MB</span>
      </div>
      <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleFile} style={{ display: "none" }} />
    </div>
  );
}
function SkillsSelector({ skills, onChange, market }: { skills: string[]; onChange: (s: string[]) => void; market: Market }) {
  const [input, setInput] = useState("");
  const isMx = market === "mx";
  const add = () => { const t = input.trim(); if (t && !skills.includes(t)) onChange([...skills, t]); setInput(""); };
  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
    if (e.key === "Backspace" && !input && skills.length) onChange(skills.slice(0, -1));
  };
  return (
    <div>
      <p style={{ fontSize: 10, color: "rgba(255,255,255,.28)", marginBottom: 10, lineHeight: 1.5 }}>{isMx ? "Presiona Enter o coma para agregar." : "Press Enter or comma to add."}</p>
      {skills.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {skills.map((s, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(42,82,54,.2)", border: "1px solid rgba(74,144,96,.3)", borderRadius: 100, padding: "3px 10px 3px 12px", fontSize: 11, color: "#7dd4a0" }}>
              {s}
              <button type="button" onClick={() => onChange(skills.filter((_, j) => j !== i))} style={{ fontSize: 13, color: "rgba(125,212,160,.5)", background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 1 }}>×</button>
            </span>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <input type="text" value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey}
          placeholder={isMx ? "Ej. Photoshop, Figma..." : market === "us" ? "e.g. Figma, Leadership..." : "e.g. Figma, Bilingual..."}
          style={{ flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none" }} />
        <button type="button" onClick={add} disabled={!input.trim()}
          style={{ fontSize: 11, color: "rgba(255,255,255,.5)", background: "none", border: "1px solid rgba(255,255,255,.12)", borderRadius: 6, padding: "6px 12px", cursor: input.trim() ? "pointer" : "not-allowed", fontFamily: "inherit", opacity: input.trim() ? 1 : 0.4 }}>
          {isMx ? "+ Agregar" : "+ Add"}
        </button>
      </div>
    </div>
  );
}
function ExperienceSelector({ experiencias, onChange, market }: { experiencias: ExperienciaEntry[]; onChange: (exp: ExperienciaEntry[]) => void; market: Market }) {
  const isMx = market === "mx";
  const base: React.CSSProperties = { width: "100%", background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none" };
  const update = (i: number, field: keyof ExperienciaEntry, val: string) => onChange(experiencias.map((e, j) => j === i ? { ...e, [field]: val } : e));
  const [sampleJob, setSampleJob] = useState(() => {
    const list = market === "us" ? SAMPLES_US : market === "ca" ? SAMPLES_CA : SAMPLES_MX;
    return list[0].puesto;
  });
  useEffect(() => {
    const list = market === "us" ? SAMPLES_US : market === "ca" ? SAMPLES_CA : SAMPLES_MX;
    setSampleJob(list[Math.floor(Math.random() * list.length)].puesto);
  }, [market]);
  return (
    <div>
      {experiencias.map((exp, i) => (
        <div key={i} style={{ marginBottom: 14, padding: 14, background: "rgba(255,255,255,.025)", border: "1px solid rgba(255,255,255,.06)", borderRadius: 7 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 9, letterSpacing: "1.5px", textTransform: "uppercase", color: "rgba(255,255,255,.22)" }}>{isMx ? `Experiencia ${i + 1}` : `Experience ${i + 1}`}</span>
            {experiencias.length > 1 && <button type="button" onClick={() => onChange(experiencias.filter((_, j) => j !== i))} style={{ fontSize: 13, color: "rgba(255,255,255,.25)", background: "none", border: "none", cursor: "pointer", lineHeight: 1 }}>×</button>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Puesto" : market === "us" ? "Job Title" : "Position"}</label>
              <input type="text" value={exp.puesto} onChange={e => update(i, "puesto", e.target.value)} placeholder={sampleJob} style={base} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Empresa" : "Company"}</label>
              <input type="text" value={exp.empresa} onChange={e => update(i, "empresa", e.target.value)} placeholder="Agencia Creativa" style={base} />
            </div>
          </div>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Período" : "Period"}</label>
            <input type="text" value={exp.periodo} onChange={e => update(i, "periodo", e.target.value)} placeholder={isMx ? "Eje. Ene 2020 – Presente" : "e.g. Jan 2020 – Present"} style={base} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{market === "mx" ? "¿Qué hacías?" : market === "us" ? "Achievements (with numbers)" : "Work description"}</label>
            <textarea value={exp.descripcion} onChange={e => update(i, "descripcion", e.target.value)} rows={3}
              placeholder={market === "mx" ? "Ej. Diseñé identidades de marca, reduje tiempos en 30%..." : market === "us" ? "e.g. Led rebranding for 5 clients, increased engagement by 35%..." : "Ej. Diseñé materiales, lideré equipo de 3 personas..."}
              style={{ ...base, resize: "none" }} />
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...experiencias, { puesto: "", empresa: "", periodo: "", descripcion: "" }])}
        style={{ fontSize: 10, color: "rgba(255,255,255,.4)", background: "none", border: "1px dashed rgba(255,255,255,.1)", borderRadius: 6, padding: "6px 14px", cursor: "pointer", fontFamily: "inherit" }}>
        + {isMx ? "Agregar otra experiencia" : "Add another experience"}
      </button>
    </div>
  );
}
function EducacionSelector({ educacion, onChange, market }: { educacion: EducacionEntry[]; onChange: (edu: EducacionEntry[]) => void; market: Market }) {
  const isMx = market === "mx";
  const base: React.CSSProperties = { width: "100%", background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none" };
  const update = (i: number, field: keyof EducacionEntry, val: string) => onChange(educacion.map((e, j) => j === i ? { ...e, [field]: val } : e));
  return (
    <div>
      {educacion.map((edu, i) => (
        <div key={i} style={{ marginBottom: 12, padding: 14, background: "rgba(255,255,255,.025)", border: "1px solid rgba(255,255,255,.06)", borderRadius: 7 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 9, letterSpacing: "1.5px", textTransform: "uppercase", color: "rgba(255,255,255,.22)" }}>{isMx ? `Estudio ${i + 1}` : `Degree ${i + 1}`}</span>
            {educacion.length > 1 && <button type="button" onClick={() => onChange(educacion.filter((_, j) => j !== i))} style={{ fontSize: 13, color: "rgba(255,255,255,.25)", background: "none", border: "none", cursor: "pointer", lineHeight: 1 }}>×</button>}
          </div>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Carrera / Título" : market === "us" ? "Degree / Field of Study" : "Degree / Titre"}</label>
            <input type="text" value={edu.carrera} onChange={e => update(i, "carrera", e.target.value)} placeholder={isMx ? "Ej. Lic. en Diseño Gráfico" : "e.g. B.A. Graphic Design"} style={base} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Institución" : "Institution"}</label>
              <input type="text" value={edu.institucion} onChange={e => update(i, "institucion", e.target.value)} placeholder={isMx ? "Ej. Universidad de Guanajuato" : "e.g. University of Toronto"} style={base} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Año" : "Year"}</label>
              <input type="text" value={edu.anio} onChange={e => update(i, "anio", e.target.value)} placeholder="2020" style={{ ...base, width: 80 }} />
            </div>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...educacion, { carrera: "", institucion: "", anio: "" }])}
        style={{ fontSize: 10, color: "rgba(255,255,255,.4)", background: "none", border: "1px dashed rgba(255,255,255,.1)", borderRadius: 6, padding: "6px 14px", cursor: "pointer", fontFamily: "inherit" }}>
        + {isMx ? "Agregar otro estudio" : "Add another degree"}
      </button>
    </div>
  );
}
function SocialLinksSelector({ links, onChange, market }: { links: RedSocial[]; onChange: (links: RedSocial[]) => void; market: Market }) {
  const base: React.CSSProperties = { background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none", width: "100%" };
  const isMx = market === "mx";
  const update = (i: number, field: keyof RedSocial, val: string) => onChange(links.map((l, j) => j === i ? { ...l, [field]: val } : l));
  return (
    <div>
      {links.length === 0 && <p style={{ fontSize: 11, color: "rgba(255,255,255,.25)", marginBottom: 10, lineHeight: 1.5 }}>{isMx ? "Agrega tu LinkedIn, portafolio u otras redes." : "Add your LinkedIn, portfolio or other profiles."}</p>}
      {links.map((link, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 8, marginBottom: 8, alignItems: "center" }}>
          <select value={link.tipo} onChange={e => update(i, "tipo", e.target.value)} style={{ ...base, width: "auto", cursor: "pointer" }}>
            {SOCIAL_TYPES.map(t => <option key={t} value={t} style={{ background: "#1c1a16" }}>{t}</option>)}
          </select>
          <input type="text" value={link.url} onChange={e => update(i, "url", e.target.value)} placeholder={isMx ? "https://linkedin.com/in/tu-perfil" : "https://linkedin.com/in/your-profile"} style={base} />
          <button type="button" onClick={() => onChange(links.filter((_, j) => j !== i))} style={{ fontSize: 16, color: "rgba(255,255,255,.3)", background: "none", border: "none", cursor: "pointer", padding: "0 4px", lineHeight: 1 }}>×</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...links, { tipo: "LinkedIn", url: "" }])}
        style={{ fontSize: 10, color: "rgba(255,255,255,.4)", background: "none", border: "1px dashed rgba(255,255,255,.1)", borderRadius: 6, padding: "6px 14px", cursor: "pointer", fontFamily: "inherit" }}>
        {isMx ? "+ Agregar link" : market === "us" ? "+ Add link" : "+ Ajouter / Add link"}
      </button>
    </div>
  );
}
function LanguageSelector({ languages, onChange, market }: { languages: Array<{ language: string; level: string }>; onChange: (langs: Array<{ language: string; level: string }>) => void; market: Market }) {
  const isMx = market === "mx";
  const levels = isMx ? LEVELS_ES : LEVELS_EN;
  const base: React.CSSProperties = { background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none", width: "100%" };
  return (
    <div>
      {languages.map((l, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, marginBottom: 8, alignItems: "center" }}>
          <div>
            <input list={`lang-list-${i}`} placeholder={isMx ? "Ej. Inglés" : "e.g. French"} value={l.language}
              onChange={e => onChange(languages.map((x, j) => j === i ? { ...x, language: e.target.value } : x))} style={base} />
            <datalist id={`lang-list-${i}`}>{COMMON_LANGUAGES.map(lang => <option key={lang} value={lang} />)}</datalist>
          </div>
          <select value={l.level} onChange={e => onChange(languages.map((x, j) => j === i ? { ...x, level: e.target.value } : x))} style={{ ...base, cursor: "pointer" }}>
            {levels.map(lv => <option key={lv} value={lv} style={{ background: "#1c1a16" }}>{lv}</option>)}
          </select>
          <button type="button" onClick={() => onChange(languages.filter((_, j) => j !== i))} style={{ fontSize: 16, color: "rgba(255,255,255,.3)", background: "none", border: "none", cursor: "pointer", padding: "0 4px", lineHeight: 1 }}>×</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...languages, { language: "", level: levels[0] }])}
        style={{ fontSize: 10, color: "rgba(255,255,255,.4)", background: "none", border: "1px dashed rgba(255,255,255,.1)", borderRadius: 6, padding: "6px 12px", cursor: "pointer", fontFamily: "inherit" }}>
        + {isMx ? "Agregar idioma" : "Add language"}
      </button>
    </div>
  );
}
function CertificacionesSelector({ certificaciones, onChange, market }: { certificaciones: CertificacionEntry[]; onChange: (c: CertificacionEntry[]) => void; market: Market }) {
  const isMx = market === "mx";
  const base: React.CSSProperties = { width: "100%", background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)", borderRadius: 6, padding: "9px 12px", fontFamily: "inherit", fontSize: 12, color: "rgba(248,245,239,.9)", outline: "none" };
  const update = (i: number, field: keyof CertificacionEntry, val: string) => onChange(certificaciones.map((c, j) => j === i ? { ...c, [field]: val } : c));
  return (
    <div>
      {certificaciones.length === 0 && <p style={{ fontSize: 11, color: "rgba(255,255,255,.2)", marginBottom: 10 }}>{isMx ? "Aún no has agregado certificaciones." : "No certifications added yet."}</p>}
      {certificaciones.map((cert, i) => (
        <div key={i} style={{ marginBottom: 12, padding: 14, background: "rgba(255,255,255,.025)", border: "1px solid rgba(255,255,255,.06)", borderRadius: 7 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 9, letterSpacing: "1.5px", textTransform: "uppercase", color: "rgba(255,255,255,.22)" }}>{isMx ? `Certificación ${i + 1}` : `Certification ${i + 1}`}</span>
            <button type="button" onClick={() => onChange(certificaciones.filter((_, j) => j !== i))} style={{ fontSize: 13, color: "rgba(255,255,255,.25)", background: "none", border: "none", cursor: "pointer", lineHeight: 1 }}>×</button>
          </div>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Nombre de la certificación" : "Certification name"}</label>
            <input type="text" value={cert.nombre} onChange={e => update(i, "nombre", e.target.value)} placeholder={isMx ? "Ej. IRATA Nivel 1, PMP..." : "e.g. PMP, AWS Solutions Architect..."} style={base} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Institución emisora" : "Issuing organization"}</label>
              <input type="text" value={cert.institucion} onChange={e => update(i, "institucion", e.target.value)} placeholder={isMx ? "Ej. IRATA International, PMI..." : "e.g. PMI, AWS, Google..."} style={base} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,.35)", marginBottom: 5 }}>{isMx ? "Año" : "Year"}</label>
              <input type="text" value={cert.anio} onChange={e => update(i, "anio", e.target.value)} placeholder="2023" style={{ ...base, width: 80 }} />
            </div>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...certificaciones, { nombre: "", institucion: "", anio: "" }])}
        style={{ fontSize: 10, color: "rgba(255,255,255,.4)", background: "none", border: "1px dashed rgba(255,255,255,.1)", borderRadius: 6, padding: "6px 14px", cursor: "pointer", fontFamily: "inherit" }}>
        + {isMx ? "Agregar certificación" : "Add certification"}
      </button>
    </div>
  );
}
function ShareCard({ slug, market }: { slug: string; market: Market }) {
  const url = `https://resumika.com/cv/${slug}`;
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  function shareWhatsApp() {
    const text = market === "us" || market === "ca"
      ? `Check out my professional resume: ${url}`
      : `Mira mi CV profesional: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }
  return (
    <div style={{ marginTop: 10, background: "rgba(42,82,54,.12)", border: "1px solid rgba(74,144,96,.28)", borderRadius: 8, padding: "16px 18px" }}>
      <p style={{ fontSize: 10, color: "rgba(255,255,255,.35)", marginBottom: 8, letterSpacing: "0.5px", textTransform: "uppercase" }}>Comparte este link con reclutadores</p>
      <div style={{ fontFamily: "monospace", fontSize: 12, color: "#7dd4a0", marginBottom: 12, wordBreak: "break-all" }}>{url}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={copy} style={{ fontSize: 11, background: copied ? "rgba(74,148,98,.3)" : "rgba(255,255,255,.07)", color: copied ? "#7dd4a0" : "rgba(255,255,255,.6)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 5, padding: "7px 14px", cursor: "pointer", fontFamily: "inherit" }}>
          {copied ? "✓ Copiado" : "Copiar link"}
        </button>
        <button onClick={shareWhatsApp} style={{ fontSize: 11, background: "#25D366", color: "#fff", border: "none", borderRadius: 5, padding: "7px 14px", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 5 }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          WhatsApp
        </button>
        <a href={url} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#7dd4a0", border: "1px solid rgba(74,144,96,.35)", borderRadius: 5, padding: "7px 14px", textDecoration: "none", background: "rgba(42,82,54,.15)" }}>
          Abrir página →
        </a>
      </div>
    </div>
  );
}
function Spinner({ large }: { large?: boolean }) {
  const s = large ? 28 : 13;
  return <div style={{ width: s, height: s, borderRadius: "50%", border: "2px solid rgba(255,255,255,.15)", borderTopColor: "var(--green-mid)", animation: "spin .65s linear infinite", flexShrink: 0 }} />;
}
// Links an email to the anonymous session that made the free CV. Supabase
// emails a confirmation link; once clicked, the same user (and its CVs)
// becomes a permanent account. Nothing waits on that click.
async function saveAnonymousEmail(email: string, slug: string | null): Promise<{ ok: boolean; message?: string }> {
  const clean = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { ok: false, message: "Escribe un correo válido." };
  const redirect = `${window.location.origin}${slug ? `/crear?edit=${slug}` : "/crear"}`;
  const { error } = await supabase.auth.updateUser({ email: clean }, { emailRedirectTo: redirect });
  if (!error) { track("email_saved"); return { ok: true }; }
  if (/already|registered|exists/i.test(error.message)) {
    return { ok: false, message: "Ese correo ya tiene cuenta. Inicia sesión con él para guardar este CV ahí." };
  }
  return { ok: false, message: "No pudimos guardar tu correo ahora. Tu CV sigue aquí." };
}

function SaveCvCard({ slug, defaultEmail, onLogin }: { slug: string; defaultEmail?: string; onLogin: () => void }) {
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [state, setState] = useState<"idle" | "saving" | "sent">("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("saving"); setMsg(null);
    const r = await saveAnonymousEmail(email, slug);
    if (r.ok) setState("sent"); else { setState("idle"); setMsg(r.message ?? null); }
  };
  return (
    <div style={{ margin: "10px 0", padding: "20px 24px", background: "linear-gradient(135deg, var(--green-bg), #fff)", border: "1px solid rgba(45,90,61,.2)", borderRadius: 8 }}>
      <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: "var(--ink)", margin: 0 }}>
        {state === "sent" ? "Revisa tu correo" : "Guarda tu CV para editarlo después"}
      </p>
      {state === "sent" ? (
        <p style={{ fontSize: 13, color: "var(--body)", lineHeight: 1.6, marginTop: 6, marginBottom: 0 }}>
          Te mandamos un enlace a <strong>{email}</strong>. Al abrirlo, este CV queda guardado en tu cuenta. Mientras tanto, ya puedes descargarlo.
        </p>
      ) : (
        <form onSubmit={submit} style={{ marginTop: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@correo.com"
              style={{ flex: "1 1 200px", background: "#fff", border: "1px solid var(--border)", borderRadius: 7, padding: "10px 12px", fontSize: 13, fontFamily: "inherit", color: "var(--ink)" }} />
            <button type="submit" disabled={state === "saving"}
              style={{ background: "var(--green)", color: "#fff", border: "none", borderRadius: 7, padding: "10px 18px", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
              {state === "saving" ? "Guardando..." : "Guardar mi CV"}
            </button>
          </div>
          {msg && <p style={{ fontSize: 12, color: "#b45309", marginTop: 8, marginBottom: 0 }}>{msg}</p>}
          <p style={{ fontSize: 11, color: "var(--hint)", marginTop: 10, marginBottom: 0 }}>
            Sin contraseña por ahora · <button type="button" onClick={onLogin} style={{ background: "none", border: "none", padding: 0, color: "var(--body)", textDecoration: "underline", cursor: "pointer", fontSize: 11, fontFamily: "inherit" }}>Ya tengo cuenta</button>
          </p>
        </form>
      )}
    </div>
  );
}

function GeneratedResult({ text, market, slug, templateId, nombre, puesto, ciudad, email, photoUrl, userId, isAnonymous }: {
  text: string; market: Market; slug: string | null; templateId: TemplateId;
  nombre: string; puesto: string; ciudad?: string; email?: string; photoUrl?: string; userId?: string;
  isAnonymous?: boolean;
}) {
  const m = MARKETS.find(x => x.id === market)!;
  const [pdfLoading, setPdfLoading] = useState(false);
  // Anonymous users give an email once before the first download (no password,
  // no waiting on the confirmation email), so the CV can be saved later.
  const [askEmail, setAskEmail] = useState(false);
  const [emailGiven, setEmailGiven] = useState(false);
  const [gateEmail, setGateEmail] = useState(email ?? "");
  const [gateMsg, setGateMsg] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(text);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    setEditedText(text);
    setIsEditing(false);
  }, [text]);

  useEffect(() => {
    if (!userId || localStorage.getItem("resumika_reviewed")) return;
    const t = setTimeout(() => {
      setShowReview(true);
      localStorage.setItem("resumika_reviewed", "true");
    }, 3000);
    return () => clearTimeout(t);
  }, [userId]);

  const Preview = PREVIEW_TEMPLATES[templateId] ?? PREVIEW_TEMPLATES.clasico;
  const cvData: CVData = { nombre, puesto, ciudad, email, mercado: market, cv_text: editedText, photoUrl };
  const hasEdits = editedText !== text;

  const handleSave = async () => {
    if (!slug) return;
    if (!userId) { alert("Necesitas una cuenta para guardar cambios."); return; }
    setSaving(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("No autorizado");
      await saveCVText(slug, editedText, token);
      setSaved(true);
      setIsEditing(false);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      console.error(err);
      alert("Error al guardar. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedText(text);
    setIsEditing(false);
  };

  const downloadPdf = async () => {
    if (!slug) return;
    track("pdf_download");
    setPdfLoading(true); setPdfError(null);
    try {
      const res = await fetch("/api/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, template: templateId, photoUrl: photoUrl ?? undefined }) });
      if (!res.ok) throw new Error((await res.json()).error || "Error");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = `${slug}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch (e: unknown) { setPdfError(e instanceof Error ? e.message : "Error"); } finally { setPdfLoading(false); }
  };

  const handleDownload = async () => {
    if (!slug) return;
    if (isAnonymous && !emailGiven) { setAskEmail(true); return; }
    await downloadPdf();
  };

  const handleGateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateMsg(null);
    const r = await saveAnonymousEmail(gateEmail, slug);
    if (!r.ok && r.message === "Escribe un correo válido.") { setGateMsg(r.message); return; }
    // Already-registered or temporary errors never block the download.
    if (!r.ok && r.message) setGateMsg(r.message);
    setEmailGiven(true);
    setAskEmail(false);
    await downloadPdf();
  };


  return (
    <>
    <div style={{ background: "var(--paper)", borderRadius: 8, overflow: "hidden", border: "1px solid var(--border)", boxShadow: "0 20px 56px rgba(0,0,0,.5)" }}>

      {/* ── Toolbar — solo visible en modo edición ── */}
      {isEditing && (
        <div style={{ background: "var(--warm)", padding: "10px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 11, color: "var(--body)", fontWeight: 500 }}>✏ Editando CV</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={handleSave} disabled={saving}
              style={{ background: "var(--green)", color: "#fff", border: "none", borderRadius: 4, padding: "4px 12px", fontSize: 10, fontFamily: "inherit", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
              {saving ? "Guardando..." : "✓ Guardar cambios"}
            </button>
            <button onClick={handleCancel}
              style={{ background: "none", border: "1px solid var(--border)", borderRadius: 4, padding: "4px 10px", fontSize: 10, color: "var(--muted)", fontFamily: "inherit", cursor: "pointer" }}>
              ✕ Cancelar
            </button>
          </div>
        </div>
      )}
      {!isEditing && (
        <div style={{ background: "var(--warm)", padding: "10px 16px", borderBottom: "1px solid var(--border)" }}>
          <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 500 }}>✦ CV listo para {m.flag} {m.label}</span>
        </div>
      )}

      {/* ── Body — template preview or textarea ── */}
      {isEditing ? (
        <div style={{ padding: 16 }}>
          <textarea
            value={editedText}
            onChange={e => setEditedText(e.target.value)}
            style={{
              width: "100%", minHeight: 480, resize: "vertical",
              background: "var(--paper)", border: "1px solid var(--border)",
              borderRadius: 6, padding: 16, fontFamily: "inherit",
              fontSize: 12, color: "var(--body)", lineHeight: 1.7, outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
      ) : (
        <div style={{ overflowX: "auto", overflowY: "visible" }}>
          <div style={{ minWidth: 680 }}>
            <Preview data={cvData} />
          </div>
        </div>
      )}

      {/* ── Saved / edits indicator ── */}
      {(saved || (hasEdits && !isEditing)) && (
        <div style={{ padding: "6px 16px", display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)", flexShrink: 0 }} />
          <span style={{ fontSize: 10, color: "var(--green)" }}>
            {saved ? "✓ Cambios guardados" : "● Tienes cambios sin guardar"}
          </span>
        </div>
      )}

      {/* ── Actions ── */}
      {!isEditing && (
        <div style={{ padding: "16px", background: "var(--warm)", borderTop: "1px solid var(--border)" }}>
          {askEmail && (
            <form onSubmit={handleGateSubmit} style={{ marginBottom: 14, padding: 14, background: "var(--paper)", border: "1px solid rgba(42,82,54,.3)", borderRadius: 10 }}>
              <p style={{ fontSize: 13, color: "var(--ink)", fontWeight: 500, margin: "0 0 4px" }}>¿A qué correo te mandamos tu CV?</p>
              <p style={{ fontSize: 11, color: "var(--muted)", margin: "0 0 10px" }}>Así lo guardas y lo puedes editar después. La descarga empieza de inmediato.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input type="email" required value={gateEmail} onChange={e => setGateEmail(e.target.value)} placeholder="tu@correo.com"
                  style={{ flex: "1 1 200px", background: "#fff", border: "1px solid var(--border)", borderRadius: 7, padding: "10px 12px", fontSize: 13, fontFamily: "inherit", color: "var(--ink)" }} />
                <button type="submit" disabled={pdfLoading}
                  style={{ background: "var(--surface-dark)", color: "#fff", border: "none", borderRadius: 7, padding: "10px 18px", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
                  {pdfLoading ? "Generando..." : "Descargar PDF"}
                </button>
              </div>
              {gateMsg && <p style={{ fontSize: 12, color: "#b45309", marginTop: 8, marginBottom: 0 }}>{gateMsg}</p>}
            </form>
          )}
          {!askEmail && gateMsg && <p style={{ fontSize: 12, color: "#b45309", margin: "0 0 10px" }}>{gateMsg}</p>}
          <p style={{ fontSize: 9, letterSpacing: "2px", textTransform: "uppercase", color: "var(--hint)", marginBottom: 12, fontWeight: 600 }}>¿Qué quieres hacer?</p>
          <div className="actions-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <button onClick={handleDownload} disabled={pdfLoading || !slug}
              style={{ background: "var(--surface-dark)", color: "#fff", border: "none", borderRadius: 10, padding: "14px 12px", cursor: pdfLoading || !slug ? "not-allowed" : "pointer", opacity: pdfLoading || !slug ? 0.6 : 1, fontFamily: "inherit", textAlign: "left", display: "flex", flexDirection: "column", gap: 8, transition: "opacity .15s" }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(74,144,96,.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>
                {pdfLoading ? "⏳" : "⬇"}
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3, color: "#fff" }}>{pdfLoading ? "Generando..." : "Descargar PDF"}</div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,.45)", lineHeight: 1.5 }}>Listo para enviar a reclutadores</div>
              </div>
            </button>
            <button onClick={() => setIsEditing(true)}
              style={{ background: "var(--paper)", color: "var(--ink)", border: "1px solid var(--border)", borderRadius: 10, padding: "14px 12px", cursor: "pointer", fontFamily: "inherit", textAlign: "left", display: "flex", flexDirection: "column", gap: 8, transition: "border-color .15s" }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(42,82,54,.4)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--green-bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>✏</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 3 }}>Editar texto</div>
                <div style={{ fontSize: 10, color: "var(--muted)", lineHeight: 1.5 }}>Ajusta palabras o frases directamente</div>
              </div>
            </button>
            <button onClick={() => { if (slug) window.location.href = `/crear?edit=${slug}`; }}
              style={{ background: "var(--paper)", color: "var(--ink)", border: "1px solid var(--border)", borderRadius: 10, padding: "14px 12px", cursor: "pointer", fontFamily: "inherit", textAlign: "left", display: "flex", flexDirection: "column", gap: 8, transition: "border-color .15s" }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(42,82,54,.4)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--green-bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>↺</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 3 }}>Editar formulario</div>
                <div style={{ fontSize: 10, color: "var(--muted)", lineHeight: 1.5 }}>Cambia datos y regenera con IA</div>
              </div>
            </button>
          </div>
          {pdfError && (
            <p style={{ fontSize: 11, color: "#b91c1c", background: "#fef2f2", marginTop: 10, padding: "6px 10px", borderRadius: 5, border: "1px solid #fecaca" }}>{pdfError}</p>
          )}
        </div>
      )}
    </div>
    {showReview && userId && (
      <ReviewModal
        nombre={nombre}
        puesto={puesto}
        mercado={market}
        onClose={() => setShowReview(false)}
      />
    )}
    </>
  );
}
