import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { useTheme, type Theme } from '@/hooks/useTheme';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const ORDER = ['system', 'light', 'dark'] as const;
const META = {
  system: { icon: MonitorIcon, label: 'Theme: follows your system' },
  light: { icon: SunIcon, label: 'Theme: light' },
  dark: { icon: MoonIcon, label: 'Theme: dark' },
};

/** Cycles system → light → dark. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { icon: Icon, label } = META[theme];
  const next: Theme = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" className="size-11 text-ink-foreground hover:bg-white/10 hover:text-ink-foreground" aria-label={label} onClick={() => setTheme(next)}>
          <Icon className="size-5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
