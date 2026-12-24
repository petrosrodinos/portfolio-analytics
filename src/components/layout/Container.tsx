import { cn } from '@/lib/utils';

/** Max 1240px content width with responsive gutters (DESIGN.md → Layout). */
export function Container({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8', className)} {...props} />;
}

/** A full-width band with a top rule, a title that states its point and an optional note. */
export function Section({
  title,
  description,
  children,
  className,
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn('border-t py-10 sm:py-12', className)}>
      <Container>
        {title && <h2 className="text-3xl sm:text-[34px]">{title}</h2>}
        {description && <p className="mt-2 max-w-[70ch] text-[15px] text-muted-foreground">{description}</p>}
        <div className={cn(title || description ? 'mt-6' : '')}>{children}</div>
      </Container>
    </section>
  );
}
