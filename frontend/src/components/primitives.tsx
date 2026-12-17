import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'wouter';
import { ArrowUpRight, Check, CircleAlert, Loader2, RefreshCw } from 'lucide-react';

export function Button({ children, className = '', variant = 'solid', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'solid' | 'quiet' | 'outline' | 'danger' }) {
  const styles = {
    solid: 'bg-primary text-primary-foreground hover:translate-y-[-1px] hover:shadow-[0_6px_18px_hsl(var(--primary)/.15)]',
    quiet: 'bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground',
    outline: 'border border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted',
    danger: 'border border-destructive/30 bg-destructive/5 text-destructive hover:bg-destructive/10',
  }[variant];
  return <button className={`inline-flex items-center justify-center gap-2 rounded-[9px] px-3.5 py-2 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`} {...props}>{children}</button>;
}

export function Card({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`rounded-[14px] border border-card-border bg-card shadow-[0_1px_0_hsl(var(--foreground)/.02)] ${className}`}>{children}</section>;
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'good' | 'warn' | 'danger' }) {
  const styles = {
    neutral: 'bg-muted text-muted-foreground',
    accent: 'bg-accent text-accent-foreground',
    good: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    warn: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
    danger: 'bg-destructive/10 text-destructive',
  }[tone];
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[.08em] ${styles}`}>{children}</span>;
}

export function ProviderMark({ provider, size = 'md' }: { provider: 'gmail' | 'outlook'; size?: 'sm' | 'md' | 'lg' }) {
  const label = provider === 'gmail' ? 'G' : 'O';
  return <span className={`grid shrink-0 place-items-center rounded-[7px] bg-primary font-display font-bold text-accent ${size === 'sm' ? 'size-6 text-[11px]' : size === 'lg' ? 'size-12 text-lg' : 'size-8 text-sm'}`}>{label}</span>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow && <p className="mb-2 font-mono text-[10px] uppercase tracking-[.18em] text-muted-foreground">{eyebrow}</p>}
      <h1 className="font-display text-3xl font-bold tracking-[-.04em] text-foreground sm:text-[38px]">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>;
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: typeof CircleAlert; title: string; text: string; action?: ReactNode }) {
  return <div className="rounded-[14px] border border-dashed border-border bg-card/50 px-6 py-14 text-center">
    <span className="mx-auto mb-4 grid size-11 place-items-center rounded-full bg-muted text-muted-foreground"><Icon size={19} /></span>
    <h3 className="font-display text-lg font-bold">{title}</h3>
    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>;
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton-line rounded-md ${className}`} />;
}

export function LoadingPanel() {
  return <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>;
}

export function ErrorPanel({ onRetry }: { onRetry?: () => void }) {
  return <div className="rounded-[14px] border border-destructive/25 bg-destructive/5 p-6 text-center">
    <CircleAlert className="mx-auto mb-3 text-destructive" size={22} />
    <p className="font-semibold">We couldn’t reach your inboxes.</p>
    <p className="mt-1 text-sm text-muted-foreground">Demo Mode is available while your workspace reconnects.</p>
    {onRetry && <Button variant="outline" className="mt-4" onClick={onRetry}><RefreshCw size={14} /> Try again</Button>}
  </div>;
}

export function DemoBanner() {
  return <div className="flex items-center justify-between gap-3 border-b border-accent/30 bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground sm:px-8">
    <span><span className="mr-2 rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">Demo Mode</span> Showing a private preview with sample inbox activity.</span>
    <Link href="/accounts" className="hidden items-center gap-1 underline-offset-4 hover:underline sm:inline-flex">Connect an inbox <ArrowUpRight size={13} /></Link>
  </div>;
}

export function SyncDot({ healthy = true }: { healthy?: boolean }) {
  return <span className={`relative inline-flex size-2 rounded-full ${healthy ? 'bg-emerald-500' : 'bg-amber-500'}`}><span className={`absolute inset-[-3px] animate-ping rounded-full opacity-30 ${healthy ? 'bg-emerald-500' : 'bg-amber-500'}`} /></span>;
}

export function SaveState({ saving = false }: { saving?: boolean }) {
  return <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">{saving ? <Loader2 className="animate-spin" size={13} /> : <Check size={13} className="text-emerald-600" />}{saving ? 'Saving' : 'All changes saved'}</span>;
}