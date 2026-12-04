import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClientUser } from '@/lib/client-auth';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import {
  recordLinktreeEventAsync,
  resolveLinktreeForStoreAsync,
  saveLinktreeForStoreAsync,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = String(searchParams.get('slug') || '').trim();
  if (!slug) {
    return NextResponse.json(
      { error: 'Identificador da loja é obrigatório.' },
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

  return NextResponse.json(
    {
      success: true,
      linktree: resolved.linktree,
      storeSlug: resolved.storeSlug,
      bioSlug: resolved.bioSlug,
      storeMode: resolved.storeMode,
      storeTitle: resolved.storeTitle,
      isPro: resolved.isPro,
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
    const action = String(body.action || 'save');
    const slug = String(body.slug || body.storeSlug || '').trim();

    if (!slug) {
      return NextResponse.json(
        { error: 'Identificador da loja é obrigatório.' },
        { status: 400 }
      );
    }

    if (action === 'track') {
      const event =
        body.event === 'primary_click' || body.event === 'custom_click'
          ? body.event
          : 'view';
      const linkId = typeof body.linkId === 'string' ? body.linkId : undefined;
      await recordLinktreeEventAsync(slug, event, linkId);
      return NextResponse.json({ success: true });
    }

    const clientUser = getAuthenticatedClientUser(request);
    const isAdmin = isAdminRequestAuthenticated(request);

    const result = await saveLinktreeForStoreAsync({
      rawSlug: slug,
      incoming: body.config || body,
      user: clientUser,
      isAdmin,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Não foi possível salvar o Linktree.' },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json({
      success: true,
      linktree: result.linktree,
    });
  } catch (err) {
    console.error('Error in POST /api/linktree:', err);
    return NextResponse.json(
      { error: 'Erro interno ao salvar Linktree.' },
      { status: 500 }
    );
  }
}
