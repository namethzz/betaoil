// Optional local artwork supplied by the project team. Do not use third-party shop images.
const files = import.meta.glob('./assets/beta-oil-front.webp', { eager: true, query: '?url', import: 'default' });
export const frontArtwork = files['./assets/beta-oil-front.webp'] || null;
