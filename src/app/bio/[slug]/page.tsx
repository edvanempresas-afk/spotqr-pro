import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import PublicLinktreeView from '@/components/PublicLinktreeView';
import LinktreeSyncRecovery from '@/components/LinktreeSyncRecovery';
import {
  isCloudPersistenceConfigured,
  resolveLinktreeForStoreAsync,
} from '@/lib/db';
import { normalizeFriendlySlug } from '@/lib/slugs';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  noStore();
  const resolved = await resolveLinktreeForStoreAsync(params.slug);
  if (!resolved) {
    return {
      title: 'Linktree não encontrado | SpotQR Pro',
    };
  }
  const { linktree, bioSlug, storeSlug } = resolved;
  const canonicalSlug = bioSlug || linktree.slug || storeSlug;
  const canonicalUrl = `https://www.spotqr.com.br/bio/${encodeURIComponent(
    canonicalSlug
  )}`;
  const versionTag =
    (linktree.updatedAt || '').replace(/[^0-9a-zA-Z]/g, '').slice(-12) || 'v1';
  const ogImageUrl = `https://www.spotqr.com.br/api/linktree-og/${encodeURIComponent(
    storeSlug
  )}?v=${versionTag}`;
  const displayName = linktree.displayName || resolved.storeTitle;
  const description =
    linktree.bio ||
    `Acesse o catálogo digital e os canais oficiais de ${displayName}.`;

  return {
    title: `${displayName} | Links Oficiais`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: displayName,
      description,
      url: canonicalUrl,
      siteName: displayName,
      type: 'website',
      locale: 'pt_BR',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `Miniatura do Linktree de ${displayName}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: displayName,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function BioLinktreePage({
  params,
}: {
  params: { slug: string };
}) {
  noStore();
  let resolved = await resolveLinktreeForStoreAsync(params.slug);
  if (!resolved) {
    notFound();
  }

  if (
    isCloudPersistenceConfigured() &&
    !resolved.cloudSyncOk &&
    !resolved.foundInStorage
  ) {
    await new Promise((r) => setTimeout(r, 450));
    const retried = await resolveLinktreeForStoreAsync(params.slug);
    if (retried) resolved = retried;
  }

  if (
    isCloudPersistenceConfigured() &&
    !resolved.cloudSyncOk &&
    !resolved.foundInStorage
  ) {
    return <LinktreeSyncRecovery slug={params.slug} />;
  }

  const canonicalSlug = (
    resolved.bioSlug ||
    resolved.linktree.slug ||
    resolved.storeSlug
  ).toLowerCase();
  const requestedNorm = (
    normalizeFriendlySlug(params.slug) || params.slug
  ).toLowerCase();
  if (canonicalSlug && requestedNorm !== canonicalSlug) {
    redirect(`/bio/${encodeURIComponent(canonicalSlug)}`);
  }

  return (
    <PublicLinktreeView
      config={resolved.linktree}
      isPro={resolved.isPro}
    />
  );
}
