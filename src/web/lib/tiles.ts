import 'server-only';

/** Where the pictures of the map come from; a setting, because the free service has no guarantee (plan D10). */
export const mapTiles = () => process.env.MAP_TILES_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
