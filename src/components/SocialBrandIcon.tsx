import React from 'react';
import { Globe, Mail, MapPin } from 'lucide-react';
import type { LinktreeSocialNetwork } from '@/lib/types';

interface SocialBrandIconProps {
  network: LinktreeSocialNetwork;
  className?: string;
}

/**
 * Ícones SVG autênticos das principais redes sociais e marketplaces
 * usados no Linktree PRO do lojista.
 */
export function SocialBrandIcon({
  network,
  className = 'w-5 h-5',
}: SocialBrandIconProps) {
  switch (network) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="igGrad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="40%" stopColor="#DD2A7B" />
              <stop offset="75%" stopColor="#8134AF" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#igGrad)" />
          <circle cx="12" cy="12" r="4.2" stroke="white" strokeWidth="1.9" />
          <circle cx="17.3" cy="6.7" r="1.25" fill="white" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#25D366" />
          <path
            d="M16.9 14.3c-.27-.14-1.6-.79-1.85-.88-.25-.09-.43-.14-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.14-1.15-.42-2.19-1.35-.81-.72-1.35-1.61-1.51-1.88-.16-.27-.02-.42.12-.55.12-.12.27-.32.41-.48.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.14-.61-1.47-.84-2.02-.22-.53-.45-.46-.61-.47h-.52c-.18 0-.48.07-.73.34-.25.27-.95.93-.95 2.27 0 1.34.97 2.63 1.11 2.81.14.18 1.91 2.92 4.63 4.09.65.28 1.15.45 1.54.57.65.21 1.24.18 1.71.11.52-.08 1.6-.65 1.83-1.29.23-.63.23-1.18.16-1.29-.07-.11-.25-.18-.52-.32z"
            fill="white"
          />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#0F172A" />
          <path
            d="M14.9 6.2c.68.93 1.72 1.53 2.9 1.62v2.26a5.4 5.4 0 01-2.9-.86v4.6a4.5 4.5 0 11-3.9-4.46v2.32a2.24 2.24 0 101.66 2.16V6.2h2.24z"
            fill="#25F4EE"
            transform="translate(-0.45,-0.35)"
          />
          <path
            d="M14.9 6.2c.68.93 1.72 1.53 2.9 1.62v2.26a5.4 5.4 0 01-2.9-.86v4.6a4.5 4.5 0 11-3.9-4.46v2.32a2.24 2.24 0 101.66 2.16V6.2h2.24z"
            fill="#FE2C55"
            transform="translate(0.45,0.35)"
          />
          <path
            d="M14.9 6.2c.68.93 1.72 1.53 2.9 1.62v2.26a5.4 5.4 0 01-2.9-.86v4.6a4.5 4.5 0 11-3.9-4.46v2.32a2.24 2.24 0 101.66 2.16V6.2h2.24z"
            fill="white"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="4.5" fill="#FF0000" />
          <path d="M10 9l5.5 3-5.5 3V9z" fill="white" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#1877F2" />
          <path
            d="M13.5 19.8v-6.9h2.3l.35-2.7H13.5V8.48c0-.78.22-1.31 1.34-1.31h1.43V4.75c-.25-.03-1.1-.1-2.08-.1-2.06 0-3.47 1.26-3.47 3.57v1.98H8.4v2.7h2.32v6.9h2.78z"
            fill="white"
          />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#18181B" />
          <path
            d="M15.4 11.4c-.16-.08-.34-.15-.52-.21-.31-2.08-1.58-3.28-3.65-3.29-1.26 0-2.32.51-2.96 1.44l1.3.9c.4-.57 1.02-.84 1.66-.84.93 0 1.68.42 1.98 1.24-.58-.1-1.2-.12-1.86-.05-1.78.18-2.92 1.23-2.82 2.66.08 1.25 1.07 2.13 2.48 2.18 1.13.04 2.02-.4 2.58-1.14.37.27.64.62.78 1.06.25.79.13 1.75-.34 2.48-.68 1.06-1.92 1.63-3.46 1.59-2.29-.06-3.79-1.46-3.83-4.15-.04-2.66 1.46-4.24 3.83-4.3 1.25-.03 2.27.32 3.01.99l1.08-1.15C14.7 7.12 13.34 6.62 11.73 6.66c-3.29.08-5.41 2.34-5.36 5.86.05 3.6 2.19 5.69 5.42 5.77 2.09.05 3.84-.8 4.82-2.34.72-1.14.92-2.59.54-3.82-.3-.96-.94-1.7-1.75-2.13z"
            fill="white"
          />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#09090B" />
          <path
            d="M15.8 6h2.2l-4.8 5.49L18.85 18h-4.43l-3.47-4.53L6.98 18H4.78l5.13-5.86L4.5 6h4.54l3.13 4.14L15.8 6zm-.77 10.68h1.22L8.35 7.25H7.04l7.99 9.43z"
            fill="white"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#26A5E4" />
          <path
            d="M17.3 7.6l-2.05 9.65c-.15.68-.56.85-1.13.53l-3.12-2.3-1.5 1.45c-.17.17-.31.31-.63.31l.22-3.17 5.78-5.22c.25-.22-.05-.35-.39-.13l-7.14 4.5-3.08-.96c-.67-.21-.68-.67.14-.99l12.03-4.64c.56-.2 1.04.14.87.98z"
            fill="white"
          />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#0A66C2" />
          <path
            d="M8.1 17.5H5.7v-7.6h2.4v7.6zM6.9 8.85a1.4 1.4 0 110-2.8 1.4 1.4 0 010 2.8zM18.3 17.5h-2.4v-3.7c0-.88-.02-2.02-1.23-2.02-1.23 0-1.42.96-1.42 1.95v3.77h-2.4v-7.6h2.3v1.04h.03c.32-.6 1.1-1.24 2.27-1.24 2.43 0 2.85 1.6 2.85 3.68v4.12z"
            fill="white"
          />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#E60023" />
          <path
            d="M12.2 6.2c-3.3 0-5.1 2.2-5.1 4.6 0 1.1.6 2.5 1.6 2.9.15.06.23-.04.26-.16l.22-.9c.02-.1 0-.18-.07-.27-.33-.4-.6-.96-.6-1.56 0-1.6 1.2-3.1 3.25-3.1 1.75 0 2.95 1.1 2.95 2.75 0 1.85-.95 3.15-2.18 3.15-.68 0-1.18-.56-1.02-1.25.2-.82.58-1.7.58-2.3 0-.53-.28-.97-.87-.97-.69 0-1.24.71-1.24 1.67 0 .61.21 1.02.21 1.02l-.83 3.5c-.22.92-.05 2.08.02 2.44.04.14.18.18.25.07.12-.16 1.25-1.55 1.56-2.75l.48-1.8c.26.49 1.02.9 1.82.9 2.39 0 4.08-2.19 4.08-4.91 0-2.61-2.16-4.5-4.74-4.5z"
            fill="white"
          />
        </svg>
      );
    case 'ifood':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#EA1D2C" />
          <text x="12" y="14.5" textAnchor="middle" fill="white" fontSize="8" fontWeight="900" fontFamily="sans-serif">
            iFood
          </text>
          <path d="M8.5 16.5c2 1.2 5 1.2 7 0" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'shopee':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="6" fill="#EE4D2D" />
          <path
            d="M9 8a3 3 0 016 0h1.8l.7 9.5A1.5 1.5 0 0116 19H8a1.5 1.5 0 01-1.5-1.5L7.2 8H9zm1.5 0h3a1.5 1.5 0 00-3 0z"
            stroke="white"
            strokeWidth="1.5"
            fill="none"
          />
          <text x="12" y="16" textAnchor="middle" fill="white" fontSize="6.8" fontWeight="900" fontFamily="sans-serif">
            S
          </text>
        </svg>
      );
    case 'mercadolivre':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#FFE600" />
          <path
            d="M7.5 12.2c1.4-1.5 3-2.2 4.5-2.2s3.1.7 4.5 2.2M8.8 14c1 .8 2.1 1.2 3.2 1.2s2.2-.4 3.2-1.2"
            stroke="#2D3277"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#1DB954" />
          <path
            d="M7.5 9.8c3.2-.9 6.8-.6 9.6.9M8.3 12.8c2.6-.7 5.5-.5 7.8.8M9 15.6c2-.5 4.2-.3 6 .6"
            stroke="white"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#18181B" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 5.4a6.75 6.75 0 00-2.13 13.15c.34.06.46-.15.46-.33v-1.15c-1.88.41-2.28-.91-2.28-.91-.31-.78-.75-.99-.75-.99-.62-.42.05-.41.05-.41.68.05 1.04.7 1.04.7.6 1.04 1.59.74 1.98.57.06-.44.24-.74.43-.91-1.5-.17-3.08-.75-3.08-3.35 0-.74.26-1.34.7-1.82-.07-.17-.3-.86.07-1.8 0 0 .57-.18 1.86.7a6.4 6.4 0 013.38 0c1.29-.88 1.86-.7 1.86-.7.37.94.14 1.63.07 1.8.43.48.7 1.08.7 1.82 0 2.6-1.59 3.18-3.1 3.34.25.21.46.63.46 1.27v1.89c0 .18.12.4.47.33A6.75 6.75 0 0012 5.4z"
            fill="white"
          />
        </svg>
      );
    case 'maps':
      return (
        <span className={`inline-flex items-center justify-center rounded-lg bg-emerald-500 text-white p-1 ${className}`}>
          <MapPin className="w-full h-full" />
        </span>
      );
    case 'email':
      return (
        <span className={`inline-flex items-center justify-center rounded-lg bg-sky-500 text-white p-1 ${className}`}>
          <Mail className="w-full h-full" />
        </span>
      );
    default:
      return (
        <span className={`inline-flex items-center justify-center rounded-lg bg-teal-500 text-white p-1 ${className}`}>
          <Globe className="w-full h-full" />
        </span>
      );
  }
}
