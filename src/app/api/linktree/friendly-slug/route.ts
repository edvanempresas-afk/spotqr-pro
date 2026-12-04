import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClientUser } from '@/lib/client-auth';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import {
  isLinktreeBioSlugAvailableAsync,
  resolveLinktreeForStoreAsync,
  updateLinktreeFriendlySlugAsync,
} from '@/lib/db';
import { isDeveloperPortfolioSlug } from '@/lib/linktree';
import { generateLinktreeBioSlugSuggestions } from '@/lib/slugs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = String(searchParams.get('slug') || '').trim();
  const candidate = String(searchParams.get('candidate') || '').trim();
  const titleOverride = String(searchParams.get('title') || '').trim();

  if (!slug) {
    return NextResponse.json(
      { error: 'Identificador do Linktree é obrigatório.' },
      { status: 400 }
    );
  }

  const resolved = await resolveLinktreeForStoreAsync(slug);
  if (!resolved) {
    return NextResponse.json(
      { error: 'Linktree ou loja não encontrada.' },
      { status: 404 }
    );
  }

  const currentBioSlug = resolved.bioSlug || resolved.linktree.slug || resolved.storeSlug;
  const isPortfolio = isDeveloperPortfolioSlug(
    resolved.storeSlug,
    currentBioSlug
  );

  // Build candidate checks in parallel for clean suggestions
  const precheckMap = new Map<string, boolean>();
  const rawPool = generateLinktreeBioSlugSuggestions({
    displayName: titleOverride || resolved.linktree.displayName,
    currentBioSlug,
    isPortfolio,
    developerName: titleOverride || resolved.linktree.displayName,
    isAvailable: () => true,
  });

  for (const s of rawPool) {
    const res = await isLinktreeBioSlugAvailableAsync(s, resolved.storeSlug);
    precheckMap.set(s, res.available);
  }

  const suggestions = rawPool
    .filter((s) => precheckMap.get(s))
    .slice(0, 3);

  const check = candidate
    ? await isLinktreeBioSlugAvailableAsync(candidate, resolved.storeSlug)
    : null;

  return NextResponse.json(
    {
      backingSlug: resolved.storeSlug,
      currentBioSlug,
      suggestions,
      check,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const currentSlug = String(
      body.currentSlug || body.slug || ''
    ).trim();
    const newBioSlug = String(
      body.newBioSlug || body.newSlug || ''
    ).trim();

    if (!currentSlug || !newBioSlug) {
      return NextResponse.json(
        { error: 'Informe o Linktree atual e o novo endereço amigável.' },
        { status: 400 }
      );
    }

    const clientUser = getAuthenticatedClientUser(request);
    const isAdmin = isAdminRequestAuthenticated(request);

    const result = await updateLinktreeFriendlySlugAsync({
      rawSlug: currentSlug,
      newBioSlug,
      user: clientUser,
      isAdmin,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Não foi possível atualizar o link amigável.' },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json({
      success: true,
      bioSlug: result.bioSlug,
      linktree: result.linktree,
    });
  } catch (err) {
    console.error('Error in POST /api/linktree/friendly-slug:', err);
    return NextResponse.json(
      { error: 'Erro interno ao atualizar o link amigável do Linktree.' },
      { status: 500 }
    );
  }
}
