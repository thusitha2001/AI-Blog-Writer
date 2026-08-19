import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  FileText,
  Library,
  Menu,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useGenerateBlogOutline } from '@workspace/api-client-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

type Persona = {
  id: string;
  name: string;
  role: string;
  description: string;
};

type Brief = {
  primaryKeyword: string;
  secondaryKeywords: string;
  title: string;
  audience: string;
  website: string;
  language: string;
  readingLevel: string;
  tones: string[];
  contentType: string;
  brandName: string;
  wordCount: string;
  personaId: string;
};

const defaultBrief: Brief = {
  primaryKeyword: '',
  secondaryKeywords: '',
  title: '',
  audience: '',
  website: '',
  language: 'English',
  readingLevel: 'Clear and accessible',
  tones: ['Thoughtful'],
  contentType: 'How-to guide',
  brandName: '',
  wordCount: '1200',
  personaId: '',
};

const defaultPersonas: Persona[] = [
  {
    id: 'field-notes',
    name: 'The Field Notes Editor',
    role: 'Patient observer with a decade in independent publishing',
    description:
      'Looks for the human detail inside a big idea. Writes with quiet authority, making complex things feel like a conversation over a well-made table.',
  },
  {
    id: 'friendly-strategist',
    name: 'The Friendly Strategist',
    role: 'Practical brand thinker and generous teacher',
    description:
      'Starts with the reader’s real problem, then builds a clear path forward. Uses vivid examples, short paragraphs, and a warm, candid point of view.',
  },
];

const toneOptions = ['Thoughtful', 'Conversational', 'Precise', 'Playful', 'Provocative', 'Warm'];

function readStored<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label className="text-sm font-semibold tracking-[-0.01em] text-foreground">
          {label} {required ? <span className="text-[#b35c46]">*</span> : null}
        </label>
        {hint ? <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
      {error ? <p className="text-xs font-medium text-[#b35c46]" data-testid={`error-${label.toLowerCase().replaceAll(' ', '-')}`}>{error}</p> : null}
    </div>
  );
}

function SectionHeading({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#b35c46]" data-testid={`text-section-${number}`}>
        {number}
      </span>
      <div>
        <h2 className="font-serif text-[26px] leading-none tracking-[-0.02em] text-foreground">{title}</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function PersonaDialog({
  open,
  onOpenChange,
  persona,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  persona: Persona | null;
  onSave: (persona: Persona) => void;
}) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(persona?.name ?? '');
      setRole(persona?.role ?? '');
      setDescription(persona?.description ?? '');
      setError('');
    }
  }, [open, persona]);

  const submit = () => {
    if (!name.trim() || !role.trim() || !description.trim()) {
      setError('Give this persona a name, a point of view, and a writing description.');
      return;
    }
    onSave({
      id: persona?.id ?? `persona-${Date.now()}`,
      name: name.trim(),
      role: role.trim(),
      description: description.trim(),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-[#d8c9b2] bg-[#fbf7ef] p-0 sm:max-w-[610px]">
        <DialogHeader className="border-b border-[#e5d9c6] bg-[#f2e8d5] px-6 py-6 pr-12">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#1d3d43] text-[#f2c16b]">
            <Pencil className="h-4 w-4" />
          </div>
          <DialogTitle className="font-serif text-3xl font-normal text-[#1d3d43]">
            {persona ? 'Refine a persona' : 'Make a new persona'}
          </DialogTitle>
          <DialogDescription className="max-w-md text-sm leading-6 text-[#557075]">
            Give your brief a consistent mind to write from. You can change this voice any time.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 px-6 py-6">
          <Field label="Persona name" hint="Required" required>
            <Input data-testid="input-persona-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. The Curious Archivist" className="h-11 border-[#d8c9b2] bg-[#fffdf8]" />
          </Field>
          <Field label="Role / experience" hint="One line" required>
            <Input data-testid="input-persona-role" value={role} onChange={(event) => setRole(event.target.value)} placeholder="e.g. Cultural researcher, 8 years in the field" className="h-11 border-[#d8c9b2] bg-[#fffdf8]" />
          </Field>
          <Field label="How do they think and write?" hint="Required" required>
            <Textarea data-testid="input-persona-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe their instincts, rhythm, what they notice, and what they never do..." className="min-h-[130px] resize-y border-[#d8c9b2] bg-[#fffdf8] leading-6" />
          </Field>
          {error ? <p className="rounded-lg border border-[#e8b7a8] bg-[#fae8e2] px-3 py-2 text-xs font-medium text-[#9b4938]" data-testid="error-persona-form">{error}</p> : null}
        </div>
        <DialogFooter className="border-t border-[#e5d9c6] px-6 py-4">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid="button-cancel-persona">Cancel</Button>
          <Button type="button" onClick={submit} className="bg-[#1d3d43] text-[#fffaf0] hover:bg-[#284f55]" data-testid="button-save-persona">
            <Check className="h-4 w-4" /> {persona ? 'Save changes' : 'Add persona'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeletePersonaDialog({
  persona,
  onOpenChange,
  onDelete,
}: {
  persona: Persona | null;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
}) {
  return (
    <Dialog open={Boolean(persona)} onOpenChange={onOpenChange}>
      <DialogContent className="border-[#d8c9b2] bg-[#fbf7ef] sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl font-normal text-[#1d3d43]">Remove this voice?</DialogTitle>
          <DialogDescription className="pt-2 leading-6">
            {persona ? <><span className="font-semibold text-foreground">{persona.name}</span> will be removed from your persona library. Your brief will be left untouched.</> : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-3">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid="button-cancel-delete">Keep persona</Button>
          <Button type="button" variant="destructive" onClick={onDelete} data-testid="button-confirm-delete"><Trash2 className="h-4 w-4" /> Remove</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Home() {
  const [brief, setBrief] = useState<Brief>(() => readStored('blog-writer-brief', defaultBrief));
  const [personas, setPersonas] = useState<Persona[]>(() => readStored('blog-writer-personas', defaultPersonas));
  const [personaDialogOpen, setPersonaDialogOpen] = useState(false);
  const [editingPersona, setEditingPersona] = useState<Persona | null>(null);
  const [deletingPersona, setDeletingPersona] = useState<Persona | null>(null);
  const [showNextStep, setShowNextStep] = useState(false);
  const [outline, setOutline] = useState<string | null>(null);
  const [outlineModel, setOutlineModel] = useState('');
  const [generationError, setGenerationError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const outlineMutation = useGenerateBlogOutline({
    mutation: {
      onSuccess: (result) => {
        setOutline(result.outline);
        setOutlineModel(result.model);
        setGenerationError('');
      },
      onError: (error) => {
        setGenerationError(error instanceof Error ? error.message : 'Unable to generate an outline right now.');
      },
    },
  });

  useEffect(() => {
    window.localStorage.setItem('blog-writer-brief', JSON.stringify(brief));
  }, [brief]);

  useEffect(() => {
    window.localStorage.setItem('blog-writer-personas', JSON.stringify(personas));
  }, [personas]);

  const selectedPersona = useMemo(
    () => personas.find((persona) => persona.id === brief.personaId),
    [personas, brief.personaId],
  );

  const updateBrief = <K extends keyof Brief>(key: K, value: Brief[K]) => {
    setBrief((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: '' }));
  };

  const savePersona = (persona: Persona) => {
    setPersonas((current) => {
      const exists = current.some((item) => item.id === persona.id);
      return exists ? current.map((item) => item.id === persona.id ? persona : item) : [...current, persona];
    });
    updateBrief('personaId', persona.id);
  };

  const confirmDelete = () => {
    if (!deletingPersona) return;
    setPersonas((current) => current.filter((persona) => persona.id !== deletingPersona.id));
    if (brief.personaId === deletingPersona.id) updateBrief('personaId', '');
    setDeletingPersona(null);
  };

  const validateAndContinue = () => {
    const nextErrors: Record<string, string> = {};
    if (!brief.primaryKeyword.trim()) nextErrors.primaryKeyword = 'A primary keyword gives the brief its center.';
    if (!brief.title.trim()) nextErrors.title = 'Add a working title to give the piece a direction.';
    if (!brief.audience.trim()) nextErrors.audience = 'Name the person this piece is for.';
    if (Number(brief.wordCount) < 300 || Number(brief.wordCount) > 10000) nextErrors.wordCount = 'Choose a word count between 300 and 10,000.';
    if (brief.tones.length === 0) nextErrors.tones = 'Choose at least one writing tone.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setGenerationError('');
      setOutline(null);
      setShowNextStep(true);
    }
  };

  const generateOutline = () => {
    outlineMutation.mutate({
      data: {
        primaryKeyword: brief.primaryKeyword.trim(),
        secondaryKeywords: brief.secondaryKeywords.trim(),
        title: brief.title.trim(),
        audience: brief.audience.trim(),
        website: brief.website.trim(),
        language: brief.language,
        readingLevel: brief.readingLevel,
        tones: brief.tones,
        contentType: brief.contentType,
        brandName: brief.brandName.trim(),
        wordCount: brief.wordCount,
        persona: selectedPersona
          ? `${selectedPersona.name} — ${selectedPersona.role}. ${selectedPersona.description}`
          : null,
      },
    });
  };

  const completion = [
    brief.primaryKeyword,
    brief.title,
    brief.audience,
    brief.personaId,
    brief.brandName,
  ].filter(Boolean).length;

  return (
    <div className="grain min-h-[100dvh] bg-background text-foreground">
      <div className="flex min-h-[100dvh]">
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[254px] flex-col bg-[#1d3d43] text-[#fffaf0] transition-transform duration-300 md:static md:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between border-b border-[#426168] px-6 py-6">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#f2c16b] text-[#1d3d43]">
                <BookOpen className="h-[18px] w-[18px]" />
                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#c8785b]" />
              </div>
              <div>
                <p className="font-serif text-[23px] leading-none">morrow</p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-[#afc0bc]">writing studio</p>
              </div>
            </div>
            <button type="button" className="rounded-md p-1 text-[#afc0bc] md:hidden" onClick={() => setMobileNavOpen(false)} data-testid="button-close-navigation"><X className="h-5 w-5" /></button>
          </div>
          <div className="px-4 py-7">
            <p className="px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#89a9a4]">Workspace</p>
            <nav className="mt-3 space-y-1" aria-label="Workspace navigation">
              <button type="button" className="flex w-full items-center gap-3 rounded-lg bg-[#355b61] px-3 py-3 text-left text-sm font-semibold text-[#fffaf0]" data-testid="button-nav-new-brief"><FileText className="h-4 w-4 text-[#f2c16b]" /> New brief</button>
              <button type="button" className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-[#b4c5c0] transition-colors hover:bg-[#294d53] hover:text-[#fffaf0]" data-testid="button-nav-personas" onClick={() => document.getElementById('persona-library')?.scrollIntoView({ behavior: 'smooth' })}><Library className="h-4 w-4" /> Persona library</button>
            </nav>
          </div>
          <div className="mt-auto border-t border-[#426168] px-7 py-6">
            <p className="font-serif text-xl italic text-[#dbe5df]">Good writing<br />starts before the first line.</p>
            <div className="mt-5 flex items-center gap-2 text-[11px] text-[#89a9a4]"><span className="h-2 w-2 rounded-full bg-[#91bd8c]" /> Saved locally on this device</div>
          </div>
        </aside>

        {mobileNavOpen ? <button type="button" aria-label="Close navigation" className="fixed inset-0 z-30 bg-[#15343a]/30 md:hidden" onClick={() => setMobileNavOpen(false)} data-testid="button-navigation-backdrop" /> : null}

        <main className="min-w-0 flex-1">
          <header className="flex h-[72px] items-center justify-between border-b border-border/80 px-5 sm:px-8 lg:px-12">
            <div className="flex items-center gap-3">
              <button type="button" className="rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden" onClick={() => setMobileNavOpen(true)} data-testid="button-open-navigation"><Menu className="h-5 w-5" /></button>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Brief /</span>
              <span className="text-sm font-medium text-foreground">Untitled article</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="hidden items-center gap-2 sm:flex"><Save className="h-3.5 w-3.5 text-[#5f9d87]" /> Autosaved</span>
              <span className="h-4 w-px bg-border" />
              <button type="button" className="flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors hover:bg-muted" data-testid="button-help"><CircleHelp className="h-4 w-4" /> <span className="hidden sm:inline">Guide</span></button>
            </div>
          </header>

          <div className="mx-auto max-w-[1320px] px-5 pb-16 pt-9 sm:px-8 lg:px-12 lg:pt-14">
            <div className="studio-rise flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
              <div className="max-w-[710px]">
                <p className="mb-4 font-mono text-[10px] font-medium uppercase tracking-[0.25em] text-[#b35c46]">The starting point</p>
                <h1 className="font-serif text-[clamp(3.25rem,7vw,6.2rem)] leading-[0.88] tracking-[-0.045em] text-[#1d3d43]">Give the idea<br /><em>a point of view.</em></h1>
                <p className="mt-6 max-w-[560px] text-base leading-7 text-[#5a7070]">A clear brief and a considered voice make room for the good stuff. Set the scene before we shape the story.</p>
              </div>
              <div className="w-full max-w-[220px] lg:pb-1">
                <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-muted-foreground"><span>Brief readiness</span><span className="font-mono text-[#b35c46]" data-testid="text-brief-readiness">{completion} / 5</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#e4d9c6]"><div className="h-full rounded-full bg-[#b35c46] transition-all duration-500" style={{ width: `${Math.max(8, completion * 20)}%` }} /></div>
              </div>
            </div>

            <div className="mt-12 flex items-center gap-0 border-b border-border pb-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1d3d43]"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1d3d43] font-mono text-[10px] text-[#f2c16b]">01</span> Brief</div>
              <div className="mx-3 h-px w-10 bg-border sm:mx-5 sm:w-16" />
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><span className="flex h-6 w-6 items-center justify-center rounded-full border border-border font-mono text-[10px]">02</span> Voice</div>
              <div className="mx-3 h-px w-10 bg-border sm:mx-5 sm:w-16" />
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><span className="flex h-6 w-6 items-center justify-center rounded-full border border-border font-mono text-[10px]">03</span> Outline</div>
              <span className="ml-auto hidden font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground sm:block">Stage one of three</span>
            </div>

            <div className="mt-9 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_355px]">
              <div className="space-y-7">
                <section className="studio-rise rounded-2xl border border-[#ded2bf] bg-[#fbf7ef] p-6 shadow-[0_18px_45px_-30px_rgba(29,61,67,.35)] sm:p-9" style={{ animationDelay: '80ms' }}>
                  <SectionHeading number="01" title="The core idea" description="Start with the bones of the piece. You can keep these rough; clarity beats cleverness here." />
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Primary keyword" hint="Required" required error={errors.primaryKeyword}>
                      <Input data-testid="input-primary-keyword" value={brief.primaryKeyword} onChange={(event) => updateBrief('primaryKeyword', event.target.value)} placeholder="e.g. mindful productivity" className="h-11 border-[#d8c9b2] bg-[#fffdf8]" />
                    </Field>
                    <Field label="Secondary keywords" hint="Optional">
                      <Input data-testid="input-secondary-keywords" value={brief.secondaryKeywords} onChange={(event) => updateBrief('secondaryKeywords', event.target.value)} placeholder="Focus, deep work, energy" className="h-11 border-[#d8c9b2] bg-[#fffdf8]" />
                      <p className="text-xs text-muted-foreground">Separate phrases with commas.</p>
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Working title" hint="Required" required error={errors.title}>
                        <Input data-testid="input-title" value={brief.title} onChange={(event) => updateBrief('title', event.target.value)} placeholder="A title can be provisional. It just needs to point somewhere." className="h-12 border-[#d8c9b2] bg-[#fffdf8] font-serif text-lg placeholder:font-sans placeholder:text-sm" />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Who is this for?" hint="Required" required error={errors.audience}>
                        <Textarea data-testid="input-audience" value={brief.audience} onChange={(event) => updateBrief('audience', event.target.value)} placeholder="Describe the reader as a person, not a demographic. What are they trying to do, feel, or understand?" className="min-h-[94px] resize-y border-[#d8c9b2] bg-[#fffdf8] leading-6" />
                      </Field>
                    </div>
                    <div className="sm:col-span-2">
                      <Field label="Reference website" hint="Optional">
                        <Input data-testid="input-website" type="url" value={brief.website} onChange={(event) => updateBrief('website', event.target.value)} placeholder="https://yourwebsite.com" className="h-11 border-[#d8c9b2] bg-[#fffdf8]" />
                        <p className="text-xs text-muted-foreground">Add a website to help ground the brand, audience, and point of view.</p>
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="studio-rise rounded-2xl border border-[#ded2bf] bg-[#fbf7ef] p-6 shadow-[0_18px_45px_-30px_rgba(29,61,67,.35)] sm:p-9" style={{ animationDelay: '150ms' }}>
                  <SectionHeading number="02" title="The shape & sound" description="Give the draft a useful container, then choose the qualities you want to hear in every paragraph." />
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Content type">
                      <Select value={brief.contentType} onValueChange={(value) => updateBrief('contentType', value)}>
                        <SelectTrigger data-testid="select-content-type" className="h-11 border-[#d8c9b2] bg-[#fffdf8]"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="How-to guide">How-to guide</SelectItem><SelectItem value="Explainer">Explainer</SelectItem><SelectItem value="Opinion piece">Opinion piece</SelectItem><SelectItem value="Listicle">Listicle</SelectItem><SelectItem value="Case study">Case study</SelectItem></SelectContent>
                      </Select>
                    </Field>
                    <Field label="Reading level">
                      <Select value={brief.readingLevel} onValueChange={(value) => updateBrief('readingLevel', value)}>
                        <SelectTrigger data-testid="select-reading-level" className="h-11 border-[#d8c9b2] bg-[#fffdf8]"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="Clear and accessible">Clear and accessible</SelectItem><SelectItem value="Informed and nuanced">Informed and nuanced</SelectItem><SelectItem value="Expert and technical">Expert and technical</SelectItem></SelectContent>
                      </Select>
                    </Field>
                    <Field label="Language">
                      <Select value={brief.language} onValueChange={(value) => updateBrief('language', value)}>
                        <SelectTrigger data-testid="select-language" className="h-11 border-[#d8c9b2] bg-[#fffdf8]"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="English">English</SelectItem><SelectItem value="Spanish">Spanish</SelectItem><SelectItem value="French">French</SelectItem><SelectItem value="German">German</SelectItem></SelectContent>
                      </Select>
                    </Field>
                    <Field label="Target word count" hint="300–10,000" error={errors.wordCount}>
                      <div className="relative"><Input data-testid="input-word-count" type="number" min="300" max="10000" value={brief.wordCount} onChange={(event) => updateBrief('wordCount', event.target.value)} className="h-11 border-[#d8c9b2] bg-[#fffdf8] pr-16" /><span className="pointer-events-none absolute right-3 top-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">words</span></div>
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="Writing tones" hint="Choose one or more">
                        <div className="flex flex-wrap gap-2" data-testid="group-writing-tones">
                          {toneOptions.map((tone) => {
                            const active = brief.tones.includes(tone);
                            return <button type="button" key={tone} onClick={() => updateBrief('tones', active ? brief.tones.filter((item) => item !== tone) : [...brief.tones, tone])} className={`rounded-full border px-4 py-2 text-sm transition-all duration-200 ${active ? 'border-[#1d3d43] bg-[#1d3d43] text-[#fffaf0] shadow-sm' : 'border-[#d8c9b2] bg-[#fffdf8] text-[#5a7070] hover:-translate-y-0.5 hover:border-[#9eb0aa]'}`} data-testid={`button-tone-${tone.toLowerCase()}`}>{active ? <Check className="mr-1.5 inline h-3.5 w-3.5" /> : null}{tone}</button>;
                          })}
                        </div>
                        {brief.tones.length === 0 ? <p className="mt-2 text-xs text-[#b35c46]" data-testid="error-writing-tones">{errors.tones ?? 'Choose at least one quality for the voice.'}</p> : null}
                      </Field>
                    </div>
                    <Field label="Brand or publication" hint="Optional">
                      <Input data-testid="input-brand-name" value={brief.brandName} onChange={(event) => updateBrief('brandName', event.target.value)} placeholder="e.g. Fieldwork Journal" className="h-11 border-[#d8c9b2] bg-[#fffdf8]" />
                    </Field>
                  </div>
                </section>

                <div className="flex flex-col items-start justify-between gap-4 border-t border-border pt-7 sm:flex-row sm:items-center">
                  <p className="max-w-sm text-xs leading-5 text-muted-foreground"><span className="font-semibold text-foreground">Your brief stays yours.</span> It is saved to this browser and is ready whenever you return.</p>
                  <Button type="button" size="lg" onClick={validateAndContinue} className="group h-12 w-full rounded-xl bg-[#b35c46] px-6 text-[#fffaf0] shadow-[0_9px_20px_-12px_rgba(179,92,70,.8)] hover:bg-[#984b39] sm:w-auto" data-testid="button-continue-outline">
                    Continue to outline <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" />
                  </Button>
                </div>
              </div>

              <aside id="persona-library" className="studio-rise sticky top-6 rounded-2xl border border-[#d5d6c4] bg-[#e8eee4] p-6 shadow-[0_18px_45px_-30px_rgba(29,61,67,.35)]" style={{ animationDelay: '220ms' }}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#5b7f72]">Your voices</p>
                    <h2 className="font-serif text-[30px] leading-none tracking-[-0.02em] text-[#1d3d43]">Persona library</h2>
                  </div>
                  <div className="studio-drift flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#b5c5b0] bg-[#f5f3e9] text-[#b35c46]"><Sparkles className="h-4 w-4" /></div>
                </div>
                <p className="mt-4 text-sm leading-6 text-[#557075]">A persona is more than a tone. It is a lens for choosing what matters.</p>
                <Button type="button" variant="outline" onClick={() => { setEditingPersona(null); setPersonaDialogOpen(true); }} className="mt-5 h-10 w-full justify-start border-[#afc2b1] bg-[#f5f3e9] text-[#1d3d43] hover:bg-[#fffaf0]" data-testid="button-create-persona"><Plus className="h-4 w-4" /> Create a persona</Button>
                <div className="mt-6 space-y-3">
                  {personas.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#afc2b1] bg-[#f5f3e9]/60 px-4 py-6 text-center" data-testid="empty-persona-library">
                      <Library className="mx-auto h-5 w-5 text-[#78988e]" />
                      <p className="mt-3 font-serif text-lg text-[#1d3d43]">A quiet shelf</p>
                      <p className="mt-1 text-xs leading-5 text-[#557075]">Create a voice to make this brief feel like someone.</p>
                    </div>
                  ) : personas.map((persona) => {
                    const selected = persona.id === brief.personaId;
                    return <div key={persona.id} className={`group relative rounded-xl border p-4 transition-all duration-200 ${selected ? 'border-[#1d3d43] bg-[#f5f3e9] shadow-sm' : 'border-[#c3d0c0] bg-[#f0f2e7]/65 hover:-translate-y-0.5 hover:border-[#92aaa0]'}`} data-testid={`card-persona-${persona.id}`}>
                      <button type="button" onClick={() => updateBrief('personaId', selected ? '' : persona.id)} className="w-full pr-12 text-left" data-testid={`button-select-persona-${persona.id}`}>
                        <div className="flex items-center gap-2.5">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-full font-serif text-lg ${selected ? 'bg-[#1d3d43] text-[#f2c16b]' : 'bg-[#d2dfd1] text-[#376168]'}`}>{persona.name.charAt(0)}</span>
                          <span className="min-w-0"><span className="block truncate text-sm font-semibold text-[#1d3d43]">{persona.name}</span><span className="mt-0.5 block truncate text-[11px] text-[#668078]">{persona.role}</span></span>
                        </div>
                        <p className="mt-3 line-clamp-3 text-xs leading-5 text-[#557075]">{persona.description}</p>
                        {selected ? <span className="mt-3 inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#b35c46]"><Check className="h-3 w-3" /> Selected for this brief</span> : null}
                      </button>
                      <div className="absolute right-3 top-3 flex gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                        <button type="button" className="rounded-md p-1.5 text-[#668078] hover:bg-[#dce7db] hover:text-[#1d3d43]" onClick={() => { setEditingPersona(persona); setPersonaDialogOpen(true); }} aria-label={`Edit ${persona.name}`} data-testid={`button-edit-persona-${persona.id}`}><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" className="rounded-md p-1.5 text-[#668078] hover:bg-[#fae8e2] hover:text-[#9b4938]" onClick={() => setDeletingPersona(persona)} aria-label={`Delete ${persona.name}`} data-testid={`button-delete-persona-${persona.id}`}><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>;
                  })}
                </div>
                {selectedPersona ? <div className="mt-5 border-t border-[#c3d0c0] pt-4"><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#668078]">Writing from</p><p className="mt-1 text-sm font-semibold text-[#1d3d43]" data-testid="text-selected-persona">{selectedPersona.name}</p></div> : <p className="mt-5 flex items-center gap-2 border-t border-[#c3d0c0] pt-4 text-xs text-[#668078]"><ChevronDown className="h-3.5 w-3.5" /> Select a voice, or let the brief lead.</p>}
              </aside>
            </div>
          </div>
        </main>
      </div>

      <PersonaDialog open={personaDialogOpen} onOpenChange={setPersonaDialogOpen} persona={editingPersona} onSave={savePersona} />
      <DeletePersonaDialog persona={deletingPersona} onOpenChange={(open) => { if (!open) setDeletingPersona(null); }} onDelete={confirmDelete} />
      <Dialog open={showNextStep} onOpenChange={setShowNextStep}>
        <DialogContent className="max-h-[85vh] overflow-y-auto border-[#d8c9b2] bg-[#fbf7ef] sm:max-w-[620px]">
          <DialogHeader>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#f2e8d5] text-[#b35c46]"><ArrowRight className="h-5 w-5" /></div>
            <DialogTitle className="font-serif text-3xl font-normal text-[#1d3d43]">{outline ? 'Your outline is ready.' : 'The brief is ready.'}</DialogTitle>
            <DialogDescription className="pt-2 leading-6">{outline ? `Generated with ${outlineModel}. Review the structure before moving on to the full draft.` : 'Generate a reviewable outline from this brief with Meta Llama, or return to make changes.'}</DialogDescription>
          </DialogHeader>
          <div className="my-3 rounded-xl border border-[#e5d9c6] bg-[#f2e8d5]/60 p-4 text-sm text-[#557075]">
            <div className="flex items-center justify-between"><span>Working title</span><span className="max-w-[240px] truncate font-semibold text-[#1d3d43]">{brief.title}</span></div>
            <div className="mt-2 flex items-center justify-between"><span>Voice</span><span className="font-semibold text-[#1d3d43]">{selectedPersona?.name ?? 'Brief-led'}</span></div>
          </div>
          {generationError ? <p className="rounded-lg border border-[#e1b3a5] bg-[#fae8e2] px-3 py-2 text-sm leading-5 text-[#8f4335]" data-testid="error-outline-generation">{generationError}</p> : null}
          {outline ? <div className="rounded-xl border border-[#d5d6c4] bg-[#e8eee4] p-4"><p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#668078]">Reviewable outline</p><div className="whitespace-pre-wrap text-sm leading-6 text-[#1d3d43]" data-testid="text-generated-outline">{outline}</div></div> : null}
          <DialogFooter className="gap-2 sm:justify-between">
            <Button type="button" variant="ghost" onClick={() => setShowNextStep(false)} data-testid="button-close-next-step">Back to brief</Button>
            {!outline ? <Button type="button" onClick={generateOutline} disabled={outlineMutation.isPending} className="bg-[#b35c46] text-[#fffaf0] hover:bg-[#984b39]" data-testid="button-generate-outline">{outlineMutation.isPending ? 'Shaping the outline…' : 'Generate outline'}</Button> : <Button type="button" onClick={() => setShowNextStep(false)} className="bg-[#1d3d43] text-[#fffaf0] hover:bg-[#284f55]" data-testid="button-continue-from-outline">Keep this outline</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;