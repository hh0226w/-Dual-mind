GAME_CONFIG.ASSETS.images.arrowSheet = "assets/characters/provided/arrows.png";
GAME_CONFIG.ASSETS.images.riftSheet = "assets/characters/provided/rift_fx.png";
GAME_CONFIG.ASSETS.images.starFlameFx = "assets/characters/provided/star_flame_fx.png";
function drawStarFlameFx(ctx,persona,x,y,dir,time,kind = "shot",ult = false) {
  const img = IMG.starFlameFx;
  if (!img) return false;
  const row = ult ? 2 : persona === "blue" ? 0 : 1;
  const f = Math.floor(time*12)%4;
  const w = ult ? 260 : kind === "attack" ? 155 : 110;
  const h = w*112/192;
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.drawImage(img,f*192,row*112,192,112,-w/2,-h/2,w,h);
  ctx.restore();return true;
}
function fighterIcon(name,fighter,persona) {
  return IMG[formIconKey(name,fighter,persona)] ||
    IMG["icon"+name[0].toUpperCase()+name.slice(1)];
}
function isBowNormal(fighter,persona) { return fighter === "sakuraRift" && persona === "blue"; }
function makeBowArrow(x,y,dir,atk,def) {
  const heavy = Boolean(atk.heavy);
  return { arrow:true, normalArrow:true, heavy, isUlt:false, x:x+dir*24, y:y-80,
    vx:dir*(heavy?880:760), dir, dmg:Math.max(1,Math.round(def[atk.dmgKey]*atk.dmgMult*MELEE_PACE_MULT)),
    radius:heavy ? 15 : 8, time:0, life:heavy ? .95 : .85, pierce:false, hitIds:new Set(), ep:atk.epGain };
}
function sweptArrowHit(x0,x1,target,halfWidth) {
  return Math.min(x0,x1)-halfWidth <= target && Math.max(x0,x1)+halfWidth >= target;
}
function drawArrowCell(ctx, row, frame, x, y, w, h) {
  const img = IMG.arrowSheet;
  if (!img) return false;
  ctx.drawImage(img, (frame % 4) * 192, row * 112, 192, 112, x - w/2, y - h/2, w, h);
  return true;
}
function drawArrowProjectile(ctx, x, y, dir, time, charged) {
  if (!IMG.arrowSheet) return false;
  ctx.save(); ctx.translate(x,y); ctx.scale(dir,1);
  const f = Math.floor(time * 12) % 3;
  const row = charged ? 1 : 0;
  ctx.globalAlpha = .35;
  drawArrowCell(ctx,row,f,-24,0,charged ? 120 : 90,charged ? 50 : 38);
  ctx.globalAlpha = 1;
  drawArrowCell(ctx,row,f,12,0,charged ? 154 : 125,charged ? 84 : 68);
  ctx.restore(); return true;
}
function drawArrowBurst(ctx, x, y, dir, time, duration, muzzle = false) {
  const f = Math.min(3,Math.floor(time / duration * 4));
  ctx.save(); ctx.translate(x,y); ctx.scale(dir,1);
  ctx.globalAlpha = Math.max(0,1 - time / duration * .65);
  const size = (muzzle ? 60 : 85) + f * 12;
  drawArrowCell(ctx,muzzle ? 4 : 3,f,0,0,size * 192 / 112,size);
  ctx.restore();
}
function drawRiftCell(ctx,row,frame,w,h) {
  if (!IMG.riftSheet) return false;
  ctx.drawImage(IMG.riftSheet,(frame % 4)*192,row*112,192,112,-w/2,-h/2,w,h);
  return true;
}
function drawRiftProjectile(ctx,x,y,dir,time,charged) {
  if (!IMG.riftSheet) return false;
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  drawRiftCell(ctx,charged ? 4 : 0,Math.floor(time*10)%4,charged ? 190 : 140,charged ? 135 : 82);
  ctx.restore();return true;
}
function drawRiftBurst(ctx,x,y,dir,time,duration,muzzle=false) {
  if (!IMG.riftSheet) return;
  const f=Math.min(3,Math.floor(time/duration*4));
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.globalAlpha=1-time/duration*.55;
  drawRiftCell(ctx,muzzle ? 1 : 3,f,145+f*15,85+f*9);
  if (!muzzle && f < 3) drawRiftCell(ctx,2,f,100+f*18,66+f*10);
  ctx.restore();
}
function drawFighterAttackVfx(ctx,x,y,dir,phase,heavy,persona) {
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.globalAlpha=Math.max(0,1-phase);
  const f=Math.min(3,Math.floor(phase*4));
  if (persona === "red") drawRiftCell(ctx,0,f,heavy ? 170 : 120,heavy ? 95 : 70);
  else drawArrowCell(ctx,0,f,20,0,heavy ? 130 : 95,heavy ? 72 : 54);
  ctx.restore();
}
