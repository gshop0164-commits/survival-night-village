// Desa Malam — everything the eye sees: the meadow, the village, the
// day-night light, the creatures, and the HUD in the world's own art.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, TILE, TOWER_RANGE } from './config.js';
import { inventorySlots } from './inventory.js';

const SKY_DAY = { r: 135, g: 206, b: 235 };
const SKY_DUSK = { r: 232, g: 138, b: 90 };
const SKY_NIGHT = { r: 16, g: 20, b: 44 };

/** Blend two colours by t (0..1). */
function mix(a, b, t) {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  };
}

/** The sky colour for a clock value 0..1 (0 dawn, 0.5 dusk, 0.75 midnight). */
export function skyColor(clock) {
  if (clock < 0.42) return SKY_DAY;
  if (clock < 0.55) return mix(SKY_DAY, SKY_DUSK, (clock - 0.42) / 0.13);
  if (clock < 0.62) return mix(SKY_DUSK, SKY_NIGHT, (clock - 0.55) / 0.07);
  if (clock < 0.9) return SKY_NIGHT;
  return mix(SKY_NIGHT, SKY_DAY, (clock - 0.9) / 0.1);
}

function rgb(c, alpha = 1) {
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

/** Draw one tree, swaying gently in the wind. */
function drawTree(ctx, node, time) {
  const sway = Math.sin(time * 1.4 + node.phase) * 2.5 * node.size;
  const s = node.size;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(node.x - 3 * s, node.y - 4 * s, 6 * s, 22 * s);
  ctx.fillStyle = node.amount > 0 ? '#2f7a33' : '#5a7a4a';
  ctx.beginPath();
  ctx.arc(node.x + sway, node.y - 22 * s, 20 * s, 0, Math.PI * 2);
  ctx.arc(node.x - 12 * s + sway, node.y - 8 * s, 13 * s, 0, Math.PI * 2);
  ctx.arc(node.x + 12 * s + sway, node.y - 8 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  if (node.amount > 0) {
    ctx.fillStyle = '#e8c34a';
    ctx.beginPath();
    ctx.arc(node.x - 8 * s + sway, node.y - 26 * s, 2.5, 0, Math.PI * 2);
    ctx.arc(node.x + 9 * s + sway, node.y - 16 * s, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, node) {
  const s = node.size;
  ctx.fillStyle = node.amount > 0 ? '#8d97a3' : '#6d7680';
  ctx.beginPath();
  ctx.ellipse(node.x, node.y, 18 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(node.x - 5 * s, node.y - 5 * s, 7 * s, 4 * s, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawWheatNode(ctx, node, time) {
  const sway = Math.sin(time * 2 + node.phase) * 3;
  ctx.strokeStyle = node.amount > 0 ? '#e8c34a' : '#a8893f';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    const bx = node.x + i * 6 + sway * (i / 3);
    ctx.beginPath();
    ctx.moveTo(bx, node.y + 8);
    ctx.quadraticCurveTo(bx + sway, node.y - 6, bx + sway * 1.6, node.y - 16);
    ctx.stroke();
    ctx.fillStyle = '#f2d96b';
    ctx.beginPath();
    ctx.ellipse(bx + sway * 1.6, node.y - 18, 3, 5, sway * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBerry(ctx, node, time) {
  const bob = Math.sin(time * 2 + node.phase) * 1.5;
  ctx.fillStyle = '#3d6b2f';
  ctx.beginPath();
  ctx.arc(node.x, node.y, 14, 0, Math.PI * 2);
  ctx.fill();
  if (node.amount > 0) {
    ctx.fillStyle = '#d94f6a';
    for (let i = 0; i < 3; i++) {
      const a = node.phase + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(node.x + Math.cos(a) * 7, node.y + Math.sin(a) * 6 + bob, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draw one building: fence, watch tower or farm. */
function drawBuilding(ctx, b, time) {
  if (b.type === 'fence') {
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(b.x - 20, b.y - 10, 40, 7);
    ctx.fillRect(b.x - 20, b.y + 3, 40, 7);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(b.x - 20, b.y - 16, 6, 28);
    ctx.fillRect(b.x + 14, b.y - 16, 6, 28);
  } else if (b.type === 'tower') {
    ctx.fillStyle = '#7a4f27';
    ctx.fillRect(b.x - 14, b.y - 8, 28, 26);
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(b.x - 20, b.y - 44, 40, 38);
    ctx.fillStyle = '#5d3a1c';
    ctx.beginPath();
    ctx.moveTo(b.x - 24, b.y - 44);
    ctx.lineTo(b.x, b.y - 62);
    ctx.lineTo(b.x + 24, b.y - 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(b.x, b.y - 26, 4 + Math.sin(time * 3) * 1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // farm: tilled rows, sprouting or golden when grown
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(b.x - 20, b.y - 14, 40, 28);
    ctx.strokeStyle = '#4e3018';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(b.x - 18, b.y + i * 9);
      ctx.lineTo(b.x + 18, b.y + i * 9);
      ctx.stroke();
    }
    if (b.grown) {
      ctx.strokeStyle = '#f2d96b';
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(b.x + i * 7, b.y + 6);
        ctx.lineTo(b.x + i * 7, b.y - 12);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = '#7fc95a';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(b.x + i * 7, b.y + 4);
        ctx.lineTo(b.x + i * 7, b.y - 4);
        ctx.stroke();
      }
    }
  }
  // A cracked building shows its wounds.
  if (b.health < b.maxHealth * 0.5) {
    ctx.strokeStyle = 'rgba(30,16,8,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x - 10, b.y - 8);
    ctx.lineTo(b.x + 4, b.y + 6);
    ctx.stroke();
  }
}

/** Draw one night creature, eyes glowing in the dark. */
function drawCreature(ctx, c, time) {
  const s = c.scale;
  const bob = Math.abs(Math.sin(c.phase)) * 3;
  ctx.fillStyle = c.flash > 0 ? '#ffffff' : c.color;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - 10 * s - bob, 17 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears or horns by kind.
  ctx.beginPath();
  ctx.moveTo(c.x - 12 * s, c.y - 18 * s - bob);
  ctx.lineTo(c.x - 8 * s, c.y - 28 * s - bob);
  ctx.lineTo(c.x - 4 * s, c.y - 18 * s - bob);
  ctx.moveTo(c.x + 12 * s, c.y - 18 * s - bob);
  ctx.lineTo(c.x + 8 * s, c.y - 28 * s - bob);
  ctx.lineTo(c.x + 4 * s, c.y - 18 * s - bob);
  ctx.fill();
  // Legs mid-prowl.
  ctx.strokeStyle = c.flash > 0 ? '#ffffff' : c.color;
  ctx.lineWidth = 4 * s;
  const step = Math.sin(c.phase) * 5;
  ctx.beginPath();
  ctx.moveTo(c.x - 9 * s, c.y - 2 * s);
  ctx.lineTo(c.x - 9 * s + step, c.y + 6 * s);
  ctx.moveTo(c.x + 9 * s, c.y - 2 * s);
  ctx.lineTo(c.x + 9 * s - step, c.y + 6 * s);
  ctx.stroke();
  // Glowing eyes face the village.
  ctx.fillStyle = c.eye;
  ctx.beginPath();
  ctx.arc(c.x - 6 * s, c.y - 12 * s - bob, 2.6, 0, Math.PI * 2);
  ctx.arc(c.x + 6 * s, c.y - 12 * s - bob, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Health bar when hurt.
  if (c.health < c.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(c.x - 16, c.y - 36 * s - bob, 32, 5);
    ctx.fillStyle = '#ff5a4e';
    ctx.fillRect(c.x - 16, c.y - 36 * s - bob, 32 * (c.health / c.maxHealth), 5);
  }
}

/** Draw the villager: cloak, hat, axe, and a gathering swing. */
function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(time * 2) * 1;
  const swing = p.swing > 0 ? Math.sin((0.22 - p.swing) / 0.22 * Math.PI) * -0.9 : 0;
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, bob + 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body.
  ctx.fillStyle = '#3e6b8f';
  ctx.beginPath();
  ctx.moveTo(-11, 12);
  ctx.quadraticCurveTo(-13, -6, 0, -10);
  ctx.quadraticCurveTo(13, -6, 11, 12);
  ctx.closePath();
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c34a';
  ctx.beginPath();
  ctx.ellipse(0, -18, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-6, -28, 12, 10);
  // Axe in hand, swinging while gathering.
  ctx.save();
  ctx.translate(12 * p.facing, 0);
  ctx.rotate(swing * p.facing);
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(6 * p.facing, -14);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.moveTo(6 * p.facing, -14);
  ctx.lineTo(14 * p.facing, -10);
  ctx.lineTo(6 * p.facing, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** A small bar: label, fill colour and a number. */
function drawBar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, Math.max(0, (w - 6) * Math.max(0, Math.min(1, frac))), h - 6, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 10, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 10, y + h / 2 + 0.5);
}

/** The HUD: health, hunger, clock, inventory and build menu. */
function drawHud(ctx, state) {
  const { player, inv, clock, isNight, night, day, message, buildChoice } = state;
  ctx.textBaseline = 'middle';

  // Top-left: health and hunger.
  drawBar(ctx, 16, 16, 230, 26, player.health / 100, '#e05252', '❤ Sehat', `${Math.ceil(player.health)}`);
  drawBar(ctx, 16, 48, 230, 26, player.hunger / 100, '#e8a13c', '🍗 Lapar', `${Math.ceil(player.hunger)}`);

  // Top-centre: the clock of the day.
  const clockLabel = isNight ? `🌙 Malam ${night}` : `☀️ Hari ${day}`;
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - 130, 16, 260, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clockLabel, VIEW_W / 2, 32);
  // Clock arc: a full ring is a full day.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(VIEW_W / 2 + 108, 31, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = isNight ? '#9d7bff' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2 + 108, 31, 9, -Math.PI / 2, -Math.PI / 2 + clock * Math.PI * 2);
  ctx.stroke();

  // Top-right: score — nights survived and creatures slain.
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 246, 16, 230, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Malam bertahan: ${state.nightsSurvived}`, VIEW_W - 232, 34);
  ctx.fillText(`Makhluk dikalahkan: ${state.slain}`, VIEW_W - 232, 58);

  // Bottom-left: inventory slots.
  const slots = inventorySlots(inv);
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.beginPath();
  ctx.roundRect(16, VIEW_H - 66, 54 * slots.length + 16, 50, 10);
  ctx.fill();
  slots.forEach((slot, i) => {
    const x = 24 + i * 54;
    const y = VIEW_H - 58;
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.roundRect(x, y, 34, 34, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(slot.count), x + 17, y + 18);
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(slot.label, x + 17, y + 44);
  });

  // Bottom-right: build menu.
  const builds = [
    { key: '1', name: 'Pagar', cost: '4 kayu' },
    { key: '2', name: 'Menara', cost: '8 kayu 4 batu' },
    { key: '3', name: 'Ladang', cost: '3 kayu 2 batu' },
  ];
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 316, VIEW_H - 66, 300, 50, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  builds.forEach((b, i) => {
    const x = VIEW_W - 304 + i * 100;
    const chosen = buildChoice === ['fence', 'tower', 'farm'][i];
    ctx.fillStyle = chosen ? '#ffd23e' : '#ffffff';
    ctx.fillText(`[${b.key}] ${b.name}`, x, VIEW_H - 50);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(b.cost, x, VIEW_H - 32);
    ctx.font = 'bold 13px system-ui, sans-serif';
  });

  // A message line above the build menu.
  if (message) {
    ctx.fillStyle = 'rgba(10,14,20,0.72)';
    const w = ctx.measureText(message).width + 28;
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - w / 2, VIEW_H - 108, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, VIEW_W / 2, VIEW_H - 92);
  }

  // Gathering progress ring over the player is drawn in world space.
  if (player.gatherTarget) {
    ctx.fillStyle = 'rgba(10,14,20,0.72)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - 90, VIEW_H - 158, 180, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Mengumpulkan…', VIEW_W / 2, VIEW_H - 145);
  }
}

/** Draw the title screen over a quiet morning village. */
function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,24,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('DESA MALAM', VIEW_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Bertahanlah sampai fajar. Bangun desamu di siang hari,', VIEW_W / 2, 250);
  ctx.fillText('hadapi gerombolan malam, dan jangan sampai kelaparan.', VIEW_W / 2, 284);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('WASD / Panah — bergerak      E / Klik — mengumpulkan', VIEW_W / 2, 360);
  ctx.fillText('1 / 2 / 3 — pagar, menara, ladang      Q — makan', VIEW_W / 2, 390);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const pulse = 0.6 + Math.sin(state.time * 3) * 0.4;
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.fillText('Tekan ENTER atau klik untuk mulai', VIEW_W / 2, 470);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Sebuah permainan bertahan hidup asli — seni, nama, dan suara dibuat sendiri.', VIEW_W / 2, 540);
}

/** Draw the game-over screen with the run's story. */
function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(8,8,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a4e';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(state.won ? 'FAJAR TIBA!' : 'DESA JATUH…', VIEW_W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(
    state.won
      ? `Desa Malam bertahan ${state.nightsSurvived} malam. Matahari terbit lagi.`
      : `Sang penjaga desa gugur di malam ke-${state.night}.`,
    VIEW_W / 2, 280,
  );
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`Malam bertahan: ${state.nightsSurvived}    Makhluk dikalahkan: ${state.slain}    Terkumpul: ${state.player.gathered}`, VIEW_W / 2, 350);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '18px system-ui, sans-serif';
  const pulse = 0.6 + Math.sin(state.time * 3) * 0.4;
  ctx.fillStyle = `rgba(255,255,255,${pulse})`;
  ctx.fillText('Tekan R untuk bermain lagi', VIEW_W / 2, 430);
}

/**
 * Draw the whole frame: world in camera space, then the night overlay,
 * then the HUD and any screen on top.
 */
export function render(ctx, state, camera) {
  const { world, player, creatures, buildings, time } = state;
  const sky = skyColor(state.clock);
  ctx.fillStyle = rgb(sky);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Meadow with soft patches.
  ctx.fillStyle = state.isNight ? '#2c4a26' : '#5da24a';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = state.isNight ? '#33552c' : '#69b257';
  for (let i = 0; i < 40; i++) {
    const px = (i * 211.7) % WORLD_W;
    const py = (i * 149.3) % WORLD_H;
    ctx.beginPath();
    ctx.ellipse(px, py, 90, 46, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // World border: a dark forest edge.
  ctx.strokeStyle = '#24401f';
  ctx.lineWidth = 26;
  ctx.strokeRect(0, 0, WORLD_W, WORLD_H);

  // Village heart: the well and the hearth.
  const c = world.center;
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 62, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d97a3';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a4a5a';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hearth fire glows at night.
  if (state.isNight) {
    const flicker = 26 + Math.sin(time * 7) * 6;
    ctx.fillStyle = `rgba(255,170,60,${0.35 + Math.sin(time * 9) * 0.08})`;
    ctx.beginPath();
    ctx.arc(c.x + 34, c.y + 18, flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(c.x + 34, c.y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Resource nodes, sorted so nearer ones draw over farther ones.
  const drawables = [];
  for (const n of world.nodes) {
    if (n.amount > 0) drawables.push({ y: n.y, draw: () => {
      if (n.kind === 'tree') drawTree(ctx, n, time);
      else if (n.kind === 'rock') drawRock(ctx, n);
      else if (n.kind === 'wheat') drawWheatNode(ctx, n, time);
      else drawBerry(ctx, n, time);
    } });
  }
  for (const b of buildings) drawables.push({ y: b.y, draw: () => drawBuilding(ctx, b, time) });
  for (const cr of creatures) drawables.push({ y: cr.y, draw: () => drawCreature(ctx, cr, time) });
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Tower arrows in flight.
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 2.5;
  for (const b of buildings) {
    for (const a of b.arrows) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + (a.tx - a.x) * 0.04, a.y + (a.ty - a.y) * 0.04);
      ctx.stroke();
    }
  }

  // Build ghost: where the chosen building would land.
  if (state.buildChoice && state.phase === 'playing') {
    const cell = { x: Math.round(state.mouseWorld.x / TILE) * TILE, y: Math.round(state.mouseWorld.y / TILE) * TILE };
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(cell.x - 20, cell.y - 20, 40, 40);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.strokeRect(cell.x - 20, cell.y - 20, 40, 40);
    if (state.buildChoice === 'tower') {
      ctx.strokeStyle = 'rgba(255,210,62,0.35)';
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, TOWER_RANGE, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();

  // Dusk and night darken the world; the village heart stays lit.
  const darkness = state.clock > 0.5 && state.clock < 0.62
    ? (state.clock - 0.5) / 0.12
    : state.clock >= 0.62 && state.clock < 0.9
      ? 1
      : state.clock >= 0.9
        ? 1 - (state.clock - 0.9) / 0.1
        : 0;
  if (darkness > 0) {
    ctx.fillStyle = `rgba(8,10,30,${darkness * 0.45})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Stars and the moon shine over the darkened world at night.
  if (state.clock > 0.55 && state.clock < 0.92) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 173.3) % VIEW_W;
      const sy = (i * 97.7) % 300;
      const tw = 0.4 + Math.abs(Math.sin(time * 2 + i)) * 0.6;
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.arc(VIEW_W - 140, 110, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8,10,30,0.85)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 128, 102, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.phase === 'playing' || state.phase === 'over') drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'over') drawGameOver(ctx, state);
}
