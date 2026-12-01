import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PublicLinktreeView from '@/components/PublicLinktreeView';
import { resolveLinktreeForStoreAsync } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const resolved = await resolveLinktreeForStoreAsync(params.slug);
  if (!resolved) {
    return {
      title: 'Linktree não encontrado | SpotQR Pro',
    };
  }
  const { linktree } = resolved;
  return {
    title: `${linktree.displayName} | Links Oficiais`,
    description:
      linktree.bio ||
      `Acesse o catálogo digital e os canais oficiais de ${linktree.displayName}.`,
  };
}

export default async function BioLinktreePage({
  params,
}: {
  params: { slug: string };
}) {
  const resolved = await resolveLinktreeForStoreAsync(params.slug);
  if (!resolved) {
    notFound();
  }

  return (
    <PublicLinktreeView
      config={resolved.linktree}
      isPro={resolved.isPro}
    />
  );
}
