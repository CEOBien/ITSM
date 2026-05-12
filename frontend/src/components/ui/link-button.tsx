import Link from 'next/link';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import type { VariantProps } from 'class-variance-authority';

type LinkButtonProps = React.ComponentPropsWithoutRef<typeof Link> &
  VariantProps<typeof buttonVariants> & {
    className?: string;
  };

/**
 * LinkButton — Next.js Link styled as a Button
 * Dung thay cho <Button asChild><Link ...></Button> khi shadcn khong ho tro asChild
 */
export function LinkButton({ href, variant, size, className, children, ...props }: LinkButtonProps) {
  return (
    <Link
      href={href}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </Link>
  );
}
