/**
 * Generates realistic offline SVG data URIs for the demo spotted potato leaf
 * and an alternate-angle second photo so zero external image URLs can fail.
 */

const createPotatoLeafSvg = (variant = 'primary') => {
  const isSecondary = variant === 'secondary';
  const rotate = isSecondary ? 'rotate(-8 240 140)' : 'rotate(4 240 140)';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" width="480" height="280">
    <defs>
      <radialGradient id="soilBg" cx="50%" cy="50%" r="75%">
        <stop offset="0%" stop-color="#5B4D3C"/>
        <stop offset="55%" stop-color="#413629"/>
        <stop offset="100%" stop-color="#282118"/>
      </radialGradient>
      <linearGradient id="leafMain" x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stop-color="#6A9F3E"/>
        <stop offset="45%" stop-color="#4D7E2B"/>
        <stop offset="100%" stop-color="#355E1E"/>
      </linearGradient>
      <linearGradient id="leafSide" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#5D8F35"/>
        <stop offset="100%" stop-color="#386120"/>
      </linearGradient>
      <radialGradient id="lesionHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#3A2213"/>
        <stop offset="48%" stop-color="#59351B"/>
        <stop offset="76%" stop-color="#B99635" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="#6A9F3E" stop-opacity="0"/>
      </radialGradient>
      <filter id="softShadow" x="-10%" y="-10%" width="125%" height="125%">
        <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#121810" flood-opacity="0.5"/>
      </filter>
      <filter id="bokeh">
        <feGaussianBlur stdDeviation="8"/>
      </filter>
    </defs>

    <!-- Warm natural soil & sunlit foliage bokeh background -->
    <rect width="480" height="280" fill="url(#soilBg)"/>
    <g filter="url(#bokeh)" opacity="0.45">
      <ellipse cx="75" cy="52" rx="68" ry="42" fill="#4E6B32"/>
      <ellipse cx="415" cy="228" rx="85" ry="52" fill="#3C5425"/>
      <circle cx="385" cy="48" r="46" fill="#7D6B48"/>
      <circle cx="90" cy="240" r="54" fill="#32281D"/>
    </g>

    <!-- Subtle soil texture speckles -->
    <g opacity="0.22" fill="#8C775C">
      <circle cx="42" cy="188" r="2.5"/><circle cx="64" cy="212" r="1.8"/>
      <circle cx="430" cy="105" r="2.8"/><circle cx="408" cy="135" r="2"/>
      <circle cx="132" cy="44" r="2"/><circle cx="348" cy="246" r="2.4"/>
    </g>

    <g transform="${rotate}" filter="url(#softShadow)">
      <!-- Stem / Petiole -->
      <path d="M46 168 Q155 152 310 132" stroke="#7A9E47" stroke-width="7" stroke-linecap="round" fill="none"/>

      <!-- Left lower leaflet -->
      <path d="M128 156 C96 112 104 68 148 56 C188 76 192 122 156 154 Z" fill="url(#leafSide)"/>
      <path d="M148 58 Q144 106 144 152" stroke="#90B45B" stroke-width="1.8" opacity="0.7" fill="none"/>

      <!-- Right lower leaflet -->
      <path d="M138 164 C118 206 138 244 182 238 C202 206 194 172 158 160 Z" fill="url(#leafSide)"/>
      <path d="M178 234 Q166 198 152 162" stroke="#90B45B" stroke-width="1.6" opacity="0.65" fill="none"/>

      <!-- Upper-mid leaflet -->
      <path d="M214 143 C196 86 226 42 272 44 C300 76 286 122 242 142 Z" fill="url(#leafSide)"/>
      <path d="M268 47 Q246 96 232 142" stroke="#96BA61" stroke-width="1.8" opacity="0.7" fill="none"/>

      <!-- Lower-mid leaflet -->
      <path d="M226 148 C216 202 246 244 294 234 C314 198 296 160 250 146 Z" fill="url(#leafSide)"/>
      <path d="M290 230 Q268 192 244 148" stroke="#96BA61" stroke-width="1.8" opacity="0.7" fill="none"/>

      <!-- Main terminal potato leaflet -->
      <path d="M250 138 C264 78 326 44 398 62 C432 82 446 112 436 140 C424 176 376 208 312 198 C274 192 252 168 250 138 Z" fill="url(#leafMain)"/>

      <!-- Terminal leaflet midrib and lateral veins -->
      <g stroke="#9BC066" fill="none" stroke-linecap="round" opacity="0.72">
        <path d="M254 139 Q340 124 428 118" stroke-width="2.8"/>
        <path d="M292 132 Q314 96 348 76" stroke-width="1.5"/>
        <path d="M332 127 Q354 94 388 80" stroke-width="1.4"/>
        <path d="M372 123 Q390 100 416 92" stroke-width="1.2"/>
        <path d="M296 134 Q318 168 352 184" stroke-width="1.5"/>
        <path d="M338 128 Q358 160 390 172" stroke-width="1.4"/>
        <path d="M376 123 Q394 146 414 156" stroke-width="1.2"/>
      </g>

      <!-- Early Blight characteristic brown target-ring lesions with chlorotic halos -->
      <g>
        <ellipse cx="328" cy="108" rx="28" ry="22" fill="url(#lesionHalo)"/>
        <ellipse cx="328" cy="108" rx="13" ry="10" fill="#442715"/>
        <ellipse cx="328" cy="108" rx="8" ry="6" fill="none" stroke="#6E4425" stroke-width="1.3"/>

        <ellipse cx="378" cy="138" rx="23" ry="18" fill="url(#lesionHalo)"/>
        <ellipse cx="378" cy="138" rx="10" ry="8" fill="#3D2212"/>
        <ellipse cx="378" cy="138" rx="6" ry="4.5" fill="none" stroke="#6A4223" stroke-width="1.1"/>

        <ellipse cx="305" cy="158" rx="18" ry="14" fill="url(#lesionHalo)"/>
        <ellipse cx="305" cy="158" rx="7.5" ry="6" fill="#462916"/>

        <ellipse cx="256" cy="96" rx="19" ry="15" fill="url(#lesionHalo)"/>
        <ellipse cx="256" cy="96" rx="8" ry="6.5" fill="#442715"/>

        <ellipse cx="268" cy="196" rx="16" ry="13" fill="url(#lesionHalo)"/>
        <ellipse cx="268" cy="196" rx="7" ry="5.5" fill="#492B17"/>

        <ellipse cx="146" cy="104" rx="14" ry="11" fill="url(#lesionHalo)"/>
        <ellipse cx="146" cy="104" rx="6" ry="4.5" fill="#472A17"/>

        ${
          isSecondary
            ? `<ellipse cx="404" cy="104" rx="15" ry="12" fill="url(#lesionHalo)"/>
               <ellipse cx="404" cy="104" rx="6.5" ry="5" fill="#3F2413"/>`
            : ''
        }
      </g>
    </g>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const DEMO_LEAF_IMAGE = createPotatoLeafSvg('primary');
export const DEMO_LEAF_IMAGE_ALT = createPotatoLeafSvg('secondary');

/**
 * Converts an SVG data URL into a real JPEG File so "Try Demo Leaf"
 * sends an actual image file to POST /api/predict.
 */
export function createDemoLeafFile(variant = 'primary') {
  const dataUrl = variant === 'secondary' ? DEMO_LEAF_IMAGE_ALT : DEMO_LEAF_IMAGE;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width || 480;
      canvas.height = img.height || 280;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Failed to create demo leaf image.'));
            return;
          }
          resolve(
            new File([blob], `demo-potato-leaf-${variant}.jpg`, {
              type: 'image/jpeg',
            })
          );
        },
        'image/jpeg',
        0.92
      );
    };
    img.onerror = () => reject(new Error('Failed to load demo leaf image.'));
    img.src = dataUrl;
  });
}
