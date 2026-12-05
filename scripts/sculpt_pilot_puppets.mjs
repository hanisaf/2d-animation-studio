#!/usr/bin/env node
// scripts/sculpt_pilot_puppets.mjs
// Renders high-resolution (2000x1600) sculpted polymer-clay & needle-felted stop-motion puppet
// body + replacement-face chroma sheets (#00FF00) for Doctor Sami (`sami_clay`) and Jenna (`jenna_felt`)
// into `scenes/sami_shorts/scene80_stopmotion_puppet_show/art/raw/`, ready for `scripts/extract_puppet.mjs`.

import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const puppeteer = createRequire(join(ROOT, 'package.json'))('puppeteer-core');
const RAW_DIR = join(ROOT, 'scenes/sami_shorts/scene80_stopmotion_puppet_show/art/raw');
mkdirSync(RAW_DIR, { recursive: true });

const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find(p => existsSync(p));

if (!CHROME) {
  console.error('Chrome binary not found');
  process.exit(1);
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body></body></html>');

  const sheets = await page.evaluate(() => {
    const TAU = Math.PI * 2;
    function mulberry(a) {
      return () => {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }

    // Paint matte 3D polymer-clay / wool-felt shading inside current path (clipped!), lit from upper-left (-0.7, -0.7)
    function fillSculpted(ctx, cx, cy, rx, ry, baseHex, hiHex, shHex, { material = 'clay', seed = 1 } = {}) {
      ctx.save();
      ctx.clip();
      const rMax = Math.max(rx, ry) * 1.35;
      const g = ctx.createRadialGradient(cx - rx * 0.36, cy - ry * 0.38, rMax * 0.06, cx + rx * 0.12, cy + ry * 0.16, rMax);
      g.addColorStop(0, hiHex);
      g.addColorStop(0.52, baseHex);
      g.addColorStop(1, shHex);
      ctx.fillStyle = g;
      ctx.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, ry * 4);

      // Softmatte clay sheen / subsurface rim on upper-left + warm bounce on bottom
      const sheen = ctx.createRadialGradient(cx - rx * 0.42, cy - ry * 0.44, 1, cx - rx * 0.42, cy - ry * 0.44, rMax * 0.52);
      sheen.addColorStop(0, material === 'clay' ? 'rgba(255,250,240,0.34)' : 'rgba(255,248,238,0.20)');
      sheen.addColorStop(1, 'rgba(255,250,240,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, ry * 4);

      // Tactile sculpted fingerprint arcs (clay) or wool fibers (felt)
      const rnd = mulberry(seed);
      ctx.lineCap = 'round';
      if (material === 'clay') {
        for (let i = 0; i < 28; i++) {
          const px = cx + (rnd() * 2 - 1) * rx * 0.85;
          const py = cy + (rnd() * 2 - 1) * ry * 0.85;
          const rad = 8 + rnd() * 16, a0 = rnd() * TAU;
          ctx.strokeStyle = i % 2 ? 'rgba(255,248,238,0.10)' : 'rgba(42,20,30,0.09)';
          ctx.lineWidth = 1.4 + rnd() * 1.1;
          for (let ring = 0; ring < 3; ring++) {
            ctx.beginPath();
            ctx.arc(px, py, rad + ring * 3.2, a0, a0 + 1.0 + rnd() * 0.6);
            ctx.stroke();
          }
        }
      } else {
        for (let i = 0; i < 110; i++) {
          const px = cx + (rnd() * 2 - 1) * rx, py = cy + (rnd() * 2 - 1) * ry;
          const ang = rnd() * TAU, len = 6 + rnd() * 12;
          ctx.strokeStyle = rnd() > 0.45 ? 'rgba(255,250,244,0.16)' : 'rgba(54,26,42,0.13)';
          ctx.lineWidth = 1.1 + rnd() * 0.9;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + Math.cos(ang) * len * 0.5 + 2, py + Math.sin(ang) * len * 0.5 - 2, px + Math.cos(ang) * len, py + Math.sin(ang) * len);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function roundCapsulePath(ctx, cx, y0, y1, r0, r1) {
      ctx.beginPath();
      ctx.moveTo(cx - r0, y0);
      ctx.arc(cx, y0, r0, Math.PI, 0, false);
      ctx.lineTo(cx + r1, y1);
      ctx.arc(cx, y1, r1, 0, Math.PI, false);
      ctx.closePath();
    }

    // Build a 5 cols x 4 rows (3000 x 2400, 1.5x hi-DPI) chroma sheet on pure #00FF00
    function makeSheet(paintCells) {
      const W = 3000, H = 2400, COLS = 5, ROWS = 4, CW = W / COLS, CH = H / ROWS;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#00FF00';
      ctx.fillRect(0, 0, W, H);
      paintCells(ctx, (col, row, fn) => {
        const cx = col * CW + CW * 0.5, cy = row * CH + CH * 0.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1.5, 1.5);
        fn(ctx);
        ctx.restore();
      });
      return cv.toDataURL('image/png');
    }

    // ==================== 1. DOCTOR SAMI (Polymer Clay + Felt Lab Coat) ====================
    const samiUrl = makeSheet((ctx, cell) => {
      // [0,0] head (sculpted clay bobble-head, hair, ears, nose, cheeks — blank mouth/eye zone for replacement swaps)
      cell(0, 0, c => {
        // Ears
        for (const sgn of [-1, 1]) {
          c.beginPath(); c.ellipse(sgn * 98, 12, 20, 26, sgn * -0.12, 0, TAU);
          fillSculpted(c, sgn * 98, 12, 20, 26, '#EDB99A', '#FAD8C0', '#C4886B', { seed: 11 + sgn });
        }
        // Head base
        c.beginPath(); c.ellipse(0, 8, 98, 106, 0, 0, TAU);
        fillSculpted(c, 0, 8, 98, 106, '#F2C3A4', '#FFE2CC', '#C98E70', { seed: 12 });
        // Rosy clay cheek blushes
        for (const sgn of [-1, 1]) {
          const g = c.createRadialGradient(sgn * 56, 28, 2, sgn * 56, 28, 28);
          g.addColorStop(0, 'rgba(236,134,128,0.52)');
          g.addColorStop(1, 'rgba(236,134,128,0)');
          c.fillStyle = g; c.beginPath(); c.arc(sgn * 56, 28, 28, 0, TAU); c.fill();
        }
        // Sculpted clay nose button
        c.beginPath(); c.ellipse(0, 14, 15, 12, 0, 0, TAU);
        fillSculpted(c, 0, 14, 15, 12, '#E9AE8F', '#FFD8C2', '#BA7C5F', { seed: 15 });
        // Sculpted dark-brown clay hair cap + playful tuft
        c.beginPath();
        c.moveTo(-98, -8);
        c.bezierCurveTo(-106, -86, -48, -124, 4, -122);
        c.bezierCurveTo(62, -122, 106, -80, 98, -6);
        c.bezierCurveTo(72, -38, 36, -54, -4, -52);
        c.bezierCurveTo(-46, -52, -76, -36, -98, -8);
        c.closePath();
        fillSculpted(c, 0, -68, 104, 62, '#35251F', '#594138', '#1D1310', { seed: 19 });
        // Top clay curl tuft
        c.beginPath();
        c.moveTo(-12, -116);
        c.bezierCurveTo(-6, -144, 24, -142, 28, -114);
        c.closePath();
        fillSculpted(c, 8, -126, 24, 20, '#3A2821', '#60463C', '#201512', { seed: 21 });
      });

      // [1,0] torso (white felt doctor coat over blue scrubs + sculpted clay stethoscope!)
      cell(1, 0, c => {
        // Blue scrubs shirt center
        roundCapsulePath(c, 0, -105, 95, 58, 66);
        fillSculpted(c, 0, 0, 68, 110, '#4B86A8', '#75AFD1', '#315C78', { material: 'felt', seed: 31 });
        // White felt doctor coat panels (left & right lapels)
        for (const sgn of [-1, 1]) {
          c.beginPath();
          c.moveTo(sgn * 14, -104);
          c.quadraticCurveTo(sgn * 66, -98, sgn * 72, -45);
          c.lineTo(sgn * 78, 98);
          c.quadraticCurveTo(sgn * 44, 108, sgn * 16, 100);
          c.closePath();
          fillSculpted(c, sgn * 45, 0, 40, 108, '#F7F3EC', '#FFFFFF', '#CFC6BA', { material: 'felt', seed: 33 + sgn });
          // Lapel fold
          c.beginPath();
          c.moveTo(sgn * 14, -104);
          c.lineTo(sgn * 38, -56);
          c.lineTo(sgn * 18, -18);
          c.closePath();
          fillSculpted(c, sgn * 24, -60, 18, 45, '#ECE5DA', '#FFFDF9', '#BFB5A8', { material: 'felt', seed: 39 + sgn });
        }
        // Sculpted stethoscope draped around collar
        c.strokeStyle = '#2E3540'; c.lineWidth = 10; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-36, -102); c.bezierCurveTo(-48, -42, -26, 6, -4, 18); c.stroke();
        c.beginPath(); c.moveTo(36, -102); c.bezierCurveTo(46, -46, 36, -10, 36, 22); c.stroke();
        c.strokeStyle = '#566273'; c.lineWidth = 3.5;
        c.beginPath(); c.moveTo(-38, -100); c.bezierCurveTo(-49, -44, -28, 4, -6, 16); c.stroke();
        // Silver chestpiece disc
        c.beginPath(); c.arc(36, 30, 16, 0, TAU);
        fillSculpted(c, 36, 30, 16, 16, '#C8D0D8', '#F7FBFF', '#7B8591', { seed: 44 });
        c.beginPath(); c.arc(36, 30, 8, 0, TAU);
        fillSculpted(c, 36, 30, 8, 8, '#E4ECF2', '#FFFFFF', '#9AA4B0', { seed: 45 });
      });

      // [2,0] pelvis (blue scrubs waist/hips)
      cell(2, 0, c => {
        c.beginPath(); c.ellipse(0, 0, 62, 42, 0, 0, TAU);
        fillSculpted(c, 0, 0, 62, 42, '#437A9B', '#68A0C2', '#2B536D', { material: 'felt', seed: 51 });
      });

      // [3,0] arm_up (white coat upper sleeve, vertical +Y with rounded ball-sockets)
      cell(3, 0, c => {
        roundCapsulePath(c, 0, -72, 72, 25, 22);
        fillSculpted(c, 0, 0, 26, 78, '#F5F0E8', '#FFFFFF', '#C9C0B4', { material: 'felt', seed: 61 });
      });

      // [4,0] arm_low (white coat forearm + cuff)
      cell(4, 0, c => {
        roundCapsulePath(c, 0, -66, 62, 21, 18);
        fillSculpted(c, 0, 0, 22, 68, '#F3EEE5', '#FFFFFF', '#C5BCB0', { material: 'felt', seed: 62 });
        c.beginPath(); c.ellipse(0, 58, 19, 8, 0, 0, TAU);
        fillSculpted(c, 0, 58, 19, 8, '#4B86A8', '#72ABD0', '#2E5873', { material: 'felt', seed: 63 });
      });

      // [0,1] hand_open (warm sculpted clay hand + thumb)
      cell(0, 1, c => {
        c.beginPath(); c.ellipse(0, 10, 22, 26, 0, 0, TAU);
        fillSculpted(c, 0, 10, 22, 26, '#F0C0A0', '#FFE0CA', '#C58A6C', { seed: 71 });
        c.beginPath(); c.ellipse(18, 4, 10, 14, 0.45, 0, TAU);
        fillSculpted(c, 18, 4, 10, 14, '#EBB898', '#FFD9C0', '#BF8466', { seed: 72 });
      });

      // [1,1] hand_point (pointing doctor explanation hand!)
      cell(1, 1, c => {
        c.beginPath(); c.ellipse(0, 4, 20, 20, 0, 0, TAU);
        fillSculpted(c, 0, 4, 20, 20, '#F0C0A0', '#FFE0CA', '#C58A6C', { seed: 73 });
        roundCapsulePath(c, 4, 8, 44, 8, 6.5);
        fillSculpted(c, 4, 26, 9, 22, '#F2C3A4', '#FFE2CC', '#C58A6C', { seed: 74 });
      });

      // [2,1] leg_up (blue scrubs thigh)
      cell(2, 1, c => {
        roundCapsulePath(c, 0, -76, 76, 27, 23);
        fillSculpted(c, 0, 0, 28, 80, '#447B9C', '#6BA3C4', '#2B536D', { material: 'felt', seed: 81 });
      });

      // [3,1] leg_low (blue scrubs shin)
      cell(3, 1, c => {
        roundCapsulePath(c, 0, -70, 70, 22, 19);
        fillSculpted(c, 0, 0, 23, 74, '#3F7494', '#659CBD', '#274C64', { material: 'felt', seed: 82 });
      });

      // [4,1] foot (comfortable white clay sneaker)
      cell(4, 1, c => {
        c.beginPath();
        c.moveTo(-26, -12);
        c.quadraticCurveTo(-24, -28, 2, -24);
        c.quadraticCurveTo(42, -16, 48, 8);
        c.quadraticCurveTo(48, 22, 22, 22);
        c.lineTo(-22, 22);
        c.quadraticCurveTo(-30, 22, -26, -12);
        c.closePath();
        fillSculpted(c, 10, 2, 42, 26, '#F4F1EC', '#FFFFFF', '#C2BBB2', { seed: 85 });
        // Sole stripe
        c.beginPath(); c.roundRect(-27, 13, 75, 9, 4);
        fillSculpted(c, 10, 17, 40, 6, '#4B86A8', '#74AED0', '#2E5973', { seed: 86 });
      });

      // Row 2: Replacement Mouths ([0..4, 2]): closed, smile, open, o, wide
      // [0,2] mouth_closed
      cell(0, 2, c => {
        c.beginPath();
        c.moveTo(-24, -2); c.quadraticCurveTo(0, 8, 24, -2);
        c.quadraticCurveTo(28, 3, 22, 8); c.quadraticCurveTo(0, 17, -22, 8); c.quadraticCurveTo(-28, 3, -24, -2);
        c.closePath();
        fillSculpted(c, 0, 6, 28, 12, '#B65A56', '#DE837E', '#7A3230', { seed: 91 });
      });
      // [1,2] mouth_smile
      cell(1, 2, c => {
        c.beginPath();
        c.moveTo(-30, -6); c.quadraticCurveTo(0, 14, 30, -6);
        c.quadraticCurveTo(34, 2, 26, 10); c.quadraticCurveTo(0, 26, -26, 10); c.quadraticCurveTo(-34, 2, -30, -6);
        c.closePath();
        fillSculpted(c, 0, 6, 34, 18, '#BC5C58', '#E68A84', '#7C3230', { seed: 92 });
      });
      // [2,2] mouth_open
      cell(2, 2, c => {
        c.beginPath();
        c.moveTo(-28, -8); c.quadraticCurveTo(0, -2, 28, -8);
        c.quadraticCurveTo(30, 22, 0, 26); c.quadraticCurveTo(-30, 22, -28, -8);
        c.closePath();
        fillSculpted(c, 0, 8, 30, 20, '#5E1E24', '#7D2D34', '#380E13', { seed: 93 });
        // Clay tongue & upper teeth
        c.beginPath(); c.ellipse(0, 18, 16, 7, 0, 0, TAU);
        fillSculpted(c, 0, 18, 16, 7, '#E06E6E', '#FA9B9B', '#A84444', { seed: 94 });
        c.beginPath(); c.roundRect(-18, -7, 36, 8, 3);
        fillSculpted(c, 0, -3, 18, 5, '#FAF6F0', '#FFFFFF', '#D6CEC4', { seed: 95 });
      });
      // [3,2] mouth_o
      cell(3, 2, c => {
        c.beginPath(); c.ellipse(0, 4, 17, 21, 0, 0, TAU);
        fillSculpted(c, 0, 4, 17, 21, '#BA5B56', '#E3847E', '#78302D', { seed: 96 });
        c.beginPath(); c.ellipse(0, 5, 10, 13, 0, 0, TAU);
        fillSculpted(c, 0, 5, 10, 13, '#4E171D', '#6E252C', '#2B0A0E', { seed: 97 });
      });
      // [4,2] mouth_wide
      cell(4, 2, c => {
        c.beginPath();
        c.moveTo(-34, -8); c.quadraticCurveTo(0, -4, 34, -8);
        c.quadraticCurveTo(34, 24, 0, 28); c.quadraticCurveTo(-34, 24, -34, -8);
        c.closePath();
        fillSculpted(c, 0, 10, 35, 20, '#5A1C22', '#7A2B32', '#360D12', { seed: 98 });
        c.beginPath(); c.roundRect(-24, -7, 48, 9, 4);
        fillSculpted(c, 0, -2, 24, 5, '#FBF8F2', '#FFFFFF', '#D4CCC2', { seed: 99 });
        c.beginPath(); c.ellipse(0, 19, 19, 7, 0, 0, TAU);
        fillSculpted(c, 0, 19, 19, 7, '#E27070', '#FCA0A0', '#A84444', { seed: 100 });
      });

      // Row 3: Replacement Eyes & Brows ([0..4, 3])
      const drawEyePair = (c, mode) => {
        for (const sgn of [-1, 1]) {
          const ex = sgn * 34;
          if (mode === 'closed') {
            c.beginPath();
            c.moveTo(ex - 18, 2); c.quadraticCurveTo(ex, 12, ex + 18, 2);
            c.quadraticCurveTo(ex + 18, -5, ex, 3); c.quadraticCurveTo(ex - 18, -5, ex - 18, 2);
            c.closePath();
            fillSculpted(c, ex, 4, 18, 8, '#3B2620', '#5E4037', '#201310', { seed: 110 + sgn });
            continue;
          }
          const ry = mode === 'half' ? 11 : mode === 'wide' ? 20 : 16;
          c.beginPath(); c.ellipse(ex, 0, 17, ry, 0, 0, TAU);
          fillSculpted(c, ex, 0, 17, ry, '#FAF6EE', '#FFFFFF', '#CFC6BC', { seed: 112 + sgn });
          // Warm brown clay iris
          const ir = mode === 'wide' ? 10.5 : 9.5;
          c.beginPath(); c.arc(ex + sgn * -1.5, 1, ir, 0, TAU);
          fillSculpted(c, ex, 1, ir, ir, '#6B3A1F', '#965836', '#3D1E0E', { seed: 115 + sgn });
          // Pupil + clay catchlight bead
          c.fillStyle = '#1E1210'; c.beginPath(); c.arc(ex + sgn * -1.5, 1, ir * 0.48, 0, TAU); c.fill();
          c.fillStyle = '#FFFDF8'; c.beginPath(); c.arc(ex - 4, -3, 3.2, 0, TAU); c.fill();
          if (mode === 'half') {
            c.beginPath(); c.ellipse(ex, -6, 18, 8, 0, Math.PI, TAU); c.closePath();
            fillSculpted(c, ex, -8, 18, 8, '#EAC8AC', '#FCE0C8', '#C48C6E', { seed: 118 + sgn });
          }
        }
      };
      cell(0, 3, c => drawEyePair(c, 'open'));
      cell(1, 3, c => drawEyePair(c, 'half'));
      cell(2, 3, c => drawEyePair(c, 'closed'));
      // [3,3] brows_normal
      cell(3, 3, c => {
        for (const sgn of [-1, 1]) {
          c.beginPath();
          c.ellipse(sgn * 35, 0, 20, 6.5, sgn * -0.10, 0, TAU);
          fillSculpted(c, sgn * 35, 0, 20, 7, '#2E201B', '#523B32', '#18100D', { seed: 121 + sgn });
        }
      });
      // [4,3] brows_up (enthusiastic raised brows!)
      cell(4, 3, c => {
        for (const sgn of [-1, 1]) {
          c.beginPath();
          c.ellipse(sgn * 35, -5, 20, 7, sgn * -0.24, 0, TAU);
          fillSculpted(c, sgn * 35, -5, 20, 7, '#2E201B', '#523B32', '#18100D', { seed: 125 + sgn });
        }
      });
    });

    // ==================== 2. JENNA (Polymer Clay Face + Needle-Felted Pink Outfit & Tulle Skirt) ====================
    const jennaUrl = makeSheet((ctx, cell) => {
      // [0,0] head (warm light-brown clay face, curly side ponytail, pink butterfly clips!)
      cell(0, 0, c => {
        // Curly side ponytail cascading over her right shoulder (viewer's left: -X)
        for (const [ox, oy, rx, ry] of [[-96, 24, 34, 30], [-108, 58, 30, 28], [-94, 86, 24, 22]]) {
          c.beginPath(); c.ellipse(ox, oy, rx, ry, -0.2, 0, TAU);
          fillSculpted(c, ox, oy, rx, ry, '#543722', '#7A5438', '#331F12', { seed: 201 + oy });
        }
        // Ears
        for (const sgn of [-1, 1]) {
          c.beginPath(); c.ellipse(sgn * 88, 12, 17, 22, 0, 0, TAU);
          fillSculpted(c, sgn * 88, 12, 17, 22, '#DFB197', '#F6CEB6', '#B58368', { seed: 205 + sgn });
        }
        // Head base
        c.beginPath(); c.ellipse(0, 8, 90, 96, 0, 0, TAU);
        fillSculpted(c, 0, 8, 90, 96, '#DFB197', '#F8D2BC', '#B88469', { seed: 210 });
        // Rosy blush
        for (const sgn of [-1, 1]) {
          const g = c.createRadialGradient(sgn * 52, 26, 2, sgn * 52, 26, 25);
          g.addColorStop(0, 'rgba(238,128,146,0.50)');
          g.addColorStop(1, 'rgba(238,128,146,0)');
          c.fillStyle = g; c.beginPath(); c.arc(sgn * 52, 26, 25, 0, TAU); c.fill();
        }
        // Cute clay button nose
        c.beginPath(); c.ellipse(0, 12, 12, 10, 0, 0, TAU);
        fillSculpted(c, 0, 12, 12, 10, '#D5A286', '#F2C6AE', '#AA765B', { seed: 212 });
        // Wavy brown clay hair crown
        c.beginPath();
        c.moveTo(-92, -4);
        c.bezierCurveTo(-102, -82, -46, -116, 4, -114);
        c.bezierCurveTo(56, -114, 98, -76, 92, -4);
        c.bezierCurveTo(64, -36, 28, -50, -2, -46);
        c.bezierCurveTo(-36, -50, -68, -34, -92, -4);
        c.closePath();
        fillSculpted(c, 0, -64, 96, 58, '#543722', '#7D573B', '#321E11', { seed: 215 });
        // Two small pink clay butterfly clips!
        for (const [bx, by, rot] of [[-54, -52, -0.35], [52, -52, 0.35]]) {
          c.save(); c.translate(bx, by); c.rotate(rot);
          for (const sgn of [-1, 1]) {
            c.beginPath(); c.ellipse(sgn * 8, -3, 9, 7, sgn * 0.3, 0, TAU);
            fillSculpted(c, sgn * 8, -3, 9, 7, '#F28BB2', '#FFC2DA', '#BA527A', { seed: 220 + sgn });
            c.beginPath(); c.ellipse(sgn * 7, 5, 7, 5.5, sgn * -0.3, 0, TAU);
            fillSculpted(c, sgn * 7, 5, 7, 6, '#E874A0', '#FFB4D0', '#AD456E', { seed: 222 + sgn });
          }
          c.restore();
        }
      });

      // [1,0] torso (pale pink needle-felted tee with pastel felt flowers + pleated pink tulle skirt!)
      cell(1, 0, c => {
        // Pale pink felt T-shirt
        roundCapsulePath(c, 0, -92, 46, 48, 52);
        fillSculpted(c, 0, -24, 54, 72, '#F6C6D8', '#FFE6F0', '#C98EA4', { material: 'felt', seed: 230 });
        // Tiny pastel felt flowers on tee
        for (const [fx, fy, col] of [[-18, -36, '#FFE082'], [18, -24, '#A8E0F0'], [-4, -8, '#FFB0CC']]) {
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * TAU;
            c.fillStyle = col;
            c.beginPath(); c.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4.2, 0, TAU); c.fill();
          }
          c.fillStyle = '#FFF8E8'; c.beginPath(); c.arc(fx, fy, 3.2, 0, TAU); c.fill();
        }
        // Pleated knee-length pink felt/tulle skirt
        c.beginPath();
        c.moveTo(-50, 32);
        c.lineTo(50, 32);
        c.quadraticCurveTo(78, 86, 74, 108);
        c.quadraticCurveTo(0, 122, -74, 108);
        c.quadraticCurveTo(-78, 86, -50, 32);
        c.closePath();
        fillSculpted(c, 0, 74, 78, 48, '#EC8FB4', '#FFC2DA', '#B5587E', { material: 'felt', seed: 235 });
        // Soft felt pleat creases
        c.strokeStyle = 'rgba(130,48,82,0.25)'; c.lineWidth = 3;
        for (const px of [-36, -12, 12, 36]) {
          c.beginPath(); c.moveTo(px * 0.75, 38); c.lineTo(px * 1.18, 106); c.stroke();
        }
      });

      // [2,0] pelvis (fitted plum leggings hip base)
      cell(2, 0, c => {
        c.beginPath(); c.ellipse(0, 0, 48, 34, 0, 0, TAU);
        fillSculpted(c, 0, 0, 48, 34, '#6D375E', '#945583', '#451E3B', { material: 'felt', seed: 240 });
      });

      // [3,0] arm_up (pink short sleeve + warm clay upper arm)
      cell(3, 0, c => {
        roundCapsulePath(c, 0, -62, 62, 20, 17);
        fillSculpted(c, 0, 8, 20, 64, '#DFB197', '#F8D2BC', '#B58368', { seed: 245 });
        roundCapsulePath(c, 0, -64, -8, 23, 21);
        fillSculpted(c, 0, -36, 24, 30, '#F6C6D8', '#FFE6F0', '#C98EA4', { material: 'felt', seed: 246 });
      });

      // [4,0] arm_low (warm clay forearm)
      cell(4, 0, c => {
        roundCapsulePath(c, 0, -56, 56, 17, 14);
        fillSculpted(c, 0, 0, 18, 58, '#DFB197', '#F8D2BC', '#B58368', { seed: 248 });
      });

      // [0,1] hand_open
      cell(0, 1, c => {
        c.beginPath(); c.ellipse(0, 8, 19, 22, 0, 0, TAU);
        fillSculpted(c, 0, 8, 19, 22, '#DFB197', '#F8D2BC', '#B58368', { seed: 251 });
        c.beginPath(); c.ellipse(15, 3, 8.5, 12, 0.45, 0, TAU);
        fillSculpted(c, 15, 3, 9, 12, '#DBA98E', '#F5CCB4', '#B07D62', { seed: 252 });
      });

      // [1,1] hand_wave
      cell(1, 1, c => {
        c.beginPath(); c.ellipse(0, 6, 19, 19, 0, 0, TAU);
        fillSculpted(c, 0, 6, 19, 19, '#DFB197', '#F8D2BC', '#B58368', { seed: 253 });
        c.beginPath(); c.ellipse(16, 4, 8, 12, 0.55, 0, TAU);
        fillSculpted(c, 16, 4, 8, 12, '#DBA98E', '#F5CCB4', '#B07D62', { seed: 259 });
        for (const [fx, ang, len] of [[-11, 0.16, 26], [-4, 0.05, 30], [3.5, -0.05, 29], [10.5, -0.16, 24]]) {
          c.save(); c.translate(fx, 14); c.rotate(ang);
          roundCapsulePath(c, 0, 0, len, 4.6, 3.8);
          fillSculpted(c, 0, len * 0.5, 5, len * 0.6, '#DFB197', '#F8D2BC', '#B58368', { seed: 254 + Math.round(fx) });
          c.restore();
        }
      });

      // [2,1] leg_up (plum felt leggings thigh)
      cell(2, 1, c => {
        roundCapsulePath(c, 0, -64, 64, 22, 19);
        fillSculpted(c, 0, 0, 23, 68, '#6D375E', '#945583', '#451E3B', { material: 'felt', seed: 260 });
      });

      // [3,1] leg_low (plum leggings + ribbed white felt sock)
      cell(3, 1, c => {
        roundCapsulePath(c, 0, -60, 60, 18, 16);
        fillSculpted(c, 0, -12, 19, 52, '#683359', '#8E507D', '#401B36', { material: 'felt', seed: 262 });
        roundCapsulePath(c, 0, 22, 60, 17, 16);
        fillSculpted(c, 0, 40, 18, 22, '#F7F3EC', '#FFFFFF', '#CCC4B8', { material: 'felt', seed: 263 });
      });

      // [4,1] foot (pink slip-on sneaker with white rubber sole)
      cell(4, 1, c => {
        c.beginPath();
        c.moveTo(-22, -10); c.quadraticCurveTo(-20, -24, 2, -20);
        c.quadraticCurveTo(36, -14, 42, 8); c.quadraticCurveTo(42, 20, 18, 20);
        c.lineTo(-18, 20); c.quadraticCurveTo(-26, 20, -22, -10);
        c.closePath();
        fillSculpted(c, 8, 2, 36, 22, '#EC82AA', '#FFB8D2', '#B54E76', { material: 'felt', seed: 265 });
        c.beginPath(); c.roundRect(-23, 12, 66, 8, 4);
        fillSculpted(c, 10, 16, 35, 5, '#F8F5F0', '#FFFFFF', '#C8C0B6', { seed: 266 });
      });

      // Row 2: Replacement Mouths ([0..4, 2]): closed, smile, open, o, wide
      cell(0, 2, c => {
        c.beginPath();
        c.moveTo(-20, -2); c.quadraticCurveTo(0, 8, 20, -2);
        c.quadraticCurveTo(24, 3, 18, 7); c.quadraticCurveTo(0, 15, -18, 7); c.closePath();
        fillSculpted(c, 0, 5, 24, 10, '#C45B6C', '#EA8898', '#863342', { seed: 271 });
      });
      cell(1, 2, c => {
        c.beginPath();
        c.moveTo(-26, -5); c.quadraticCurveTo(0, 13, 26, -5);
        c.quadraticCurveTo(29, 2, 22, 9); c.quadraticCurveTo(0, 23, -22, 9); c.closePath();
        fillSculpted(c, 0, 6, 28, 15, '#CC5E70', '#F28E9E', '#8A3444', { seed: 272 });
      });
      cell(2, 2, c => {
        c.beginPath();
        c.moveTo(-24, -7); c.quadraticCurveTo(0, -2, 24, -7);
        c.quadraticCurveTo(26, 20, 0, 24); c.quadraticCurveTo(-26, 20, -24, -7); c.closePath();
        fillSculpted(c, 0, 8, 26, 18, '#5E1C28', '#7E2B3A', '#380D15', { seed: 273 });
        c.beginPath(); c.ellipse(0, 16, 14, 6, 0, 0, TAU);
        fillSculpted(c, 0, 16, 14, 6, '#EA7686', '#FFA4B0', '#B04656', { seed: 274 });
        c.beginPath(); c.roundRect(-15, -6, 30, 7, 3);
        fillSculpted(c, 0, -2, 15, 4, '#FAF6F0', '#FFFFFF', '#D6CEC4', { seed: 275 });
      });
      cell(3, 2, c => {
        c.beginPath(); c.ellipse(0, 4, 15, 19, 0, 0, TAU);
        fillSculpted(c, 0, 4, 15, 19, '#C65C6E', '#EE8A9A', '#863242', { seed: 276 });
        c.beginPath(); c.ellipse(0, 5, 9, 11.5, 0, 0, TAU);
        fillSculpted(c, 0, 5, 9, 12, '#4E1620', '#6E2430', '#2B0910', { seed: 277 });
      });
      cell(4, 2, c => {
        c.beginPath();
        c.moveTo(-30, -7); c.quadraticCurveTo(0, -3, 30, -7);
        c.quadraticCurveTo(30, 22, 0, 26); c.quadraticCurveTo(-30, 22, -30, -7); c.closePath();
        fillSculpted(c, 0, 9, 31, 18, '#5A1B26', '#7A2A38', '#360C14', { seed: 278 });
        c.beginPath(); c.roundRect(-20, -6, 40, 8, 3.5);
        fillSculpted(c, 0, -2, 20, 5, '#FBF8F2', '#FFFFFF', '#D4CCC2', { seed: 279 });
        c.beginPath(); c.ellipse(0, 17, 16, 6.5, 0, 0, TAU);
        fillSculpted(c, 0, 17, 16, 7, '#EC7888', '#FFA6B2', '#B04656', { seed: 280 });
      });

      // Row 3: Replacement Eyes & Brows ([0..4, 3])
      const drawJennaEyes = mode => c => {
        for (const sgn of [-1, 1]) {
          const ex = sgn * 32;
          if (mode === 'closed') {
            c.beginPath();
            c.moveTo(ex - 16, 2); c.quadraticCurveTo(ex, 11, ex + 16, 2);
            c.quadraticCurveTo(ex + 16, -4, ex, 3); c.quadraticCurveTo(ex - 16, -4, ex - 16, 2);
            c.closePath();
            fillSculpted(c, ex, 4, 16, 7, '#462C1B', '#6A462E', '#26160C', { seed: 285 + sgn });
            continue;
          }
          const ry = mode === 'half' ? 11 : 17;
          c.beginPath(); c.ellipse(ex, 0, 16, ry, 0, 0, TAU);
          fillSculpted(c, ex, 0, 16, ry, '#FAF6EE', '#FFFFFF', '#CFC6BC', { seed: 287 + sgn });
          c.beginPath(); c.arc(ex - sgn * 1.5, 1, 9.8, 0, TAU);
          fillSculpted(c, ex, 1, 10, 10, '#5C351E', '#8A5434', '#341B0D', { seed: 289 + sgn });
          c.fillStyle = '#1C100D'; c.beginPath(); c.arc(ex - sgn * 1.5, 1, 4.8, 0, TAU); c.fill();
          c.fillStyle = '#FFFDF8'; c.beginPath(); c.arc(ex - 4, -3.5, 3.2, 0, TAU); c.fill();
          if (mode === 'half') {
            c.beginPath(); c.ellipse(ex, -6, 17, 8, 0, Math.PI, TAU); c.closePath();
            fillSculpted(c, ex, -8, 17, 8, '#DFB197', '#F6CEB6', '#B58368', { seed: 291 + sgn });
          }
        }
      };
      cell(0, 3, drawJennaEyes('open'));
      cell(1, 3, drawJennaEyes('half'));
      cell(2, 3, drawJennaEyes('closed'));
      cell(3, 3, c => {
        for (const sgn of [-1, 1]) {
          c.beginPath(); c.ellipse(sgn * 32, 0, 17, 5, sgn * -0.10, 0, TAU);
          fillSculpted(c, sgn * 32, 0, 17, 5, '#4A2F1D', '#6E4930', '#2B1A0F', { seed: 294 + sgn });
        }
      });
      cell(4, 3, c => {
        for (const sgn of [-1, 1]) {
          c.beginPath(); c.ellipse(sgn * 32, -5, 17, 5.5, sgn * -0.24, 0, TAU);
          fillSculpted(c, sgn * 32, -5, 17, 6, '#4A2F1D', '#6E4930', '#2B1A0F', { seed: 297 + sgn });
        }
      });
    });

    return { samiUrl, jennaUrl };
  });

  for (const [name, url] of [['sami_clay_sheet.png', sheets.samiUrl], ['jenna_felt_sheet.png', sheets.jennaUrl]]) {
    const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    writeFileSync(join(RAW_DIR, name), buf);
    console.log(`Sculpted raw sheet → ${name} (${(buf.length / 1024).toFixed(1)} KB)`);
  }
} finally {
  await browser.close();
}
