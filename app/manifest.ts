import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Cuponera de Parejas',
    short_name: 'Cuponera',
    description: 'Regalá y canjeá cupones compartidos con tu pareja.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#e11d48',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}