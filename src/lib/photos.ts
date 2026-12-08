export type Photo = {
  id: string;
  alt: string;
  credit?: { label: string; url: string };
  variants: { src: string; width: number; height: number }[];
};

type PhotoBatch = {
  slug: string;
  placeholder?: boolean;
  photos: Photo[];
};

const batches = Object.values(
  import.meta.glob<PhotoBatch>('../data/photos/*.json', { eager: true, import: 'default' }),
).sort((a, b) => a.slug.localeCompare(b.slug));

const publishedBatches = batches.filter(({ placeholder }) => !placeholder);
export const photos = (publishedBatches.length ? publishedBatches : batches).flatMap((batch) => batch.photos);
export const showingSamples = photos.length > 0 && publishedBatches.length === 0;
