import galleryNatureAlpine from '../assets/images/gallery_nature_alpine_1798252506184.jpg';
import galleryNatureWaterfall from '../assets/images/gallery_nature_waterfall_1798252507715.jpg';
import galleryNatureAurora from '../assets/images/gallery_nature_aurora_1798724281584.jpg';
import galleryNatureCanyon from '../assets/images/gallery_nature_canyon_1798724281409.jpg';
import galleryTechnoKing from '../assets/images/gallery_techno_king_1798252508230.jpg';
import galleryTechnoMonument from '../assets/images/gallery_techno_monument_1798252507886.jpg';
import galleryTechnoBanner from '../assets/images/gallery_techno_banner_1798724304653.jpg';
import galleryMcCherryVillage from '../assets/images/gallery_mc_cherry_village_1798252509607.jpg';
import galleryMcSunsetIsle from '../assets/images/gallery_mc_sunset_isle_1798252509384.jpg';
import galleryMcEndCitadel from '../assets/images/gallery_mc_end_citadel_1798724281694.jpg';
import galleryMcNetherBastion from '../assets/images/gallery_mc_nether_bastion_1798724282659.jpg';
import galleryMcOceanTemple from '../assets/images/gallery_mc_ocean_temple_1798724283915.jpg';
import galleryArchMarblePalace from '../assets/images/gallery_arch_marble_palace_1798724304544.jpg';
import galleryArchToriiPond from '../assets/images/gallery_arch_torii_pond_1798724304023.jpg';
import galleryFantasyJadeDragon from '../assets/images/gallery_fantasy_jade_dragon_1798724305472.jpg';
import galleryFantasyCrystalCavern from '../assets/images/gallery_fantasy_crystal_cavern_1798724304436.jpg';
import {
  GALLERY_ITEMS_META,
  type GalleryAssetKey,
  type GalleryItemMeta,
} from './galleryData';
import { bufferToDataUrl, SAMPLE_TEMPLATES } from './samples';
import type { RawImageBuffer } from './voxelizer';

export interface ResolvedGalleryItem extends GalleryItemMeta {
  imageUrl: string;
  sampleBuffer?: RawImageBuffer;
}

const PHOTO_ASSET_URLS: Partial<Record<GalleryAssetKey, string>> = {
  nature_alpine: galleryNatureAlpine,
  nature_waterfall: galleryNatureWaterfall,
  nature_aurora: galleryNatureAurora,
  nature_canyon: galleryNatureCanyon,
  techno_king: galleryTechnoKing,
  techno_monument: galleryTechnoMonument,
  techno_banner: galleryTechnoBanner,
  mc_cherry_village: galleryMcCherryVillage,
  mc_sunset_isle: galleryMcSunsetIsle,
  mc_end_citadel: galleryMcEndCitadel,
  mc_nether_bastion: galleryMcNetherBastion,
  mc_ocean_temple: galleryMcOceanTemple,
  arch_marble_palace: galleryArchMarblePalace,
  arch_torii_pond: galleryArchToriiPond,
  fantasy_jade_dragon: galleryFantasyJadeDragon,
  fantasy_crystal_cavern: galleryFantasyCrystalCavern,
};

const SAMPLE_KEY_TO_ID: Partial<Record<GalleryAssetKey, string>> = {
  tpl_castle_crest: 'castle_crest',
  tpl_alpine_peak: 'alpine_peak',
  tpl_emerald_face: 'emerald_face',
};

let cachedItems: ResolvedGalleryItem[] | null = null;

export function getResolvedGalleryItems(): ResolvedGalleryItem[] {
  if (cachedItems) return cachedItems;

  const sampleMap = new Map(SAMPLE_TEMPLATES.map((tpl) => [tpl.id, tpl]));

  cachedItems = GALLERY_ITEMS_META.map((meta) => {
    const photoUrl = PHOTO_ASSET_URLS[meta.assetKey];
    if (photoUrl) {
      return { ...meta, imageUrl: photoUrl };
    }
    const sampleId = SAMPLE_KEY_TO_ID[meta.assetKey];
    const tpl = sampleId ? sampleMap.get(sampleId) : undefined;
    if (tpl) {
      const sampleBuffer = tpl.render();
      const imageUrl =
        typeof document !== 'undefined'
          ? bufferToDataUrl(sampleBuffer, tpl.id === 'emerald_face' ? 8 : 4)
          : '';
      return { ...meta, imageUrl, sampleBuffer };
    }
    return { ...meta, imageUrl: '' };
  });

  return cachedItems;
}

/** Decode any bundled same-origin gallery photo into a RawImageBuffer for voxelization. */
export async function loadGalleryItemAsBuffer(item: ResolvedGalleryItem): Promise<{
  buffer: RawImageBuffer;
  dataUrl: string;
  originalWidth: number;
  originalHeight: number;
}> {
  if (item.sampleBuffer) {
    return {
      buffer: item.sampleBuffer,
      dataUrl: item.imageUrl,
      originalWidth: item.sampleBuffer.width,
      originalHeight: item.sampleBuffer.height,
    };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Unable to load "${item.title}" from the gallery.`));
    el.src = item.imageUrl;
  });

  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas context.');
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);

  return {
    buffer: { width: w, height: h, data: imgData.data },
    dataUrl: item.imageUrl,
    originalWidth: img.naturalWidth || img.width,
    originalHeight: img.naturalHeight || img.height,
  };
}
