import { useRef } from 'react';
import { FileSpreadsheetIcon, Loader2Icon, LockIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Container, Section } from '@/components/layout/Container';
import { ACCEPT } from '@/lib/files';
import { PARSERS } from '@/parsers';
import { PLATFORMS } from '@/parsers/platforms';

export function UploadScreen({ onFiles, busy }: { onFiles: (f: FileList) => void; busy: boolean }) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <Container className="grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
        <div>
          <h1 className="text-5xl sm:text-6xl">See what your investing really earned, and what it cost</h1>
          <p className="mt-5 max-w-[60ch] text-lg">
            Upload the exports from your broker. Every deposit, withdrawal, trade, dividend and fee is added up, converted to euros and turned into your
            real gain or loss.
          </p>
          <p className="mt-4 flex items-start gap-2 text-[15px] text-muted-foreground">
            <LockIcon className="mt-0.5 size-4 shrink-0" />
            Files are read in this browser and never uploaded anywhere. They stay on this device until you remove them.
          </p>
        </div>

        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="group flex min-h-72 flex-col justify-center gap-3 rounded-xl bg-primary p-8 text-left text-primary-foreground outline-none transition-transform hover:scale-[1.01] focus-visible:ring-4 focus-visible:ring-ring/50 disabled:opacity-80"
        >
          {busy ? <Loader2Icon className="size-9 animate-spin" /> : <FileSpreadsheetIcon className="size-9" />}
          <span className="font-heading text-4xl font-extrabold leading-none sm:text-5xl">{busy ? 'Reading your files…' : 'Drop your export files here'}</span>
          <span className="text-[15px] opacity-90">or click to choose them. Excel and CSV, several at once.</span>
        </button>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            if (e.target.files) onFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </Container>

      <Section title="Which files to upload" description="Each platform has its own exports. Upload all of them; overlapping files are fine.">
        <div className="grid gap-8 md:grid-cols-2">
          {Object.entries(PLATFORMS).map(([id, p]) => {
            const parsers = PARSERS.filter((x) => x.platform === id);
            return (
              <div key={id} className="border-t-[3px] border-foreground pt-4">
                <h3 className="flex items-center gap-2 text-2xl">
                  {p.name}
                  {!p.ready && <Badge variant="secondary">coming soon</Badge>}
                </h3>
                {parsers.length ? (
                  <ul className="mt-3 space-y-3 text-[15px]">
                    {parsers.map((x) => (
                      <li key={x.id}>
                        <span className="font-semibold">{x.label}:</span> {x.howTo}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[15px] text-muted-foreground">Support for this platform's exports is planned.</p>
                )}
              </div>
            );
          })}
        </div>
      </Section>
    </>
  );
}
