import type { ChakraAssets } from './chakraSystem';
import { renderChakraAssets } from './chakraRenderer';
import { renderKaliyaTextureBytes } from './kaliyaNaagTexture';
import {
  renderMahadevTextureBytes,
  renderMahaviraSwordIconBytes,
  renderMahaviraSwordModelTextureBytes,
} from './mahadevTexture';
import {
  renderRaktabijaEchoTextureBytes,
  renderRaktabijaTextureBytes,
} from './raktabijaTexture';
import {
  renderSuryaputraArmourTextureBytes,
  renderSuryaputraPieceIconBytes,
  renderVishnuTextureBytes,
} from './vishnuTexture';

async function fetchOgg(url: string): Promise<Uint8Array | undefined> {
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) return undefined;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return undefined;
  }
}

/**
 * Loads all high-resolution boss textures, Chakra icons, Mahavira Sword assets,
 * Suryaputra Armour icons + 3D armour texture atlas, and real Hindi Vishnu voice OGG clips in parallel.
 */
export async function loadAllChakraAssets(): Promise<ChakraAssets> {
  const [
    baseAssets,
    kaliyaTexture,
    raktabijaTexture,
    raktabijaEchoTexture,
    mahadevTexture,
    mahaviraSwordIcon,
    mahaviraSwordModelTexture,
    vishnuTexture,
    suryaputraArmourTexture,
    crownIcon,
    kavachaIcon,
    bracersIcon,
    greavesIcon,
    vishnuVoiceLongOgg,
    vishnuVoiceShortOgg,
    mahadevVoiceParikshaOgg,
  ] = await Promise.all([
    renderChakraAssets(),
    renderKaliyaTextureBytes(),
    renderRaktabijaTextureBytes(),
    renderRaktabijaEchoTextureBytes(),
    renderMahadevTextureBytes(),
    renderMahaviraSwordIconBytes(),
    renderMahaviraSwordModelTextureBytes(),
    renderVishnuTextureBytes(),
    renderSuryaputraArmourTextureBytes(),
    renderSuryaputraPieceIconBytes('crown'),
    renderSuryaputraPieceIconBytes('kavacha'),
    renderSuryaputraPieceIconBytes('bracers'),
    renderSuryaputraPieceIconBytes('greaves'),
    fetchOgg('/assets/aistudio/vishnu_parth_long.ogg'),
    fetchOgg('/assets/aistudio/vishnu_parth_short.ogg'),
    fetchOgg('/assets/aistudio/mahadev_pariksha.ogg'),
  ]);

  return {
    ...baseAssets,
    kaliyaTexture,
    raktabijaTexture,
    raktabijaEchoTexture,
    mahadevTexture,
    mahadevVoiceParikshaOgg,
    mahaviraSwordIcon,
    mahaviraSwordModelTexture,
    vishnuTexture,
    suryaputraArmourTexture,
    vishnuVoiceLongOgg,
    vishnuVoiceShortOgg,
    suryaputraIcons: {
      crown: crownIcon,
      kavacha: kavachaIcon,
      bracers: bracersIcon,
      greaves: greavesIcon,
    },
  };
}
