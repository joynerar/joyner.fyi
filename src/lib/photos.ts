export type Photo = {
  id: string;
  alt: string;
  credit?: { label: string; url: string };
  variants: { src: string; width: number; height: number }[];
};

export type Album = {
  slug: string;
  title: string;
  description: string;
  placeholder?: boolean;
  photos: Photo[];
};

export const albums = Object.values(
  import.meta.glob<Album>('../data/albums/*.json', { eager: true, import: 'default' }),
);

export const featuredAlbum = albums.find(({ slug }) => slug === 'high-country') ?? albums[0];
