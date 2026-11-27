#!/usr/bin/env node
/**
 * SOLAR ODYSSEY — Optional High-Resolution Planetary Texture Downloader
 *
 * The repository ships with bundled, verified equirectangular planetary textures
 * in `src/assets/textures/` so the application works immediately offline.
 *
 * Run `npm run textures:download` to fetch photographic 2K planetary texture maps
 * from Solar System Scope (CC BY 4.0) / NASA Visible Earth mirrors.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const TEXTURE_SOURCES = [
  {
    dest: 'src/assets/textures/sun/sun_albedo.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_sun.jpg',
  },
  {
    dest: 'src/assets/textures/earth/earth_day.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg',
  },
  {
    dest: 'src/assets/textures/earth/earth_night.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_earth_nightmap.jpg',
  },
  {
    dest: 'src/assets/textures/earth/earth_clouds.png',
    url: 'https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg',
  },
  {
    dest: 'src/assets/textures/earth/earth_specular.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_earth_specular_map.tif',
  },
  {
    dest: 'src/assets/textures/mercury/mercury_albedo.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_mercury.jpg',
  },
  {
    dest: 'src/assets/textures/venus/venus_atmosphere.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg',
  },
  {
    dest: 'src/assets/textures/venus/venus_surface.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_venus_surface.jpg',
  },
  {
    dest: 'src/assets/textures/mars/mars_albedo.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_mars.jpg',
  },
  {
    dest: 'src/assets/textures/jupiter/jupiter_albedo.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_jupiter.jpg',
  },
  {
    dest: 'src/assets/textures/saturn/saturn_albedo.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_saturn.jpg',
  },
  {
    dest: 'src/assets/textures/saturn/saturn_ring.png',
    url: 'https://www.solarsystemscope.com/textures/download/2k_saturn_ring_alpha.png',
  },
  {
    dest: 'src/assets/textures/uranus/uranus_albedo.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_uranus.jpg',
  },
  {
    dest: 'src/assets/textures/neptune/neptune_albedo.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_neptune.jpg',
  },
  {
    dest: 'src/assets/textures/environment/deep_space_nebula.jpg',
    url: 'https://www.solarsystemscope.com/textures/download/2k_stars_milky_way.jpg',
  },
];

function downloadFile(url, destPath, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) {
      reject(new Error(`Too many redirects for ${url}`));
      return;
    }

    https
      .get(
        url,
        {
          headers: {
            'User-Agent': 'SolarOdyssey-AssetFetcher/1.0',
          },
        },
        (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            downloadFile(res.headers.location, destPath, redirects + 1)
              .then(resolve)
              .catch(reject);
            return;
          }

          if (res.statusCode !== 200) {
            reject(new Error(`HTTP ${res.statusCode} for ${url}`));
            return;
          }

          fs.mkdirSync(path.dirname(destPath), { recursive: true });
          const tempPath = `${destPath}.tmp`;
          const file = fs.createWriteStream(tempPath);

          res.pipe(file);
          file.on('finish', () => {
            file.close(() => {
              fs.renameSync(tempPath, destPath);
              resolve();
            });
          });
          file.on('error', (err) => {
            if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
            reject(err);
          });
        }
      )
      .on('error', reject);
  });
}

async function main() {
  console.log('SOLAR ODYSSEY — Downloading external 2K planetary texture maps...');
  let successCount = 0;

  for (const item of TEXTURE_SOURCES) {
    if (item.url.endsWith('.tif')) {
      console.log(`Skipping TIFF asset (retaining bundled web-ready map): ${item.dest}`);
      continue;
    }

    const fullDest = path.resolve(__dirname, '..', item.dest);
    try {
      await downloadFile(item.url, fullDest);
      console.log(`[OK] ${item.dest}`);
      successCount++;
    } catch (err) {
      console.warn(`[WARN] Could not download ${item.url} (${err.message}). Keeping bundled asset.`);
    }
  }

  console.log(`Completed. Updated ${successCount} texture asset(s).`);
}

main();
