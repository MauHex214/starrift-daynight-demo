/*
 * StarRift / HatchPal Demo v2 — 独立分层奇幻技能特效模块 (window.HeroDemoVFX)
 * 按武器流派严格分层（西方骑士长剑纯物理 10 招 + 法杖元素 3 招）：
 *
 * 【西方骑士长剑 · 纯物理 10 招（S01–S10，80 帧手绘冷银白/钢青 RGBA Flipbook + hybrid 混合模式）】
 *   S01. 十字迅斩 (cross_slash)            · 对称双斜刃近身二连
 *   S02. 真空裂风波 (sonic_blade_wave)     · 脱手贴地竖波远距穿透
 *   S03. 苍风旋进斩 (cyclone_advance)      · 2.5D 前后拆绘旋风 360° 群清
 *   S04. 秋沙连刺雨 (sword_rain_flurry)    · 高频银针雨 + 2 尊钢青残影 + 螺旋涡锥终结
 *   S05. 天翔连环破 (aether_knight_waltz)  · 离地 Z↑42 腾跃 + 90° 竖轮空翻 + 俯冲爆
 *   S06. 散华扇影刃 (fan_blade_volley)     · 三叉 60° 扇面中距齐射
 *   S07. 燕翼破阵冲 (vanguard_wedge_charge)· 全速破阵冲锋 + V 形双翼风压罩
 *   S08. 游隼折影闪 (zigzag_phantom_blitz) · 三段锐角 2D 折闪 + 3 尊拐点残影
 *   S09. 旋轮御风斩 (hover_whirl_disc)     · 脱手悬停锯齿轮 4 段牵引绞杀 + 收爆
 *   S10. 八方剑气震 (radial_starburst_pulse)· 2.5D 前后拆绘 360° 八向笔直尖刺强震退
 *
 * 【法杖流派 · Staff（原样保留 3 招元素法术）】
 *   - Lv.5 星晶裂地 (castCrystalCleave)
 *   - Lv.8 浮游星刃 (castOrbitBlades)
 *   - Lv.12 苍穹陨星 (castMeteorStarfall)
 *
 * 导出核心接口：
 *   SWORD_10_SKILLS / SWORD_FLIPBOOK_SPECS / DEFAULT_SKILL_FEEL / DEFAULT_SKILL_TUNING
 *   VFX_BLEND_MODES / evalSkillFeelMotion(skillKey, elapsedMs, facing, clampFn, feelOverride)
 *   createVFXManager() -> {
 *     castSwordSkill(skillKey, hero, opts), castCrossSlash..castRadialStarburstPulse,
 *     castCrystalCleave / castOrbitBlades / castMeteorStarfall,
 *     setSkillFeel / getSkillFeel / resetSkillFeel / setSkillTuning / getSkillTuning / resetSkillTuning,
 *     formatFullSkillTuning / formatAllFullTuning / previewSwordSkillAtProgress,
 *     update / drawSkyDim / drawGroundLayer / drawMidLayerBehindHero / drawFrontLayer / clear
 *   }
 *     getSkyDimAlpha(),
 *     spawnImpactSpark(x, y, color, scale),
 *     clear()
 *   }
 */
(function (globalScope) {
  'use strict';

  const TAU = Math.PI * 2;

  // ── 10 套 80 帧纯物理西方骑士长剑手绘赛璐璐特效 Flipbook 预加载中枢（统一 320×280 RGBA，浏览器自动加载，Node 无头环境回退） ──
  const VFX_ASSET_BASE = './hero_v2_demo_assets/';
  const SWORD_FLIPBOOK_SPECS = {
    cross_slash:     { prefix: 'vfx_sword_cross_slash_',     frames: 8, w: 320, h: 280, ax: 160, ay: 140 },
    sonic_wave:      { prefix: 'vfx_sword_sonic_wave_',      frames: 8, w: 320, h: 280, ax: 160, ay: 240 },
    phys_cyclone:    { prefix: 'vfx_sword_phys_cyclone_',    frames: 8, w: 320, h: 280, ax: 160, ay: 140 },
    rain_flurry:     { prefix: 'vfx_sword_rain_flurry_',     frames: 8, w: 320, h: 280, ax: 160, ay: 140 },
    aether_waltz:    { prefix: 'vfx_sword_aether_waltz_',    frames: 8, w: 320, h: 280, ax: 160, ay: 150 },
    fan_volley:      { prefix: 'vfx_sword_fan_volley_',      frames: 8, w: 320, h: 280, ax: 110, ay: 140 },
    wedge_charge:    { prefix: 'vfx_sword_wedge_charge_',    frames: 8, w: 320, h: 280, ax: 195, ay: 140 },
    zigzag_blitz:    { prefix: 'vfx_sword_zigzag_blitz_',    frames: 8, w: 320, h: 280, ax: 160, ay: 140 },
    whirl_disc:      { prefix: 'vfx_sword_whirl_disc_',      frames: 8, w: 320, h: 280, ax: 160, ay: 140 },
    starburst_pulse: { prefix: 'vfx_sword_starburst_pulse_', frames: 8, w: 320, h: 280, ax: 160, ay: 140 },
  };

  // ── SOP v2.2/v2.3 拆层资产注册表（S01 10帧 + S02 10帧 + S05 16帧 + 三档手绘赛璐璐地尘 14帧 = 50 帧） ──
  const S05_V2_ASSET_SPECS = {
    s05v2_p1_uppercut:   { prefix: 'vfx_s05v2_p1_uppercut_',   frames: 4, w: 384, h: 320, ax: 192, ay: 160 },
    s05v2_p2_vertwheel:  { prefix: 'vfx_s05v2_p2_vertwheel_',  frames: 6, w: 360, h: 360, ax: 180, ay: 180 },
    s05v2_p3_diveimpact: { prefix: 'vfx_s05v2_p3_diveimpact_', frames: 6, w: 480, h: 320, ax: 240, ay: 212 },
    aux_cel_kick:        { prefix: 'vfx_aux_cel_kick_',        frames: 4, w: 240, h: 160, ax: 188, ay: 132, isOpaqueCel: true, baseW: 192, baseH: 128 },
    aux_cel_wind:        { prefix: 'vfx_aux_cel_wind_',        frames: 4, w: 256, h: 256, ax: 128, ay: 128, isOpaqueCel: true, baseW: 204, baseH: 204 },
    aux_cel_dust:        { prefix: 'vfx_aux_cel_dust_',        frames: 6, w: 320, h: 180, ax: 160, ay: 108, isOpaqueCel: true, baseW: 420, baseH: 236 },
  };

  const S01_S02_V2_ASSET_SPECS = {
    s01v2_p1_rise:       { prefix: 'vfx_s01v2_p1_rise_',       frames: 4, w: 448, h: 256, ax: 196, ay: 148 },
    s01v2_p2_cross:      { prefix: 'vfx_s01v2_p2_cross_',      frames: 6, w: 448, h: 256, ax: 224, ay: 134 },
    s02v2_p1_launch:     { prefix: 'vfx_s02v2_p1_launch_',     frames: 4, w: 448, h: 256, ax: 196, ay: 136 },
    s02v2_p2_wave:       { prefix: 'vfx_s02v2_p2_wave_',       frames: 6, w: 448, h: 256, ax: 268, ay: 128 },
    s03v2_p1_gather:     { prefix: 'vfx_s03v2_p1_gather_',     frames: 4, w: 384, h: 224, ax: 192, ay: 112, splitY: 112 },
    s03v2_p3_burst:      { prefix: 'vfx_s03v2_p3_burst_',      frames: 6, w: 448, h: 256, ax: 224, ay: 128, splitY: 128 },
    s04v31_thrust_a:     { prefix: 'vfx_s04v31_thrust_a_',     frames: 4, w: 384, h: 224, ax: 84,  ay: 112 },
    s04v31_thrust_b:     { prefix: 'vfx_s04v31_thrust_b_',     frames: 4, w: 384, h: 224, ax: 84,  ay: 112 },
    hit_cel_star:        { prefix: 'vfx_hit_cel_star_',        frames: 4, w: 160, h: 160, ax: 80,  ay: 80  },
  };

  const SOP_V2_ASSET_SPECS = Object.assign({}, S05_V2_ASSET_SPECS, S01_S02_V2_ASSET_SPECS);
  const SOP_V2_UPGRADED_SKILLS = ['cross_slash', 'sonic_blade_wave', 'cyclone_advance', 'sword_rain_flurry', 'aether_knight_waltz'];

  // 统一 A/B 对照模式表（S01 / S02 / S03 / S04 / S05 默认全部启用 'v2' 工业样板，支持逐招独立切回 'v1' 旧 8 帧单轨对照）
  const skillVersionModes = {
    cross_slash: 'v2',
    sonic_blade_wave: 'v2',
    cyclone_advance: 'v2',
    sword_rain_flurry: 'v2',
    aether_knight_waltz: 'v2',
  };

  function normUpgradedSkillKey(rawKey) {
    if (rawKey === 'S01' || rawKey === 'cross_slash') return 'cross_slash';
    if (rawKey === 'S02' || rawKey === 'sonic_blade_wave') return 'sonic_blade_wave';
    if (rawKey === 'S03' || rawKey === 'cyclone_advance') return 'cyclone_advance';
    if (rawKey === 'S04' || rawKey === 'sword_rain_flurry' || rawKey === 'thrust') return 'sword_rain_flurry';
    if (rawKey === 'S05' || rawKey === 'aether_knight_waltz') return 'aether_knight_waltz';
    return null;
  }

  function setSkillVersionModeGlobal(skillKey, mode) {
    const k = normUpgradedSkillKey(skillKey);
    if (!k) return 'v1';
    skillVersionModes[k] = (mode === 'v1') ? 'v1' : 'v2';
    return skillVersionModes[k];
  }

  function getSkillVersionModeGlobal(skillKey) {
    const k = normUpgradedSkillKey(skillKey);
    return k ? skillVersionModes[k] : 'v1';
  }

  function getAllSkillVersionModesGlobal() {
    return Object.assign({}, skillVersionModes);
  }

  function setAetherModeGlobal(mode) {
    return setSkillVersionModeGlobal('aether_knight_waltz', mode);
  }

  function getAetherModeGlobal() {
    return getSkillVersionModeGlobal('aether_knight_waltz');
  }

  const flipbookBank = {
    cross_slash: [],
    sonic_wave: [],
    phys_cyclone: [],
    rain_flurry: [],
    aether_waltz: [],
    fan_volley: [],
    wedge_charge: [],
    zigzag_blitz: [],
    whirl_disc: [],
    starburst_pulse: [],
    // SOP v2.2–v2.10 独立子特效与三档手绘硬边赛璐璐地尘库（60 帧）
    s01v2_p1_rise: [],
    s01v2_p2_cross: [],
    s02v2_p1_launch: [],
    s02v2_p2_wave: [],
    s03v2_p1_gather: [],
    s03v2_p3_burst: [],
    s04v31_thrust_a: [],
    s04v31_thrust_b: [],
    hit_cel_star: [],
    s05v2_p1_uppercut: [],
    s05v2_p2_vertwheel: [],
    s05v2_p3_diveimpact: [],
    aux_cel_kick: [],
    aux_cel_wind: [],
    aux_cel_dust: [],
  };
  let flipbookPreloaded = false;

  function ensureFlipbooksPreloaded() {
    if (flipbookPreloaded) return;
    flipbookPreloaded = true;
    if (typeof Image === 'undefined') return;
    const allSpecs = [SWORD_FLIPBOOK_SPECS, SOP_V2_ASSET_SPECS];
    for (let s = 0; s < allSpecs.length; s++) {
      const table = allSpecs[s];
      const keys = Object.keys(table);
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        const spec = table[key];
        const arr = [];
        for (let i = 0; i < spec.frames; i++) {
          const im = new Image();
          im.decoding = 'async';
          im.src = VFX_ASSET_BASE + spec.prefix + i + '.png';
          arr.push(im);
        }
        flipbookBank[key] = arr;
      }
    }
  }

  function getFlipbookFrame(key, frameIdx) {
    const arr = flipbookBank[key];
    if (!arr || !arr.length) return null;
    const idx = Math.max(0, Math.min(arr.length - 1, frameIdx | 0));
    const im = arr[idx];
    if (im && im.complete && im.naturalWidth > 0) return im;
    return null;
  }

  /**
   * 仅测试/工具注入自定义帧集（浏览器中自动由 ensureFlipbooksPreloaded 加载，无需手动调用）
   */
  function setFlipbookBankForTest(key, frames) {
    if (Object.prototype.hasOwnProperty.call(flipbookBank, key) && Array.isArray(frames)) {
      flipbookBank[key] = frames;
    }
  }

  function isFlipbookReady() {
    const keys = Object.keys(SWORD_FLIPBOOK_SPECS);
    let ready = 0;
    let total = 0;
    for (let k = 0; k < keys.length; k++) {
      const spec = SWORD_FLIPBOOK_SPECS[keys[k]];
      total += spec.frames;
      for (let i = 0; i < spec.frames; i++) {
        if (getFlipbookFrame(keys[k], i)) ready++;
      }
    }
    const v2Keys = Object.keys(S05_V2_ASSET_SPECS);
    let s05v2Ready = 0;
    let s05v2Total = 0;
    for (let k = 0; k < v2Keys.length; k++) {
      const spec = S05_V2_ASSET_SPECS[v2Keys[k]];
      s05v2Total += spec.frames;
      for (let i = 0; i < spec.frames; i++) {
        if (getFlipbookFrame(v2Keys[k], i)) s05v2Ready++;
      }
    }
    const allV2Keys = Object.keys(SOP_V2_ASSET_SPECS);
    let sopV2Ready = 0;
    let sopV2Total = 0;
    for (let k = 0; k < allV2Keys.length; k++) {
      const spec = SOP_V2_ASSET_SPECS[allV2Keys[k]];
      sopV2Total += spec.frames;
      for (let i = 0; i < spec.frames; i++) {
        if (getFlipbookFrame(allV2Keys[k], i)) sopV2Ready++;
      }
    }
    return {
      ready,
      total,
      allReady: ready === total && total > 0,
      s05v2Ready,
      s05v2Total,
      s05v2AllReady: s05v2Ready === s05v2Total && s05v2Total > 0,
      sopV2Ready,
      sopV2Total,
      sopV2AllReady: sopV2Ready === sopV2Total && sopV2Total > 0,
    };
  }

  // ── 100% 跨浏览器像素级调色引擎（彻底弃用 WebKit 无效的 ctx.filter，单帧懒重烘 < 1.5ms） ──

  /**
   * 纯函数 RGBA 像素调色核（同时供浏览器离屏 Canvas 与 Node 无头像素测试调用）：
   * - darkEdgeTrim : 削减低亮度暗红/焦黑外缘 Alpha（maxRGB/255 < darkEdgeTrim 平滑归零）
   * - brightness   : 线性亮度乘数 (0.50–1.80)
   * - contrast     : 围绕 128 对比缩放 (0.50–1.80)
   * - saturate     : Rec.709 亮度线性插值饱和度 (0.00–2.00)
   * - hueShift     : 标准 W3C Rec.709 3×3 RGB 色相旋转矩阵 (-180 ~ +180 deg)
   * - warmth       : 冷暖色温偏移 (-40 ~ +40，正暖金橙 / 负清冷天蓝)
   */
  function gradeImageDataPixels(srcData, dstData, cfg) {
    const brightness = typeof cfg.brightness === 'number' ? cfg.brightness : 1.06;
    const contrast = typeof cfg.contrast === 'number' ? cfg.contrast : 1.0;
    const saturate = typeof cfg.saturate === 'number' ? cfg.saturate : 1.0;
    const hueShift = typeof cfg.hueShift === 'number' ? cfg.hueShift : 0;
    const warmth = typeof cfg.warmth === 'number' ? cfg.warmth : 0;
    const trim = typeof cfg.darkEdgeTrim === 'number' ? cfg.darkEdgeTrim : 0.12;

    const hasHue = Math.abs(hueShift) > 0.1;
    let m00 = 1, m01 = 0, m02 = 0;
    let m10 = 0, m11 = 1, m12 = 0;
    let m20 = 0, m21 = 0, m22 = 1;
    if (hasHue) {
      const rad = (hueShift * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      m00 = 0.213 + cosA * 0.787 - sinA * 0.213;
      m01 = 0.715 - cosA * 0.715 - sinA * 0.715;
      m02 = 0.072 - cosA * 0.072 + sinA * 0.928;
      m10 = 0.213 - cosA * 0.213 + sinA * 0.143;
      m11 = 0.715 + cosA * 0.285 + sinA * 0.140;
      m12 = 0.072 - cosA * 0.072 - sinA * 0.283;
      m20 = 0.213 - cosA * 0.213 - sinA * 0.787;
      m21 = 0.715 - cosA * 0.715 + sinA * 0.715;
      m22 = 0.072 + cosA * 0.928 + sinA * 0.072;
    }

    const warmR = warmth * 1.35;
    const warmG = warmth * 0.28;
    const warmB = -warmth * 1.45;
    const trimLow = trim * 0.45;
    const trimSpan = Math.max(0.0001, trim - trimLow);
    const inv255 = 1 / 255;

    const len = srcData.length;
    for (let i = 0; i < len; i += 4) {
      const a = srcData[i + 3];
      if (a === 0) {
        dstData[i] = 0;
        dstData[i + 1] = 0;
        dstData[i + 2] = 0;
        dstData[i + 3] = 0;
        continue;
      }

      let r = srcData[i];
      let g = srcData[i + 1];
      let b = srcData[i + 2];
      let outA = a;

      // 1. 暗红/深暗外缘 Alpha 平滑裁剪
      if (trim > 0.001) {
        const maxC = (r > g ? (r > b ? r : b) : (g > b ? g : b)) * inv255;
        if (maxC < trim) {
          if (maxC <= trimLow) {
            dstData[i] = 0;
            dstData[i + 1] = 0;
            dstData[i + 2] = 0;
            dstData[i + 3] = 0;
            continue;
          }
          const t = (maxC - trimLow) / trimSpan;
          outA = (a * t * t) | 0;
          if (outA <= 0) {
            dstData[i] = 0;
            dstData[i + 1] = 0;
            dstData[i + 2] = 0;
            dstData[i + 3] = 0;
            continue;
          }
        }
      }

      // 2. 亮度线性缩放
      r *= brightness;
      g *= brightness;
      b *= brightness;

      // 3. 围绕 128 对比度缩放
      if (contrast !== 1) {
        r = (r - 128) * contrast + 128;
        g = (g - 128) * contrast + 128;
        b = (b - 128) * contrast + 128;
      }

      // 4. Rec.709 饱和度插值
      if (saturate !== 1) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = lum + (r - lum) * saturate;
        g = lum + (g - lum) * saturate;
        b = lum + (b - lum) * saturate;
      }

      // 5. RGB 3×3 色相旋转矩阵
      if (hasHue) {
        const nr = r * m00 + g * m01 + b * m02;
        const ng = r * m10 + g * m11 + b * m12;
        const nb = r * m20 + g * m21 + b * m22;
        r = nr;
        g = ng;
        b = nb;
      }

      // 6. 冷暖色温偏移
      if (warmth !== 0) {
        r += warmR;
        g += warmG;
        b += warmB;
      }

      dstData[i] = r < 0 ? 0 : (r > 255 ? 255 : (r + 0.5) | 0);
      dstData[i + 1] = g < 0 ? 0 : (g > 255 ? 255 : (g + 0.5) | 0);
      dstData[i + 2] = b < 0 ? 0 : (b > 255 ? 255 : (b + 0.5) | 0);
      dstData[i + 3] = outA;
    }
  }

  function colorGradingSignature(cfg) {
    return `${cfg.brightness.toFixed(2)}|${cfg.contrast.toFixed(2)}|${cfg.saturate.toFixed(2)}|${Math.round(cfg.hueShift)}|${Math.round(cfg.warmth)}|${cfg.darkEdgeTrim.toFixed(2)}`;
  }

  function isIdentityColorGrading(cfg) {
    return (
      Math.abs(cfg.brightness - 1) <= 0.002 &&
      Math.abs(cfg.contrast - 1) <= 0.002 &&
      Math.abs(cfg.saturate - 1) <= 0.002 &&
      Math.abs(cfg.hueShift) <= 0.1 &&
      Math.abs(cfg.warmth) <= 0.1 &&
      cfg.darkEdgeTrim <= 0.002
    );
  }

  // 源像素提取缓存：rawKey -> { srcImg, srcData, w, h }（每张 PNG 仅提取一次）
  const rawFrameDataCache = Object.create(null);
  // 每招独立离屏调色缓存：(namespace|key_frameIdx) -> { srcImg, canvas, ctx, dstImageData, lastSig }
  const gradedFrameCache = Object.create(null);
  let scratchExtractCanvas = null;
  let scratchExtractCtx = null;

  function getGradedFlipbookFrame(key, frameIdx, cfg, cacheNamespace) {
    const raw = getFlipbookFrame(key, frameIdx);
    if (!raw) return null;
    if (!cfg || isIdentityColorGrading(cfg)) return raw;
    // Node 无头环境或无 document 时安全回退原图
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return raw;
    }

    const spec = SWORD_FLIPBOOK_SPECS[key];
    const w = (spec && spec.w) || raw.naturalWidth || 320;
    const h = (spec && spec.h) || raw.naturalHeight || 280;
    const rawKey = key + '_' + frameIdx;
    let rawEntry = rawFrameDataCache[rawKey];
    if (!rawEntry || rawEntry.srcImg !== raw) {
      if (!scratchExtractCanvas) {
        scratchExtractCanvas = document.createElement('canvas');
        scratchExtractCanvas.width = w;
        scratchExtractCanvas.height = h;
        scratchExtractCtx = scratchExtractCanvas.getContext('2d', { willReadFrequently: true });
      }
      if (!scratchExtractCtx) return raw;
      if (scratchExtractCanvas.width !== w || scratchExtractCanvas.height !== h) {
        scratchExtractCanvas.width = w;
        scratchExtractCanvas.height = h;
      }
      scratchExtractCtx.clearRect(0, 0, w, h);
      scratchExtractCtx.drawImage(raw, 0, 0, w, h);
      const srcImgData = scratchExtractCtx.getImageData(0, 0, w, h);
      rawEntry = { srcImg: raw, srcData: srcImgData.data, w, h };
      rawFrameDataCache[rawKey] = rawEntry;
    }

    const ns = cacheNamespace || key;
    const cacheKey = ns + '|' + rawKey;
    let entry = gradedFrameCache[cacheKey];
    if (!entry || entry.srcImg !== raw) {
      const outCanvas = document.createElement('canvas');
      outCanvas.width = w;
      outCanvas.height = h;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) return raw;
      const dstImgData = outCtx.createImageData(w, h);
      entry = {
        srcImg: raw,
        canvas: outCanvas,
        ctx: outCtx,
        dstImageData: dstImgData,
        lastSig: '',
      };
      gradedFrameCache[cacheKey] = entry;
    }

    const sig = colorGradingSignature(cfg);
    if (entry.lastSig !== sig) {
      gradeImageDataPixels(rawEntry.srcData, entry.dstImageData.data, cfg);
      entry.ctx.putImageData(entry.dstImageData, 0, 0);
      entry.lastSig = sig;
    }
    return entry.canvas;
  }

  // 模块载入即触发异步预加载，避免首次施放卡顿或空帧
  ensureFlipbooksPreloaded();

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutQuad(t) {
    const x = clamp(t, 0, 1);
    return 1 - (1 - x) * (1 - x);
  }

  function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    const inv = 1 - x;
    return 1 - inv * inv * inv;
  }

  function easeInCubic(t) {
    const x = clamp(t, 0, 1);
    return x * x * x;
  }

  function easeOutBack(t) {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function quadBezier(p0, p1, p2, t) {
    const inv = 1 - t;
    return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
  }

  function isMobAlive(m) {
    if (!m) return false;
    if (m.alive === false || m.dead === true) return false;
    if (typeof m.hp === 'number' && m.hp <= 0) return false;
    return true;
  }

  // ── 通用高阶图形绘制工具 ──

  function drawFourPointStar(ctx, x, y, rOuter, rInner, rot, fillStyle) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
  }

  function drawRadialGlow(ctx, x, y, r, stops, scaleY) {
    if (r <= 0.5) return;
    ctx.save();
    ctx.translate(x, y);
    if (scaleY && scaleY !== 1) ctx.scale(1, scaleY);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    for (let i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], stops[i][1]);
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /**
   * 丝绸渐隐流光丝带：根据历史轨迹点构造双侧法线渐窄多边形（彻底告别生硬单像素折线）
   */
  function drawTaperedRibbon(ctx, points, maxHalfWidth, startColor, midColor, endColor) {
    const n = points.length;
    if (n < 2) return;
    const leftPts = [];
    const rightPts = [];

    for (let i = 0; i < n; i++) {
      const p = points[i];
      const prev = points[i > 0 ? i - 1 : i];
      const next = points[i < n - 1 ? i + 1 : i];
      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len;
      ty /= len;
      const nx = -ty;
      const ny = tx;
      // 0 = 尾端最细，1 = 剑端最宽
      const frac = i / (n - 1);
      const hw = maxHalfWidth * Math.pow(frac, 1.35);
      leftPts.push({ x: p.x + nx * hw, y: p.y + ny * hw });
      rightPts.push({ x: p.x - nx * hw, y: p.y - ny * hw });
    }

    const head = points[n - 1];
    const tail = points[0];
    const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
    grad.addColorStop(0, endColor);
    grad.addColorStop(0.55, midColor);
    grad.addColorStop(1, startColor);

    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < n; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  /**
   * 锐利动漫新月大弧光多边形：两端尖锐收锋、弧腹厚实饱满（彻底告别等宽圆弧线条）
   */
  function traceCrescentArc(ctx, outerR, thickness, startAng, endAng, steps, peakBias) {
    const n = steps || 28;
    const bias = typeof peakBias === 'number' ? peakBias : 0.52;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = startAng + (endAng - startAng) * t;
      const ox = Math.cos(a) * outerR;
      const oy = Math.sin(a) * outerR;
      if (i === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
    }
    for (let i = n; i >= 0; i--) {
      const t = i / n;
      const a = startAng + (endAng - startAng) * t;
      // 非对称钟形曲线：靠近挥斩前端更厚实，尾端拉长收尖
      const bell = Math.sin(Math.pow(t, bias < 0.5 ? 0.85 : 1.15) * Math.PI);
      const innerR = Math.max(4, outerR - thickness * Math.pow(Math.max(0, bell), 1.25));
      ctx.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    ctx.closePath();
  }

  /**
   * 2.5D 透视椭圆渐窄剑风刀环段（仅绘制 [startAng, endAng] 半环，支持严格拆分主角身后/身前）
   */
  function tracePerspectiveWindArc(ctx, rx, ry, thickness, startAng, endAng, steps) {
    const n = steps || 22;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = startAng + (endAng - startAng) * t;
      const bell = Math.sin(t * Math.PI);
      const ext = thickness * 0.52 * Math.pow(bell, 1.1);
      const px = Math.cos(a) * (rx + ext);
      const py = Math.sin(a) * (ry + ext * (ry / Math.max(1, rx)));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = n; i >= 0; i--) {
      const t = i / n;
      const a = startAng + (endAng - startAng) * t;
      const bell = Math.sin(t * Math.PI);
      const inset = thickness * 0.58 * Math.pow(bell, 1.15);
      const px = Math.cos(a) * Math.max(4, rx - inset);
      const py = Math.sin(a) * Math.max(2, ry - inset * (ry / Math.max(1, rx)));
      ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function createVFXManager() {
    let time = 0;
    let shake = 0;
    let skyDimAlpha = 0;
    let warmDimAlpha = 0;
    let screenFlash = 0;
    let screenFlashWarm = false;

    // 预生成星夜背景微星（供 Lv.12 苍穹陨星压暗天光时柔和浮现）
    const skyStars = [];
    for (let i = 0; i < 28; i++) {
      const seed = (i + 1) * 73.137;
      const rx = Math.abs(Math.sin(seed * 1.13) * 43758.5453) % 1;
      const ry = Math.abs(Math.sin(seed * 2.41) * 29481.2317) % 1;
      skyStars.push({
        nx: 0.04 + rx * 0.92,
        ny: 0.04 + ry * 0.52,
        r: 1.0 + (i % 3) * 0.65,
        phase: i * 1.37,
        gold: i % 3 === 0,
      });
    }

    // 长剑流派（Sword · 10 招纯物理西方骑士长剑母本 S01–S10）统一实例容器
    const swordEffects = [];

    // SOP v3.4 全流派共享独立受击星芒容器（仅在真实命中存活目标时按目标躯干坐标生成，空挥严格为 0）
    const hitCelStars = [];
    const hitStarTelemetry = {
      spawnCount: 0,
      activeCount: 0,
      lastSkillKey: '',
      events: [],
    };

    function resetHitStarTelemetry(sk) {
      hitStarTelemetry.spawnCount = 0;
      hitStarTelemetry.activeCount = 0;
      hitStarTelemetry.lastSkillKey = sk || '';
      hitStarTelemetry.events = [];
    }

    function getMobTorsoOffsetY(m) {
      const k = String((m && (m.kind || m.dummyKind || m.type)) || '').toLowerCase();
      return k.indexOf('slime') >= 0 ? -16 : -28;
    }

    function computeHitStarJitter(hitIdx, mobIdx) {
      const seedA = ((hitIdx + 1) * 37 + (mobIdx + 1) * 19) % 13;
      const seedB = ((hitIdx + 1) * 53 + (mobIdx + 1) * 29) % 13;
      return {
        jx: seedA - 6, // [-6, +6] px 确定性微抖，不闪烁且多段错位清晰
        jy: seedB - 6,
      };
    }

    function isTargetInS04StormHitbox(m, heroX, heroY, dir, ry) {
      if (!m || typeof m.x !== 'number' || typeof m.y !== 'number') return false;
      if (typeof m.hp === 'number' && m.hp <= 0) return false;
      const relX = (m.x - heroX) * dir;
      const relY = Math.abs(m.y - heroY);
      const maxRy = typeof ry === 'number' ? ry : 46;
      return relX >= 30 && relX <= 215 && relY <= maxRy;
    }

    function isTargetInEllipseHitbox(m, cx, cy, rx, ry) {
      if (!m || typeof m.x !== 'number' || typeof m.y !== 'number') return false;
      if (typeof m.hp === 'number' && m.hp <= 0) return false;
      const dx = m.x - cx;
      const dy = m.y - cy;
      const rxx = Math.max(12, rx || 72);
      const ryy = Math.max(12, ry || 46);
      return (dx * dx) / (rxx * rxx) + (dy * dy) / (ryy * ryy) <= 1.0;
    }

    function getSkillHitStarSpec(sk, hitIdx, hn, mobIdx) {
      if (sk === 'cross_slash') {
        return hn.isCrit ? { size: 82, durMs: 145 } : { size: 50, durMs: 115 };
      }
      if (sk === 'sonic_blade_wave') {
        return hn.isCrit ? { size: 80, durMs: 140 } : { size: 52, durMs: 115 };
      }
      if (sk === 'cyclone_advance') {
        return hn.isCrit ? { size: 82, durMs: 145 } : { size: 50, durMs: 115 };
      }
      if (sk === 'sword_rain_flurry') {
        return hn.isFinisher
          ? { size: 82, durMs: 145 }
          : { size: 48 + ((hitIdx * 3 + mobIdx * 2) % 5), durMs: 105 + ((hitIdx * 7 + mobIdx * 5) % 21) };
      }
      if (sk === 'aether_knight_waltz') {
        return hn.isCrit ? { size: 84, durMs: 150 } : { size: 50, durMs: 115 };
      }
      return hn.isCrit ? { size: 82, durMs: 145 } : { size: 50, durMs: 115 };
    }

    function spawnHitStarsForEllipseHit(sk, hitIdx, hn, cx, cy, rx, ry, mobList, actMs) {
      if (!Array.isArray(mobList) || mobList.length === 0) return;
      for (let mi = 0; mi < mobList.length; mi++) {
        const m = mobList[mi];
        if (!isTargetInEllipseHitbox(m, cx, cy, rx, ry)) continue;
        const jit = computeHitStarJitter(hitIdx, mi);
        const spec = getSkillHitStarSpec(sk, hitIdx, hn, mi);
        spawnHitCelStar(m.x + jit.jx, m.y + getMobTorsoOffsetY(m) + jit.jy, {
          size: spec.size,
          durMs: spec.durMs,
          isCrit: !!hn.isCrit,
          freezeWithSkillKey: hn.freezeMs > 0 ? sk : '',
          hitLabel: hn.label,
          targetKind: (m.kind || m.dummyKind || m.type || 'mob'),
          actionTimeMs: actMs,
        });
      }
    }

    function spawnHitCelStar(x, y, opts) {
      const o = opts || {};
      const isCrit = !!o.isCrit;
      const size = typeof o.size === 'number' ? o.size : (isCrit ? 82 : 50);
      const durMs = typeof o.durMs === 'number' ? o.durMs : (isCrit ? 145 : 115);
      const star = {
        x,
        y,
        size,
        ageMs: typeof o.initialAgeMs === 'number' ? o.initialAgeMs : 0,
        durMs,
        isCrit,
        freezeWithSkillKey: o.freezeWithSkillKey || '',
        hitLabel: o.hitLabel || '',
        targetKind: o.targetKind || '',
      };
      hitCelStars.push(star);
      hitStarTelemetry.spawnCount++;
      hitStarTelemetry.activeCount = hitCelStars.length;
      if (hitStarTelemetry.events.length < 64) {
        hitStarTelemetry.events.push({
          x: Math.round(x * 10) / 10,
          y: Math.round(y * 10) / 10,
          size,
          durMs,
          isCrit,
          hitLabel: star.hitLabel,
          targetKind: star.targetKind,
          actionTimeMs: typeof o.actionTimeMs === 'number' ? Math.round(o.actionTimeMs) : 0,
        });
      }
      return star;
    }

    function updateHitCelStars(dt) {
      const dtMs = dt * 1000;
      const hs = getSharedHitstopState();
      for (let i = hitCelStars.length - 1; i >= 0; i--) {
        const st = hitCelStars[i];
        const frozenByHitstop = !!(hs && hs.active && st.freezeWithSkillKey && hs.skillKey === st.freezeWithSkillKey);
        if (!frozenByHitstop) {
          st.ageMs += dtMs;
        }
        if (st.ageMs >= st.durMs) {
          hitCelStars.splice(i, 1);
        }
      }
      hitStarTelemetry.activeCount = hitCelStars.length;
    }

    function drawHitCelStars(ctx) {
      if (!hitCelStars.length) return;
      const spec = SOP_V2_ASSET_SPECS.hit_cel_star;
      if (!spec) return;
      const starCfg = DEFAULT_SKILL_TUNING.sword_rain_flurry;
      for (let i = 0; i < hitCelStars.length; i++) {
        const st = hitCelStars[i];
        const u = clamp(st.ageMs / Math.max(1, st.durMs), 0, 0.9999);
        let frameIdx = 0;
        let overshoot = 1.0;
        let alpha = 1.0;
        if (u < 0.18) { frameIdx = 0; overshoot = 0.92; }
        else if (u < 0.50) { frameIdx = 1; overshoot = st.isCrit ? 1.08 : 1.04; }
        else if (u < 0.78) { frameIdx = 2; overshoot = 1.00; alpha = 0.90; }
        else { frameIdx = 3; overshoot = 0.96; alpha = Math.max(0.08, (1 - (u - 0.78) / 0.22) * 0.78); }
        const img = getFlipbookFrame('hit_cel_star', frameIdx);
        if (!img) continue;
        const drawSize = st.size * overshoot;
        const ox = -drawSize * (spec.ax / spec.w);
        const oy = -drawSize * (spec.ay / spec.h);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.scale(1, 1); // SOP v3.4：受击星芒严守 scaleX/Y=+1, perspY=1.00
        drawTunedFlipbook(ctx, starCfg, img, alpha, ox, oy, drawSize, drawSize);
        ctx.restore();
      }
    }

    function getHitStarTelemetry() {
      return {
        spawnCount: hitStarTelemetry.spawnCount,
        activeCount: hitCelStars.length,
        lastSkillKey: hitStarTelemetry.lastSkillKey,
        events: hitStarTelemetry.events.slice(),
      };
    }

    // 法杖流派（Staff · 原封不动保留 3 招）状态容器
    const crystalCleaves = [];   // Lv.5 星晶裂地
    let orbitSystem = null;      // Lv.8 浮游星刃（单实例刷新持续时间）
    const meteors = [];          // Lv.12 苍穹陨星

    // 分层通用粒子 / 冲击环 / 星芒爆闪
    const groundParticles = []; // 尘土、地光碎屑
    const frontParticles = [];  // 草叶、银屑、星芒、碎风
    const impactBursts = [];    // 命中星芒闪光

    function addShake(amount) {
      shake = Math.min(10, Math.max(shake, amount));
    }

    function emitDamage(damageCallback, payload) {
      if (payload && payload.shake) addShake(payload.shake);
      if (typeof damageCallback === 'function') {
        damageCallback(payload);
      }
    }

    // ── 10 招独立运行时视觉调参 (#1–#14) + 手感时序调参 (#F1–#F12)（改一招绝不串扰其余九招） ──
    const VALID_BLEND_MODES = ['hybrid', 'source-over', 'screen', 'lighter'];
    const SWORD_SKILL_KEYS = SWORD_10_SKILLS.map((s) => s.id);

    function normalizeSkillKey(rawKey) {
      return resolveNormSkillKey(rawKey, true);
    }

    function cloneTuningObj(src) {
      return {
        scale: src.scale,
        blendMode: src.blendMode,
        alpha: src.alpha,
        brightness: src.brightness,
        contrast: src.contrast,
        saturate: src.saturate,
        hueShift: src.hueShift,
        warmth: src.warmth,
        darkEdgeTrim: src.darkEdgeTrim,
        perspY: src.perspY,
        skewX: src.skewX,
        rotDeg: src.rotDeg,
        yOffset: src.yOffset,
        groundGlow: src.groundGlow,
      };
    }

    function applyPartialTuning(dst, partial) {
      if (!partial || typeof partial !== 'object') return;
      if (typeof partial.scale === 'number' && Number.isFinite(partial.scale)) {
        dst.scale = clamp(partial.scale, 0.5, 2.2);
      }
      if (typeof partial.blendMode === 'string' && VALID_BLEND_MODES.indexOf(partial.blendMode) !== -1) {
        dst.blendMode = partial.blendMode;
      }
      if (typeof partial.alpha === 'number' && Number.isFinite(partial.alpha)) {
        dst.alpha = clamp(partial.alpha, 0.25, 1.0);
      }
      if (typeof partial.brightness === 'number' && Number.isFinite(partial.brightness)) {
        dst.brightness = clamp(partial.brightness, 0.5, 1.8);
      }
      if (typeof partial.contrast === 'number' && Number.isFinite(partial.contrast)) {
        dst.contrast = clamp(partial.contrast, 0.5, 1.8);
      }
      if (typeof partial.saturate === 'number' && Number.isFinite(partial.saturate)) {
        dst.saturate = clamp(partial.saturate, 0.0, 2.0);
      }
      if (typeof partial.hueShift === 'number' && Number.isFinite(partial.hueShift)) {
        dst.hueShift = clamp(partial.hueShift, -180, 180);
      }
      if (typeof partial.warmth === 'number' && Number.isFinite(partial.warmth)) {
        dst.warmth = clamp(partial.warmth, -40, 40);
      }
      if (typeof partial.darkEdgeTrim === 'number' && Number.isFinite(partial.darkEdgeTrim)) {
        dst.darkEdgeTrim = clamp(partial.darkEdgeTrim, 0.0, 0.65);
      }
      if (typeof partial.perspY === 'number' && Number.isFinite(partial.perspY)) {
        dst.perspY = clamp(partial.perspY, 0.45, 1.2);
      }
      if (typeof partial.skewX === 'number' && Number.isFinite(partial.skewX)) {
        dst.skewX = clamp(partial.skewX, -0.6, 0.6);
      }
      if (typeof partial.rotDeg === 'number' && Number.isFinite(partial.rotDeg)) {
        dst.rotDeg = clamp(partial.rotDeg, -45, 45);
      }
      if (typeof partial.yOffset === 'number' && Number.isFinite(partial.yOffset)) {
        dst.yOffset = clamp(partial.yOffset, -40, 40);
      }
      if (typeof partial.groundGlow === 'number' && Number.isFinite(partial.groundGlow)) {
        dst.groundGlow = clamp(partial.groundGlow, 0.0, 0.45);
      }
    }

    function cloneFeelObj(src) {
      return {
        windupMs: src.windupMs,
        dashDist: src.dashDist,
        activeMs: src.activeMs,
        brakeSlide: src.brakeSlide,
        vfxDelayMs: src.vfxDelayMs,
        vfxOffsetX: src.vfxOffsetX,
        vfxOffsetY: src.vfxOffsetY,
        vfxTrailMs: src.vfxTrailMs,
        atkHitstopMs: src.atkHitstopMs,
        tgtHitstopMs: src.tgtHitstopMs,
        knockback: src.knockback,
        blastDist: src.blastDist,
        surgeDist: typeof src.surgeDist === 'number' ? src.surgeDist : 0,
      };
    }

    function applyPartialFeel(dst, partial) {
      if (!partial || typeof partial !== 'object') return;
      const keys = Object.keys(SKILL_FEEL_LIMITS);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = partial[k];
        if (typeof v === 'number' && Number.isFinite(v)) {
          const lim = SKILL_FEEL_LIMITS[k];
          dst[k] = clamp(Math.round(v), lim.min, lim.max);
        }
      }
    }

    const skillTuning = {};
    const skillFeel = {};
    for (let i = 0; i < SWORD_SKILL_KEYS.length; i++) {
      const k = SWORD_SKILL_KEYS[i];
      skillTuning[k] = cloneTuningObj(DEFAULT_SKILL_TUNING[k]);
      skillFeel[k] = cloneFeelObj(DEFAULT_SKILL_FEEL[k]);
    }
    let activeSkillKey = 'cross_slash';

    function getSkillFeel(skillKey) {
      const k = normalizeSkillKey(skillKey) || activeSkillKey;
      return cloneFeelObj(skillFeel[k]);
    }

    function setSkillFeel(skillKey, partial) {
      const k = normalizeSkillKey(skillKey);
      if (!k) return getSkillFeel(activeSkillKey);
      activeSkillKey = k;
      applyPartialFeel(skillFeel[k], partial);
      return cloneFeelObj(skillFeel[k]);
    }

    function resetSkillFeel(skillKey) {
      const k = normalizeSkillKey(skillKey);
      if (!k) return getSkillFeel(activeSkillKey);
      skillFeel[k] = cloneFeelObj(DEFAULT_SKILL_FEEL[k]);
      return cloneFeelObj(skillFeel[k]);
    }

    function resetAllSkillFeel() {
      for (let i = 0; i < SWORD_SKILL_KEYS.length; i++) {
        const k = SWORD_SKILL_KEYS[i];
        skillFeel[k] = cloneFeelObj(DEFAULT_SKILL_FEEL[k]);
      }
      return getAllSkillFeel();
    }

    function getAllSkillFeel() {
      const out = {};
      for (let i = 0; i < SWORD_SKILL_KEYS.length; i++) {
        const k = SWORD_SKILL_KEYS[i];
        out[k] = cloneFeelObj(skillFeel[k]);
      }
      return out;
    }

    function getSkillTuning(skillKey) {
      const k = normalizeSkillKey(skillKey) || activeSkillKey;
      return cloneTuningObj(skillTuning[k]);
    }

    function setSkillTuning(skillKey, partial) {
      const k = normalizeSkillKey(skillKey);
      if (!k) return getSkillTuning(activeSkillKey);
      activeSkillKey = k;
      applyPartialTuning(skillTuning[k], partial);
      return cloneTuningObj(skillTuning[k]);
    }

    function resetSkillTuning(skillKey) {
      const k = normalizeSkillKey(skillKey);
      if (!k) return getSkillTuning(activeSkillKey);
      skillTuning[k] = cloneTuningObj(DEFAULT_SKILL_TUNING[k]);
      return cloneTuningObj(skillTuning[k]);
    }

    function resetAllSkillTuning() {
      for (let i = 0; i < SWORD_SKILL_KEYS.length; i++) {
        const k = SWORD_SKILL_KEYS[i];
        skillTuning[k] = cloneTuningObj(DEFAULT_SKILL_TUNING[k]);
      }
      return getAllSkillTuning();
    }

    function getAllSkillTuning() {
      const out = {};
      for (let i = 0; i < SWORD_SKILL_KEYS.length; i++) {
        const k = SWORD_SKILL_KEYS[i];
        out[k] = cloneTuningObj(skillTuning[k]);
      }
      return out;
    }

    // 兼容旧版 setVFXTuning(partial, skillKey?) / getVFXTuning(skillKey?)
    function setVFXTuning(partial, skillKey) {
      const k = normalizeSkillKey(skillKey);
      if (k) {
        return setSkillTuning(k, partial);
      }
      for (let i = 0; i < SWORD_SKILL_KEYS.length; i++) {
        applyPartialTuning(skillTuning[SWORD_SKILL_KEYS[i]], partial);
      }
      return getSkillTuning(activeSkillKey);
    }

    function getVFXTuning(skillKey) {
      return getSkillTuning(skillKey || activeSkillKey);
    }

    function setSkillScale(mult, skillKey) {
      return setVFXTuning({ scale: mult }, skillKey);
    }

    function flipbookEnvelope(p) {
      if (p < 0.10) return 0.60 + 0.40 * easeOutQuad(p / 0.10);
      if (p > 0.80) return Math.max(0, (1 - p) / 0.20);
      return 1.0;
    }

    /**
     * 按该招独立 cfg（SOP v1.1 / Gate 5 默认 hybrid = source-over 主层保钢青轮廓 + 0.30 screen 提亮冷银白芯）绘制手绘 Flipbook
     */
    function drawTunedFlipbook(ctx, cfg, img, envAlpha, dx, dy, dw, dh, sx, sy, sw, sh) {
      const baseAlpha = clamp(envAlpha * cfg.alpha, 0, 1);
      if (baseAlpha <= 0.005) return;
      const isSlice = typeof sx === 'number';

      const renderPass = (comp, passAlpha) => {
        if (passAlpha <= 0.005) return;
        ctx.save();
        ctx.globalCompositeOperation = comp;
        ctx.globalAlpha = clamp(passAlpha, 0, 1);
        if (isSlice) {
          ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
        } else {
          ctx.drawImage(img, dx, dy, dw, dh);
        }
        ctx.restore();
      };

      if (cfg.blendMode === 'hybrid') {
        const screenFactor = typeof cfg.screenBoostCap === 'number' ? clamp(cfg.screenBoostCap, 0, 0.30) : 0.30;
        renderPass('source-over', baseAlpha * 0.92);
        renderPass('screen', baseAlpha * screenFactor);
      } else {
        renderPass(cfg.blendMode, baseAlpha);
      }
    }

    function spawnImpactSpark(x, y, color, scale) {
      const s = scale || 1.0;
      const baseRot = Math.random() * Math.PI;
      // 5 条极细 (1.2px) 短放射打击线，角度错落自然不规则
      const lines = [];
      for (let i = 0; i < 5; i++) {
        lines.push({
          angle: baseRot + (i / 5) * TAU + (Math.random() - 0.5) * 0.32,
          innerR: (4 + Math.random() * 3) * s,
          outerR: (14 + Math.random() * 9) * s,
        });
      }
      impactBursts.push({
        x,
        y,
        color: color || '#ffe8a3',
        scale: s,
        age: 0,
        dur: 0.20,
        rot: baseRot,
        lines,
      });
      // 3 枚清透微尘火花，点亮刀锋与魔物接触点
      for (let i = 0; i < 3; i++) {
        const a = baseRot + (i / 3) * TAU + (Math.random() - 0.5) * 0.55;
        const spd = (42 + Math.random() * 68) * s;
        frontParticles.push({
          kind: i === 0 ? 'star' : 'ember',
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 14,
          gravity: 85,
          drag: 0.93,
          size: (2.0 + Math.random() * 1.6) * s,
          color: i === 0 ? '#fff9dc' : (color || '#ffd980'),
          age: 0,
          dur: 0.18 + Math.random() * 0.12,
          rot: a,
        });
      }
    }


    // ═══════════════════════════════════════════════════════════════
    // 2. Lv.5 中阶元素 · 星晶裂地 (castCrystalCleave)
    // ═══════════════════════════════════════════════════════════════

    function castCrystalCleave(hero, dirArg) {
      const hx = hero ? hero.x : 380;
      const hy = hero ? hero.y : 300;
      let dirX = 1;
      let dirY = 0;
      if (typeof dirArg === 'number' && dirArg !== 0) {
        dirX = dirArg > 0 ? 1 : -1;
      } else if (dirArg && typeof dirArg === 'object') {
        const l = Math.hypot(dirArg.x || 0, dirArg.y || 0) || 1;
        dirX = (dirArg.x || 1) / l;
        dirY = (dirArg.y || 0) / l;
      } else if (hero && hero.facing < 0) {
        dirX = -1;
      }

      const startX = hx + dirX * 26;
      const startY = hy + dirY * 14;
      const totalLen = 258;
      const angle = Math.atan2(dirY, dirX);
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);

      // 生成自然锯齿主裂纹点列 + 细小分叉裂纹
      const crackPts = [];
      const segments = 14;
      for (let s = 0; s <= segments; s++) {
        const frac = s / segments;
        const dist = frac * totalLen;
        const jag = s === 0 || s === segments ? 0 : ((s % 2 === 0 ? 1 : -1) * (4.5 + (s * 17 % 7)));
        crackPts.push({
          x: startX + dirX * dist + nx * jag,
          y: startY + dirY * dist + ny * jag * 0.55,
          frac,
        });
      }

      const branchCracks = [];
      for (let b = 2; b < segments - 1; b += 2) {
        const base = crackPts[b];
        const side = b % 4 === 0 ? 1 : -1;
        const bLen = 14 + (b * 13 % 14);
        const bAng = angle + side * (0.68 + (b % 3) * 0.16);
        branchCracks.push({
          startFrac: base.frac,
          x0: base.x,
          y0: base.y,
          x1: base.x + Math.cos(bAng) * bLen,
          y1: base.y + Math.sin(bAng) * bLen * 0.55,
        });
      }

      // 依次破土炸起的 5 根多面体半透明发光星晶柱（由近及远错峰破土，高度形成起伏浪峰）
      const pillarSpecs = [
        { dist: 50,  delay: 0.05, h: 46, w: 22, tilt: -0.07 },
        { dist: 98,  delay: 0.12, h: 58, w: 26, tilt: 0.05 },
        { dist: 148, delay: 0.19, h: 72, w: 30, tilt: -0.04 },
        { dist: 198, delay: 0.26, h: 64, w: 27, tilt: 0.07 },
        { dist: 248, delay: 0.33, h: 52, w: 23, tilt: -0.05 },
      ];

      const pillars = pillarSpecs.map((spec, idx) => {
        const sideJit = (idx % 2 === 0 ? -1 : 1) * 4.5;
        return {
          idx,
          x: startX + dirX * spec.dist + nx * sideJit,
          y: startY + dirY * spec.dist + ny * sideJit * 0.5,
          delay: spec.delay,
          erupted: false,
          shattered: false,
          h: spec.h,
          w: spec.w,
          tilt: spec.tilt * (dirX >= 0 ? 1 : -1),
          lifeAfterErupt: 0.96,
          subLeftH: spec.h * (0.46 + (idx % 2) * 0.08),
          subRightH: spec.h * (0.40 + ((idx + 1) % 2) * 0.10),
        };
      });

      crystalCleaves.push({
        startX,
        startY,
        dirX,
        dirY,
        crackPts,
        branchCracks,
        pillars,
        age: 0,
        dur: 1.52,
      });

      // 重劈砸地首震碎尘 + 暖金星蓝起手波纹
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        groundParticles.push({
          kind: 'dust',
          x: startX + Math.cos(a) * 10,
          y: startY + Math.sin(a) * 5,
          vx: Math.cos(a) * (36 + Math.random() * 44),
          vy: Math.sin(a) * 18 - 12,
          size: 5 + Math.random() * 5,
          grow: 1.6,
          color: '#e6cb8e',
          age: 0,
          dur: 0.36 + Math.random() * 0.16,
        });
      }
      addShake(3.2);
    }

    function spawnCrystalShards(x, y, count, isShatter) {
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * 0.5 + (Math.random() - 0.5) * (isShatter ? 2.4 : 1.7);
        const spd = (isShatter ? 65 : 85) + Math.random() * 115;
        frontParticles.push({
          kind: 'crystal',
          x: x + (Math.random() - 0.5) * 18,
          y: y - (isShatter ? 18 + Math.random() * 34 : 6 + Math.random() * 14),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - (isShatter ? 20 : 45),
          gravity: 270,
          drag: 0.985,
          size: 3.4 + Math.random() * 4.2,
          color: i % 3 === 0 ? '#ffe68a' : (i % 3 === 1 ? '#8be8ff' : '#40b8ff'),
          age: 0,
          dur: 0.42 + Math.random() * 0.28,
          rot: Math.random() * TAU,
          spin: (Math.random() - 0.5) * 12,
        });
      }
    }

    function updateCrystalCleaves(dt, damageCallback) {
      for (let i = crystalCleaves.length - 1; i >= 0; i--) {
        const cl = crystalCleaves[i];
        cl.age += dt;

        for (let pIdx = 0; pIdx < cl.pillars.length; pIdx++) {
          const pl = cl.pillars[pIdx];
          const localAge = cl.age - pl.delay;
          if (!pl.erupted && localAge >= 0) {
            pl.erupted = true;
            spawnCrystalShards(pl.x, pl.y, 9, false);
            emitDamage(damageCallback, {
              skill: 'crystalCleave',
              x: pl.x,
              y: pl.y,
              rx: 48,
              ry: 32,
              targetMob: null,
              dmg: pIdx === 2 ? 54 : 42,
              kb: 28,
              color: pIdx === 2 ? '#ffe68a' : '#85e6ff',
              shake: pIdx === 2 ? 3.4 : 2.2,
              isCrit: pIdx === 2,
              hitIndex: pIdx,
            });
          }
          if (pl.erupted && !pl.shattered && localAge >= pl.lifeAfterErupt * 0.76) {
            pl.shattered = true;
            spawnCrystalShards(pl.x, pl.y, 7, true);
          }
        }

        if (cl.age >= cl.dur) {
          crystalCleaves.splice(i, 1);
        }
      }
    }

    function drawCrystalGround(ctx) {
      for (let i = 0; i < crystalCleaves.length; i++) {
        const cl = crystalCleaves[i];
        const propFrac = clamp(cl.age / 0.36, 0, 1);
        const fade = cl.age < 0.92 ? 1.0 : Math.max(0, 1 - (cl.age - 0.92) / (cl.dur - 0.92));
        if (fade <= 0.01) continue;

        ctx.save();
        // 1. 锯齿地裂纹（先深土裂槽压底，再叠发光星蓝与暖金内蕊）
        const pts = cl.crackPts;
        const maxIdx = Math.max(1, Math.floor(propFrac * (pts.length - 1)));
        const tipExact = propFrac * (pts.length - 1);
        const tipFloor = Math.min(pts.length - 2, Math.floor(tipExact));
        const tipT = tipExact - tipFloor;
        const tipX = lerp(pts[tipFloor].x, pts[tipFloor + 1].x, tipT);
        const tipY = lerp(pts[tipFloor].y, pts[tipFloor + 1].y, tipT);

        const traceCrack = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k <= maxIdx; k++) ctx.lineTo(pts[k].x, pts[k].y);
          ctx.lineTo(tipX, tipY);
        };

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 深岩土裂沟外缘（在明亮绿草上立住立体裂地感）
        traceCrack();
        ctx.strokeStyle = `rgba(34, 46, 62, ${0.72 * fade})`;
        ctx.lineWidth = 10.5;
        ctx.stroke();

        // 分叉细裂纹
        for (let b = 0; b < cl.branchCracks.length; b++) {
          const br = cl.branchCracks[b];
          if (propFrac < br.startFrac) continue;
          const bf = clamp((propFrac - br.startFrac) / 0.14, 0, 1);
          const bx = lerp(br.x0, br.x1, bf);
          const by = lerp(br.y0, br.y1, bf);
          ctx.beginPath();
          ctx.moveTo(br.x0, br.y0);
          ctx.lineTo(bx, by);
          ctx.strokeStyle = `rgba(36, 52, 74, ${0.60 * fade})`;
          ctx.lineWidth = 4.2;
          ctx.stroke();
          ctx.strokeStyle = `rgba(88, 208, 255, ${0.78 * fade})`;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        // 星蓝发光裂纹晕层
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        traceCrack();
        ctx.strokeStyle = `rgba(56, 188, 255, ${0.78 * fade})`;
        ctx.lineWidth = 7.2;
        ctx.stroke();

        // 暖金灼热内蕊
        traceCrack();
        ctx.strokeStyle = `rgba(255, 224, 122, ${0.92 * fade})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // 纯白炽亮核心细线
        traceCrack();
        ctx.strokeStyle = `rgba(255, 254, 240, ${0.96 * fade})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();

        // 2. 每根星晶柱底座的星蓝地光漫反射 + 碎土压暗环
        for (let pIdx = 0; pIdx < cl.pillars.length; pIdx++) {
          const pl = cl.pillars[pIdx];
          const localAge = cl.age - pl.delay;
          if (localAge < 0 || localAge > pl.lifeAfterErupt) continue;
          const lp = localAge / pl.lifeAfterErupt;
          const pAlpha = lp < 0.14 ? easeOutQuad(lp / 0.14) : (lp < 0.72 ? 1.0 : Math.max(0, 1 - (lp - 0.72) / 0.28));

          // 破土暗影锚环（贴地稳固）
          ctx.fillStyle = `rgba(20, 38, 58, ${0.42 * pAlpha})`;
          ctx.beginPath();
          ctx.ellipse(pl.x, pl.y + 2, pl.w * 0.95, pl.w * 0.38, 0, 0, TAU);
          ctx.fill();

          // 底座星蓝地光漫反射
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          drawRadialGlow(
            ctx,
            pl.x,
            pl.y + 1,
            pl.w * 1.95,
            [
              [0, `rgba(210, 248, 255, ${0.65 * pAlpha})`],
              [0.35, `rgba(64, 198, 255, ${0.46 * pAlpha})`],
              [0.72, `rgba(255, 214, 108, ${0.18 * pAlpha})`],
              [1, 'rgba(56, 180, 255, 0)'],
            ],
            0.46
          );
          ctx.restore();
        }
        ctx.restore();
      }
    }

    /**
     * 绘制单根多面体半透明发光星晶柱（4 个受光棱面 + 暖金内蕊 + 锋利高光棱线）
     */
    function drawCrystalSpire(ctx, x, y, w, h, tilt, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      const hw = w * 0.5;
      const shoulderY = -h * 0.68;
      const ridgeX = -w * 0.08; // 略偏左 10:30 受光棱线

      // A. 左受光棱面（明亮冰青白）
      const leftGrad = ctx.createLinearGradient(-hw, -h, ridgeX, 0);
      leftGrad.addColorStop(0, `rgba(240, 253, 255, ${0.95 * alpha})`);
      leftGrad.addColorStop(0.55, `rgba(116, 224, 255, ${0.86 * alpha})`);
      leftGrad.addColorStop(1, `rgba(56, 162, 238, ${0.82 * alpha})`);
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(-hw, shoulderY);
      ctx.lineTo(-hw * 0.72, 0);
      ctx.lineTo(ridgeX, 3);
      ctx.closePath();
      ctx.fillStyle = leftGrad;
      ctx.fill();

      // B. 中央折射主面（清透天蓝 → 底部暖金内蕊）
      const midGrad = ctx.createLinearGradient(0, -h, 0, 2);
      midGrad.addColorStop(0, `rgba(195, 245, 255, ${0.92 * alpha})`);
      midGrad.addColorStop(0.48, `rgba(62, 186, 252, ${0.84 * alpha})`);
      midGrad.addColorStop(0.84, `rgba(120, 212, 255, ${0.86 * alpha})`);
      midGrad.addColorStop(1, `rgba(255, 224, 128, ${0.88 * alpha})`);
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(ridgeX, 3);
      ctx.lineTo(hw * 0.34, 2);
      ctx.lineTo(hw * 0.56, shoulderY + 4);
      ctx.closePath();
      ctx.fillStyle = midGrad;
      ctx.fill();

      // C. 右背阴棱面（深海蓝紫，稳住 3D 体积感）
      const rightGrad = ctx.createLinearGradient(hw * 0.3, -h, hw, 0);
      rightGrad.addColorStop(0, `rgba(76, 152, 232, ${0.86 * alpha})`);
      rightGrad.addColorStop(0.55, `rgba(34, 88, 176, ${0.86 * alpha})`);
      rightGrad.addColorStop(1, `rgba(24, 58, 134, ${0.84 * alpha})`);
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(hw * 0.56, shoulderY + 4);
      ctx.lineTo(hw * 0.34, 2);
      ctx.lineTo(hw * 0.78, -2);
      ctx.lineTo(hw, shoulderY + 8);
      ctx.closePath();
      ctx.fillStyle = rightGrad;
      ctx.fill();

      // D. 底座暖金折射星核（lighter）
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawRadialGlow(
        ctx,
        0,
        -h * 0.16,
        w * 0.72,
        [
          [0, `rgba(255, 240, 176, ${0.72 * alpha})`],
          [0.5, `rgba(98, 224, 255, ${0.38 * alpha})`],
          [1, 'rgba(56, 180, 255, 0)'],
        ],
        1.25
      );
      ctx.restore();

      // E. 晶柱精细轮廓线与高光脊线
      ctx.strokeStyle = `rgba(220, 248, 255, ${0.86 * alpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(-hw, shoulderY);
      ctx.lineTo(-hw * 0.72, 0);
      ctx.moveTo(0, -h);
      ctx.lineTo(ridgeX, 3);
      ctx.stroke();

      // 顶点锐利白金星闪
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawFourPointStar(ctx, 0, -h, 7.5 * alpha, 1.4 * alpha, 0.2, `rgba(255, 255, 245, ${0.95 * alpha})`);
      ctx.restore();

      ctx.restore();
    }

    function drawCrystalPillarsByDepth(ctx, heroY, drawBehind) {
      for (let i = 0; i < crystalCleaves.length; i++) {
        const cl = crystalCleaves[i];
        for (let pIdx = 0; pIdx < cl.pillars.length; pIdx++) {
          const pl = cl.pillars[pIdx];
          const isBehind = pl.y < heroY;
          if (drawBehind ? !isBehind : isBehind) continue;

          const localAge = cl.age - pl.delay;
          if (localAge < 0 || localAge > pl.lifeAfterErupt) continue;

          const lp = localAge / pl.lifeAfterErupt;
          const rise = lp < 0.14 ? easeOutBack(lp / 0.14) : 1.0;
          const alpha = lp < 0.72 ? 1.0 : Math.max(0, 1 - (lp - 0.72) / 0.28);
          const curH = pl.h * Math.max(0.08, rise);
          const curW = pl.w * (0.85 + 0.15 * Math.min(1, rise));

          // 两侧斜生副晶柱（组合成商业 RPG 晶簇，告别单根三角）
          drawCrystalSpire(ctx, pl.x - curW * 0.48, pl.y + 1, curW * 0.52, pl.subLeftH * Math.max(0.1, rise), pl.tilt - 0.34, alpha * 0.90);
          drawCrystalSpire(ctx, pl.x + curW * 0.48, pl.y + 1, curW * 0.48, pl.subRightH * Math.max(0.1, rise), pl.tilt + 0.36, alpha * 0.88);
          // 中央主星晶柱
          drawCrystalSpire(ctx, pl.x, pl.y + 2, curW, curH, pl.tilt, alpha);
        }
      }
    }

    // ═══════════════════════════════════════════════════════════════
    // 3. Lv.8 中阶环绕 · 浮游星刃 (castOrbitBlades)
    // ═══════════════════════════════════════════════════════════════

    function castOrbitBlades(hero) {
      const hx = hero ? hero.x : 380;
      const hy = hero ? hero.y : 300;

      if (orbitSystem) {
        // 已激活时刷新持续时间并触发回能星环，避免重复叠满屏
        orbitSystem.remaining = 6.5;
        orbitSystem.summonFlash = 0.28;
        return;
      }

      const blades = [];
      for (let i = 0; i < 4; i++) {
        const ang = (i * TAU) / 4;
        blades.push({
          idx: i,
          orbitOffset: ang,
          state: 'orbit', // 'orbit' | 'windup' | 'dart' | 'return'
          stateAge: 0,
          x: hx + Math.cos(ang) * 66,
          y: hy - 34 + Math.sin(ang) * 23,
          sortY: hy + Math.sin(ang) * 24,
          angle: ang + Math.PI * 0.5,
          trail: [],
          // 穿刺弧线控制点
          startX: 0, startY: 0,
          ctrlX: 0, ctrlY: 0,
          targetX: 0, targetY: 0,
          targetMob: null,
          hitDone: false,
        });
      }

      orbitSystem = {
        age: 0,
        remaining: 6.5,
        totalDur: 6.5,
        centerX: hx,
        centerY: hy,
        orbitAngle: 0,
        attackTimer: 0.32, // 首次召唤 0.32s 后率先飞出一剑，之后每 0.65s 自动飞出一剑
        nextBladeCursor: 0,
        summonFlash: 0.36,
        blades,
      };
      addShake(1.8);
    }

    function updateOrbitBlades(dt, hero, mobs, damageCallback) {
      if (!orbitSystem) return;
      const sys = orbitSystem;
      sys.age += dt;
      sys.remaining -= dt;
      if (sys.summonFlash > 0) sys.summonFlash = Math.max(0, sys.summonFlash - dt);

      const hx = hero ? hero.x : 380;
      const hy = hero ? hero.y : 300;
      sys.centerX = hx;
      sys.centerY = hy;
      const cx = hx;
      const cy = hy - 34;
      const rx = 68;
      const ry = 23;
      const tilt = -0.10;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      // 2.5D 高速优雅公转（约 3.4 rad/s）
      sys.orbitAngle += dt * 3.45;

      function computeOrbitPos(offset) {
        const a = sys.orbitAngle + offset;
        const lx = Math.cos(a) * rx;
        const ly = Math.sin(a) * ry;
        const ox = cx + lx * cosT - ly * sinT;
        const oy = cy + lx * sinT + ly * cosT;
        // 切线方向角
        const dxl = -Math.sin(a) * rx;
        const dyl = Math.cos(a) * ry;
        const dx = dxl * cosT - dyl * sinT;
        const dy = dxl * sinT + dyl * cosT;
        return {
          x: ox,
          y: oy,
          sortY: hy + Math.sin(a) * 26,
          angle: Math.atan2(dy, dx),
          depthScale: 0.88 + 0.18 * ((Math.sin(a) + 1) * 0.5),
        };
      }

      // 每 0.65s 派出一把处于轨道中的飞剑化作流光弧线穿刺附近敌人
      sys.attackTimer -= dt;
      if (sys.attackTimer <= 0 && sys.remaining > 0.55) {
        sys.attackTimer = 0.65;
        const aliveMobs = Array.isArray(mobs) ? mobs.filter(isMobAlive) : [];
        let chosenMob = null;
        let bestDist = 330;
        for (let m = 0; m < aliveMobs.length; m++) {
          const d = Math.hypot(aliveMobs[m].x - hx, aliveMobs[m].y - hy);
          if (d < bestDist) {
            bestDist = d;
            chosenMob = aliveMobs[m];
          }
        }

        if (chosenMob) {
          for (let tries = 0; tries < sys.blades.length; tries++) {
            const idx = (sys.nextBladeCursor + tries) % sys.blades.length;
            const bl = sys.blades[idx];
            if (bl.state === 'orbit') {
              sys.nextBladeCursor = (idx + 1) % sys.blades.length;
              bl.state = 'windup';
              bl.stateAge = 0;
              bl.targetMob = chosenMob;
              bl.targetX = chosenMob.x;
              bl.targetY = chosenMob.y - 24;
              bl.startX = bl.x;
              bl.startY = bl.y;
              bl.hitDone = false;
              break;
            }
          }
        }
      }

      for (let i = 0; i < sys.blades.length; i++) {
        const bl = sys.blades[i];
        const orb = computeOrbitPos(bl.orbitOffset);
        const prevX = bl.x;
        const prevY = bl.y;

        if (bl.state === 'orbit') {
          const expand = sys.remaining < 0.45 ? 1 + (0.45 - sys.remaining) * 0.8 : 1;
          bl.x = lerp(cx, orb.x, expand);
          bl.y = lerp(cy, orb.y, expand);
          bl.sortY = orb.sortY;
          bl.angle = orb.angle;
          bl.depthScale = orb.depthScale;
        } else if (bl.state === 'windup') {
          bl.stateAge += dt;
          if (isMobAlive(bl.targetMob)) {
            bl.targetX = bl.targetMob.x;
            bl.targetY = bl.targetMob.y - 24;
          }
          const angToMob = Math.atan2(bl.targetY - bl.y, bl.targetX - bl.x);
          bl.x -= Math.cos(angToMob) * 75 * dt;
          bl.y -= Math.sin(angToMob) * 75 * dt;
          bl.angle = angToMob;
          bl.sortY = Math.max(hy + 8, bl.y + 30);
          bl.depthScale = 1.08;

          if (bl.stateAge >= 0.085) {
            bl.state = 'dart';
            bl.stateAge = 0;
            bl.startX = bl.x;
            bl.startY = bl.y;
            const midX = (bl.startX + bl.targetX) * 0.5;
            const midY = (bl.startY + bl.targetY) * 0.5;
            const dx = bl.targetX - bl.startX;
            const dy = bl.targetY - bl.startY;
            const len = Math.hypot(dx, dy) || 1;
            const arcSide = bl.idx % 2 === 0 ? -1 : 1;
            bl.ctrlX = midX + (-dy / len) * 44 * arcSide;
            bl.ctrlY = midY + (dx / len) * 44 * arcSide - 18;
          }
        } else if (bl.state === 'dart') {
          bl.stateAge += dt;
          if (isMobAlive(bl.targetMob)) {
            bl.targetX = bl.targetMob.x;
            bl.targetY = bl.targetMob.y - 24;
          }
          const t = clamp(bl.stateAge / 0.19, 0, 1);
          const et = easeOutQuad(t);
          // 穿刺穿过目标略微延伸 22px 凸显利落穿心感
          const overAng = Math.atan2(bl.targetY - bl.ctrlY, bl.targetX - bl.ctrlX);
          const endX = bl.targetX + Math.cos(overAng) * 24;
          const endY = bl.targetY + Math.sin(overAng) * 24;
          bl.x = quadBezier(bl.startX, bl.ctrlX, endX, et);
          bl.y = quadBezier(bl.startY, bl.ctrlY, endY, et);
          bl.angle = Math.atan2(bl.y - prevY, bl.x - prevX);
          bl.sortY = (bl.targetMob ? bl.targetMob.y : bl.y + 24) + 12;
          bl.depthScale = 1.12;

          if (!bl.hitDone && t >= 0.72) {
            bl.hitDone = true;
            spawnImpactSpark(bl.targetX, bl.targetY, '#7ce4ff', 1.15);
            emitDamage(damageCallback, {
              skill: 'orbitBlades',
              x: bl.targetX,
              y: bl.targetY + 24,
              rx: 42,
              ry: 32,
              targetMob: isMobAlive(bl.targetMob) ? bl.targetMob : null,
              dmg: 38,
              kb: 18,
              color: '#9eeaff',
              shake: 1.8,
              isCrit: false,
              hitIndex: bl.idx,
            });
          }

          if (t >= 1) {
            bl.state = 'return';
            bl.stateAge = 0;
            bl.startX = bl.x;
            bl.startY = bl.y;
            const midX = (bl.startX + orb.x) * 0.5;
            const midY = (bl.startY + orb.y) * 0.5;
            bl.ctrlX = midX + (bl.idx % 2 === 0 ? 32 : -32);
            bl.ctrlY = midY - 36;
          }
        } else if (bl.state === 'return') {
          bl.stateAge += dt;
          const t = clamp(bl.stateAge / 0.26, 0, 1);
          const et = easeOutCubic(t);
          bl.x = quadBezier(bl.startX, bl.ctrlX, orb.x, et);
          bl.y = quadBezier(bl.startY, bl.ctrlY, orb.y, et);
          bl.angle = Math.atan2(bl.y - prevY, bl.x - prevX);
          bl.sortY = lerp(bl.sortY, orb.sortY, et);
          bl.depthScale = lerp(1.05, orb.depthScale, et);

          if (t >= 1) {
            bl.state = 'orbit';
            bl.stateAge = 0;
            bl.targetMob = null;
          }
        }

        // 记录丝绸拖尾轨迹点（最多保留 14 帧）
        bl.trail.push({ x: bl.x, y: bl.y });
        const maxTrail = bl.state === 'dart' ? 16 : 12;
        while (bl.trail.length > maxTrail) bl.trail.shift();
      }

      if (sys.remaining <= 0) {
        // 消散前扬起柔和星蓝鎏金星屑
        for (let i = 0; i < sys.blades.length; i++) {
          const bl = sys.blades[i];
          for (let k = 0; k < 4; k++) {
            frontParticles.push({
              kind: 'star',
              x: bl.x + (Math.random() - 0.5) * 14,
              y: bl.y + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 35,
              vy: -30 - Math.random() * 40,
              gravity: -10,
              drag: 0.96,
              size: 3.4 + Math.random() * 2.2,
              color: k % 2 === 0 ? '#8be8ff' : '#ffe388',
              age: 0,
              dur: 0.36 + Math.random() * 0.2,
              rot: Math.random() * Math.PI,
            });
          }
        }
        orbitSystem = null;
      }
    }

    /**
     * 绘制一把精细星蓝鎏金幻影飞剑（半透明星晶剑身 + 鎏金翼护手 + 宝石剑柄 + 丝绸流光尾）
     */
    function drawPhantomBlade(ctx, bl, alpha, isBehind) {
      const sc = (bl.depthScale || 1.0) * (isBehind ? 0.94 : 1.02);
      const bladeAlpha = alpha * (isBehind ? 0.80 : 0.96);

      // 1. 丝绸渐隐流光拖尾
      if (bl.trail.length >= 2) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ribbonW = (bl.state === 'dart' ? 7.5 : 5.2) * sc;
        drawTaperedRibbon(
          ctx,
          bl.trail,
          ribbonW,
          `rgba(166, 240, 255, ${0.72 * bladeAlpha})`,
          `rgba(72, 194, 255, ${0.38 * bladeAlpha})`,
          'rgba(56, 154, 255, 0)'
        );
        // 内层细暖金流光线
        drawTaperedRibbon(
          ctx,
          bl.trail,
          ribbonW * 0.38,
          `rgba(255, 244, 198, ${0.84 * bladeAlpha})`,
          `rgba(255, 212, 108, ${0.40 * bladeAlpha})`,
          'rgba(255, 212, 108, 0)'
        );
        ctx.restore();
      }

      // 2. 幻影飞剑本体（沿速度切线指向 +X）
      ctx.save();
      ctx.translate(bl.x, bl.y);
      ctx.rotate(bl.angle);
      ctx.scale(sc, sc);

      // 外围柔光灵鞘
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawRadialGlow(
        ctx,
        4,
        0,
        20,
        [
          [0, `rgba(190, 246, 255, ${0.42 * bladeAlpha})`],
          [0.55, `rgba(74, 198, 255, ${0.22 * bladeAlpha})`],
          [1, 'rgba(64, 178, 255, 0)'],
        ],
        0.52
      );
      ctx.restore();

      // 半透明星蓝水晶剑刃（上亮下深双棱面）
      const bladeTop = ctx.createLinearGradient(-12, -4, 24, 0);
      bladeTop.addColorStop(0, `rgba(98, 206, 255, ${0.86 * bladeAlpha})`);
      bladeTop.addColorStop(0.55, `rgba(186, 244, 255, ${0.94 * bladeAlpha})`);
      bladeTop.addColorStop(1, `rgba(255, 255, 255, ${0.98 * bladeAlpha})`);
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(14, -4.2);
      ctx.lineTo(-10, -3.2);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fillStyle = bladeTop;
      ctx.fill();

      const bladeBot = ctx.createLinearGradient(-12, 0, 24, 4);
      bladeBot.addColorStop(0, `rgba(38, 120, 216, ${0.86 * bladeAlpha})`);
      bladeBot.addColorStop(0.65, `rgba(88, 194, 252, ${0.90 * bladeAlpha})`);
      bladeBot.addColorStop(1, `rgba(210, 246, 255, ${0.96 * bladeAlpha})`);
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(14, 4.2);
      ctx.lineTo(-10, 3.2);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fillStyle = bladeBot;
      ctx.fill();

      // 剑脊炽白流光线
      ctx.strokeStyle = `rgba(255, 255, 250, ${0.92 * bladeAlpha})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(22.5, 0);
      ctx.stroke();

      // 鎏金羽翼护手与宝石剑柄
      const goldGrad = ctx.createLinearGradient(-18, -8, -8, 8);
      goldGrad.addColorStop(0, `rgba(255, 242, 180, ${0.96 * bladeAlpha})`);
      goldGrad.addColorStop(0.5, `rgba(246, 198, 78, ${0.96 * bladeAlpha})`);
      goldGrad.addColorStop(1, `rgba(176, 120, 32, ${0.92 * bladeAlpha})`);

      ctx.beginPath();
      ctx.moveTo(-8, -2.5);
      ctx.lineTo(-12.5, -8.5);
      ctx.lineTo(-14.5, -3.2);
      ctx.lineTo(-13, 0);
      ctx.lineTo(-14.5, 3.2);
      ctx.lineTo(-12.5, 8.5);
      ctx.lineTo(-8, 2.5);
      ctx.closePath();
      ctx.fillStyle = goldGrad;
      ctx.fill();

      // 剑柄与尾珠
      ctx.fillStyle = `rgba(198, 146, 46, ${0.92 * bladeAlpha})`;
      ctx.fillRect(-20, -1.5, 8, 3);
      ctx.beginPath();
      ctx.arc(-21.5, 0, 2.5, 0, TAU);
      ctx.fillStyle = `rgba(255, 232, 134, ${0.96 * bladeAlpha})`;
      ctx.fill();

      // 护手中央星蓝核心宝石
      ctx.beginPath();
      ctx.arc(-10.8, 0, 2.0, 0, TAU);
      ctx.fillStyle = `rgba(180, 248, 255, ${0.98 * bladeAlpha})`;
      ctx.fill();

      ctx.restore();
    }

    function drawOrbitGround(ctx) {
      if (!orbitSystem) return;
      const sys = orbitSystem;
      if (sys.summonFlash <= 0.01 && sys.age > 0.4) return;
      const flashP = clamp(sys.summonFlash / 0.36, 0, 1);
      if (flashP <= 0.01) return;

      // 召唤瞬间脚下极轻盈的星蓝鎏金唤醒光环
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(sys.centerX, sys.centerY);
      ctx.scale(1, 0.40);
      const r = 42 + (1 - flashP) * 44;
      ctx.strokeStyle = `rgba(128, 224, 255, ${0.65 * flashP})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 224, 130, ${0.55 * flashP})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    function drawOrbitBladesByDepth(ctx, heroY, drawBehind) {
      if (!orbitSystem) return;
      const sys = orbitSystem;
      const introAlpha = clamp(sys.age / 0.22, 0, 1);
      const outroAlpha = sys.remaining < 0.45 ? clamp(sys.remaining / 0.45, 0, 1) : 1.0;
      const alpha = Math.min(introAlpha, outroAlpha);
      if (alpha <= 0.01) return;

      // 同层内按 sortY 从远到近排
      const list = [];
      for (let i = 0; i < sys.blades.length; i++) {
        const bl = sys.blades[i];
        const isBehind = bl.sortY < heroY;
        if (drawBehind ? isBehind : !isBehind) {
          list.push(bl);
        }
      }
      list.sort((a, b) => a.sortY - b.sortY);
      for (let i = 0; i < list.length; i++) {
        drawPhantomBlade(ctx, list[i], alpha, drawBehind);
      }
    }

    // ═══════════════════════════════════════════════════════════════
    // 4. Lv.12 高阶奇观 · 苍穹陨星 (castMeteorStarfall)
    // ═══════════════════════════════════════════════════════════════

    function castMeteorStarfall(hero, targetX, targetY) {
      const hx = hero ? hero.x : 380;
      const hy = hero ? hero.y : 300;
      const dir = hero && hero.facing < 0 ? -1 : 1;
      const tx = typeof targetX === 'number' && !Number.isNaN(targetX) ? targetX : hx + dir * 165;
      const ty = typeof targetY === 'number' && !Number.isNaN(targetY) ? targetY : hy;

      // 预生成 14 道放射状星光射线参数
      const rays = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + (i % 2 === 0 ? 0.04 : -0.05);
        rays.push({
          angle: a,
          len: i % 2 === 0 ? 118 + (i * 19 % 34) : 74 + (i * 13 % 28),
          width: i % 2 === 0 ? 7.5 : 4.2,
          gold: i % 3 !== 1,
        });
      }

      // 蓄力阶段 16 条上升星光微柱参数
      const risingMotes = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        risingMotes.push({
          angle: a,
          distFrac: 0.32 + (i * 37 % 62) / 100,
          phase: (i * 0.19) % 1,
          speed: 0.85 + (i % 4) * 0.28,
          gold: i % 2 === 0,
        });
      }

      const startOffsetX = tx > 380 ? -185 : 185;
      meteors.push({
        tx,
        ty,
        startX: tx + startOffsetX,
        startY: ty - 380,
        age: 0,
        chargeDur: 0.55,
        fallDur: 0.38,
        blastDur: 0.90,
        totalDur: 0.55 + 0.38 + 0.90, // 1.83s
        impacted: false,
        rays,
        risingMotes,
        cometTrail: [],
      });
    }

    function updateMeteors(dt, damageCallback) {
      let targetDim = 0;
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.age += dt;
        const tFallStart = m.chargeDur;
        const tImpact = m.chargeDur + m.fallDur;

        // 计算天光柔和压暗曲线（暖暮星夜氛围，平滑淡入与淡出）
        let dim = 0;
        if (m.age < tFallStart) {
          dim = 0.44 * easeOutCubic(m.age / tFallStart);
        } else if (m.age < tImpact) {
          const fp = (m.age - tFallStart) / m.fallDur;
          dim = 0.44 + 0.12 * fp;
        } else {
          const bp = clamp((m.age - tImpact) / m.blastDur, 0, 1);
          dim = 0.56 * Math.pow(1 - bp, 1.35);
        }
        if (dim > targetDim) targetDim = dim;

        // 阶段 2（陨落）：记录彗尾并持续抛洒蓝金星云微粒
        if (m.age >= tFallStart && m.age <= tImpact) {
          const fp = clamp((m.age - tFallStart) / m.fallDur, 0, 1);
          const accel = Math.pow(fp, 1.55);
          const mx = lerp(m.startX, m.tx, accel);
          const my = lerp(m.startY, m.ty - 14, accel);
          m.cometTrail.push({ x: mx, y: my });
          if (m.cometTrail.length > 18) m.cometTrail.shift();

          // 每帧甩出 2–3 颗蓝金星云火花
          for (let s = 0; s < 3; s++) {
            frontParticles.push({
              kind: s === 0 ? 'star' : 'ember',
              x: mx + (Math.random() - 0.5) * 26,
              y: my + (Math.random() - 0.5) * 26,
              vx: (m.startX - m.tx) * 0.18 + (Math.random() - 0.5) * 70,
              vy: (m.startY - m.ty) * 0.18 + (Math.random() - 0.5) * 60,
              gravity: 25,
              drag: 0.94,
              size: 2.6 + Math.random() * 3.8,
              color: s === 0 ? '#fff2b0' : (s === 1 ? '#5ad4ff' : '#ffb84d'),
              age: 0,
              dur: 0.28 + Math.random() * 0.24,
              rot: Math.random() * TAU,
            });
          }
        }

        // 阶段 3 入口（陨星触地瞬间）：引爆全屏奇观！
        if (!m.impacted && m.age >= tImpact) {
          m.impacted = true;
          screenFlash = 0.72;
          screenFlashWarm = false;
          emitDamage(damageCallback, {
            skill: 'meteorStarfall',
            x: m.tx,
            y: m.ty,
            rx: 142,
            ry: 76,
            targetMob: null,
            dmg: 148,
            kb: 54,
            color: '#ffe57a',
            shake: 8.5,
            isCrit: true,
            hitIndex: 0,
          });

          // 32 枚漂浮上升的暖金余烬星屑 + 星蓝星芒（满足 ≥25 枚奇观余韵）
          for (let k = 0; k < 34; k++) {
            const ang = Math.random() * TAU;
            const spreadR = 14 + Math.random() * 112;
            const px = m.tx + Math.cos(ang) * spreadR;
            const py = m.ty + Math.sin(ang) * spreadR * 0.45 - Math.random() * 24;
            frontParticles.push({
              kind: k % 3 === 0 ? 'star' : 'floatEmber',
              x: px,
              y: py,
              vx: Math.cos(ang) * (18 + Math.random() * 44),
              vy: -(32 + Math.random() * 68),
              gravity: -18,
              drag: 0.97,
              swayPhase: Math.random() * TAU,
              swayAmp: 12 + Math.random() * 18,
              size: k % 3 === 0 ? (3.6 + Math.random() * 3.4) : (2.4 + Math.random() * 3.0),
              color: k % 4 === 0 ? '#8ae6ff' : (k % 2 === 0 ? '#ffe480' : '#ffba52'),
              age: 0,
              dur: 0.72 + Math.random() * 0.65,
              rot: Math.random() * TAU,
            });
          }
        }

        if (m.age >= m.totalDur) {
          meteors.splice(i, 1);
        }
      }

      // 平滑逼近目标天光压暗值
      skyDimAlpha += (targetDim - skyDimAlpha) * Math.min(1, dt * 10);
      if (targetDim === 0 && skyDimAlpha < 0.004) skyDimAlpha = 0;
    }

    /**
     * 苍穹陨星 · 地面 3 层反向缓慢旋转鎏金/天蓝星盘符文阵 + 2 层透视冲击波
     */
    function drawMeteorGround(ctx) {
      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        const tImpact = m.chargeDur + m.fallDur;

        // A. 3 层反向旋转星盘符文阵（蓄力展开 → 陨落聚能 → 爆破余辉淡出）
        const arrayAlpha = m.age < 0.14
          ? easeOutQuad(m.age / 0.14)
          : (m.age < tImpact ? 1.0 : Math.max(0, 1 - (m.age - tImpact) / 0.62));

        if (arrayAlpha > 0.01) {
          const openScale = m.age < m.chargeDur
            ? (0.58 + 0.42 * easeOutBack(m.age / m.chargeDur))
            : (m.age < tImpact ? (1.0 - 0.07 * ((m.age - m.chargeDur) / m.fallDur)) : (0.93 + 0.20 * ((m.age - tImpact) / 0.62)));
          const R = 114 * openScale;
          const chargeBoost = m.age < tImpact ? (0.78 + 0.22 * Math.sin(m.age * 11)) : 1.0;

          ctx.save();
          ctx.translate(m.tx, m.ty);
          ctx.scale(1, 0.45); // 2.5D 透视椭圆星盘

          // 柔和星夜底盘暗晕（让鎏金/天蓝星盘在明亮草地上宛若浮雕发光）
          drawRadialGlow(
            ctx,
            0,
            0,
            R * 1.18,
            [
              [0, `rgba(18, 34, 72, ${0.42 * arrayAlpha})`],
              [0.65, `rgba(22, 46, 94, ${0.26 * arrayAlpha})`],
              [1, 'rgba(18, 34, 72, 0)'],
            ],
            1
          );

          ctx.globalCompositeOperation = 'lighter';

          // 第 1 层（外环 · 顺时针缓转）：鎏金星盘双环 + 24 刻度 + 6 向菱形星标
          ctx.save();
          ctx.rotate(m.age * 0.55);
          ctx.strokeStyle = `rgba(255, 218, 118, ${0.88 * arrayAlpha * chargeBoost})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(0, 0, R, 0, TAU);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 240, 184, ${0.55 * arrayAlpha})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, R * 0.90, 0, TAU);
          ctx.stroke();

          // 24 星盘刻度线 + 6 枚外环鎏金菱形星标
          for (let k = 0; k < 24; k++) {
            const a = (k / 24) * TAU;
            const isMajor = k % 4 === 0;
            ctx.strokeStyle = isMajor
              ? `rgba(255, 236, 162, ${0.92 * arrayAlpha})`
              : `rgba(130, 218, 255, ${0.52 * arrayAlpha})`;
            ctx.lineWidth = isMajor ? 2.2 : 1.1;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * R * 0.90, Math.sin(a) * R * 0.90);
            ctx.lineTo(Math.cos(a) * R * (isMajor ? 1.06 : 0.99), Math.sin(a) * R * (isMajor ? 1.06 : 0.99));
            ctx.stroke();

            if (isMajor) {
              drawFourPointStar(
                ctx,
                Math.cos(a) * R * 1.02,
                Math.sin(a) * R * 1.02,
                7.5,
                2.4,
                a,
                `rgba(255, 242, 190, ${0.95 * arrayAlpha})`
              );
            }
          }
          ctx.restore();

          // 第 2 层（中环 · 逆时针中速旋转）：天蓝六芒星宿阵 + 星宿连线节点
          ctx.save();
          ctx.rotate(-m.age * 0.92);
          const rMid = R * 0.74;
          ctx.strokeStyle = `rgba(92, 212, 255, ${0.86 * arrayAlpha * chargeBoost})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, rMid, 0, TAU);
          ctx.stroke();

          // 交错双正三角构成六芒星阵
          for (let tri = 0; tri < 2; tri++) {
            ctx.beginPath();
            for (let v = 0; v < 3; v++) {
              const a = (v * TAU) / 3 + (tri * Math.PI) / 3;
              const px = Math.cos(a) * rMid;
              const py = Math.sin(a) * rMid;
              if (v === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.strokeStyle = tri === 0
              ? `rgba(116, 224, 255, ${0.84 * arrayAlpha})`
              : `rgba(255, 220, 124, ${0.78 * arrayAlpha})`;
            ctx.lineWidth = 2.0;
            ctx.stroke();
          }

          // 6 枚星宿节点 + 内环弦连线
          for (let k = 0; k < 6; k++) {
            const a = (k * TAU) / 6;
            const nx = Math.cos(a) * rMid;
            const ny = Math.sin(a) * rMid;
            drawRadialGlow(
              ctx,
              nx,
              ny,
              11,
              [
                [0, `rgba(255, 252, 232, ${0.95 * arrayAlpha})`],
                [0.45, `rgba(112, 224, 255, ${0.65 * arrayAlpha})`],
                [1, 'rgba(80, 198, 255, 0)'],
              ],
              1
            );
          }
          ctx.restore();

          // 第 3 层（内环 · 顺时针快转）：星罗罗盘芯 + 聚能脉冲心核
          ctx.save();
          ctx.rotate(m.age * 1.48);
          const rIn = R * 0.42;
          ctx.strokeStyle = `rgba(255, 234, 152, ${0.90 * arrayAlpha})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, rIn, 0, TAU);
          ctx.stroke();

          for (let k = 0; k < 8; k++) {
            const a = (k * TAU) / 8;
            ctx.strokeStyle = k % 2 === 0
              ? `rgba(255, 246, 200, ${0.82 * arrayAlpha})`
              : `rgba(128, 228, 255, ${0.72 * arrayAlpha})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rIn * 0.40, Math.sin(a) * rIn * 0.40);
            ctx.lineTo(Math.cos(a) * rIn * 1.02, Math.sin(a) * rIn * 1.02);
            ctx.stroke();
          }
          drawRadialGlow(
            ctx,
            0,
            0,
            rIn * 0.95,
            [
              [0, `rgba(255, 252, 226, ${0.78 * arrayAlpha * chargeBoost})`],
              [0.5, `rgba(98, 214, 255, ${0.42 * arrayAlpha})`],
              [1, 'rgba(64, 184, 255, 0)'],
            ],
            1
          );
          ctx.restore();

          ctx.restore();
        }

        // B. 阶段 3（爆破）：2 层透视椭圆星尘冲击波 + 地面灼辉余光
        if (m.age >= tImpact) {
          const bp = clamp((m.age - tImpact) / m.blastDur, 0, 1);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          // 落点星尘余辉地面浅晕
          const scorchFade = Math.max(0, 1 - bp);
          drawRadialGlow(
            ctx,
            m.tx,
            m.ty,
            128 * (0.65 + 0.35 * easeOutQuad(bp)),
            [
              [0, `rgba(255, 248, 210, ${0.62 * scorchFade})`],
              [0.42, `rgba(92, 212, 255, ${0.40 * scorchFade})`],
              [0.78, `rgba(255, 198, 86, ${0.18 * scorchFade})`],
              [1, 'rgba(56, 178, 255, 0)'],
            ],
            0.46
          );

          // 冲击波 1（主星蓝鎏金外环，高速扩散）
          const w1p = clamp(bp / 0.62, 0, 1);
          if (w1p < 1) {
            const r1 = lerp(20, 174, easeOutCubic(w1p));
            const a1 = Math.pow(1 - w1p, 1.35);
            ctx.save();
            ctx.translate(m.tx, m.ty);
            ctx.scale(1, 0.46);
            ctx.strokeStyle = `rgba(118, 228, 255, ${0.88 * a1})`;
            ctx.lineWidth = 9.5 * (1 - w1p * 0.65);
            ctx.beginPath();
            ctx.arc(0, 0, r1, 0, TAU);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 252, 232, ${0.95 * a1})`;
            ctx.lineWidth = 2.8 * (1 - w1p * 0.5);
            ctx.beginPath();
            ctx.arc(0, 0, r1 * 0.98, 0, TAU);
            ctx.stroke();
            ctx.restore();
          }

          // 冲击波 2（错峰 0.08s 暖金次环，层次翻倍）
          if (m.age >= tImpact + 0.08) {
            const w2p = clamp((m.age - tImpact - 0.08) / 0.64, 0, 1);
            if (w2p < 1) {
              const r2 = lerp(14, 142, easeOutCubic(w2p));
              const a2 = Math.pow(1 - w2p, 1.3);
              ctx.save();
              ctx.translate(m.tx, m.ty);
              ctx.scale(1, 0.46);
              ctx.strokeStyle = `rgba(255, 214, 108, ${0.86 * a2})`;
              ctx.lineWidth = 6.5 * (1 - w2p * 0.65);
              ctx.beginPath();
              ctx.arc(0, 0, r2, 0, TAU);
              ctx.stroke();
              ctx.restore();
            }
          }
          ctx.restore();
        }
      }
    }

    /**
     * 苍穹陨星 · 前景层（上升光柱粒子 + 巨型蓝金星云彗尾陨星 + 爆破核心白金爆闪 & 放射状星光射线）
     */
    function drawMeteorFront(ctx) {
      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        const tFallStart = m.chargeDur;
        const tImpact = m.chargeDur + m.fallDur;

        // 阶段 1 & 2：星盘上升光柱细丝粒子
        if (m.age < tImpact + 0.12) {
          const riseFade = m.age < tImpact ? clamp(m.age / 0.16, 0, 1) : Math.max(0, 1 - (m.age - tImpact) / 0.12);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let k = 0; k < m.risingMotes.length; k++) {
            const rm = m.risingMotes[k];
            const cycle = (rm.phase + m.age * rm.speed) % 1;
            const dist = rm.distFrac * 102;
            const px = m.tx + Math.cos(rm.angle + m.age * 0.45) * dist;
            const baseY = m.ty + Math.sin(rm.angle + m.age * 0.45) * dist * 0.44;
            const py = baseY - cycle * 118;
            const ma = Math.sin(cycle * Math.PI) * riseFade;
            const segH = 16 + cycle * 22;

            const g = ctx.createLinearGradient(px, py - segH, px, py + 4);
            g.addColorStop(0, 'rgba(255, 255, 255, 0)');
            g.addColorStop(0.55, rm.gold ? `rgba(255, 224, 126, ${0.85 * ma})` : `rgba(116, 228, 255, ${0.85 * ma})`);
            g.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.strokeStyle = g;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(px, py - segH);
            ctx.lineTo(px, py + 4);
            ctx.stroke();

            drawFourPointStar(
              ctx,
              px,
              py - segH * 0.35,
              3.8 * ma,
              1.0 * ma,
              0,
              rm.gold ? `rgba(255, 246, 198, ${0.95 * ma})` : `rgba(205, 248, 255, ${0.95 * ma})`
            );
          }
          ctx.restore();
        }

        // 阶段 2：巨型星陨斜向坠落（蓝金多层星云彗尾 + 激波弧 + 灼热星核）
        if (m.age >= tFallStart && m.age <= tImpact + 0.04) {
          const fp = clamp((m.age - tFallStart) / m.fallDur, 0, 1);
          const accel = Math.pow(fp, 1.55);
          const mx = lerp(m.startX, m.tx, accel);
          const my = lerp(m.startY, m.ty - 14, accel);
          const fallAng = Math.atan2(m.ty - 14 - m.startY, m.tx - m.startX);

          ctx.save();
          // 1. 多层蓝金星云彗尾（宽外层靛蓝星云 → 中层星青等离子 → 炽热金白内焰）
          if (m.cometTrail.length >= 2) {
            drawTaperedRibbon(
              ctx,
              m.cometTrail,
              34,
              'rgba(48, 124, 245, 0.72)',
              'rgba(74, 96, 220, 0.36)',
              'rgba(42, 48, 148, 0)'
            );
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            drawTaperedRibbon(
              ctx,
              m.cometTrail,
              23,
              'rgba(104, 224, 255, 0.88)',
              'rgba(62, 180, 255, 0.44)',
              'rgba(52, 140, 255, 0)'
            );
            drawTaperedRibbon(
              ctx,
              m.cometTrail,
              12.5,
              'rgba(255, 250, 214, 0.96)',
              'rgba(255, 204, 92, 0.68)',
              'rgba(255, 168, 56, 0)'
            );
            ctx.restore();
          }

          // 2. 巨型陨星本体与破空气流激波
          ctx.translate(mx, my);
          ctx.rotate(fallAng);

          // 迎风激波弓形光幕
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(186, 244, 255, 0.85)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(-4, 0, 32, -Math.PI * 0.44, Math.PI * 0.44);
          ctx.stroke();

          // 外围蓝金耀斑晕
          drawRadialGlow(
            ctx,
            0,
            0,
            52,
            [
              [0, 'rgba(255, 255, 246, 0.98)'],
              [0.28, 'rgba(255, 224, 120, 0.92)'],
              [0.56, 'rgba(72, 206, 255, 0.64)'],
              [0.82, 'rgba(64, 118, 246, 0.25)'],
              [1, 'rgba(48, 88, 220, 0)'],
            ],
            0.92
          );
          ctx.restore();

          // 陨星灼热固态内核（略带暖金熔岩棱感）
          const coreG = ctx.createRadialGradient(4, -3, 2, 0, 0, 22);
          coreG.addColorStop(0, '#ffffff');
          coreG.addColorStop(0.45, '#fff0a6');
          coreG.addColorStop(0.78, '#ffae42');
          coreG.addColorStop(1, '#4cc4ff');
          ctx.fillStyle = coreG;
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, TAU);
          ctx.fill();

          // 核芯星芒十字闪耀
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          drawFourPointStar(ctx, 2, 0, 34, 5.5, m.age * 4, 'rgba(255, 252, 232, 0.92)');
          ctx.restore();

          ctx.restore();
        }

        // 阶段 3：落点白金核心爆闪 + 14 道放射状星光射线
        if (m.age >= tImpact) {
          const bp = clamp((m.age - tImpact) / m.blastDur, 0, 1);
          const coreFade = bp < 0.14 ? easeOutQuad(bp / 0.14) : Math.max(0, 1 - (bp - 0.14) / 0.52);
          const rayFade = bp < 0.08 ? (bp / 0.08) : Math.max(0, 1 - (bp - 0.08) / 0.64);
          const cy = m.ty - 14;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          // 14 道放射状星光射线（渐细菱光束，层次丰富）
          if (rayFade > 0.01) {
            const stretch = 0.35 + 0.85 * easeOutCubic(Math.min(1, bp / 0.42));
            for (let rIdx = 0; rIdx < m.rays.length; rIdx++) {
              const ray = m.rays[rIdx];
              const rLen = ray.len * stretch;
              const rW = ray.width * (1 - bp * 0.55);
              ctx.save();
              ctx.translate(m.tx, cy);
              ctx.rotate(ray.angle);

              const rg = ctx.createLinearGradient(0, 0, rLen, 0);
              rg.addColorStop(0, `rgba(255, 255, 245, ${0.95 * rayFade})`);
              rg.addColorStop(0.42, ray.gold
                ? `rgba(255, 224, 120, ${0.72 * rayFade})`
                : `rgba(112, 226, 255, ${0.74 * rayFade})`);
              rg.addColorStop(1, 'rgba(112, 226, 255, 0)');

              ctx.beginPath();
              ctx.moveTo(0, -rW * 0.5);
              ctx.lineTo(rLen, 0);
              ctx.lineTo(0, rW * 0.5);
              ctx.closePath();
              ctx.fillStyle = rg;
              ctx.fill();
              ctx.restore();
            }
          }

          // 白金核心爆闪球 + 巨型八芒星闪
          if (coreFade > 0.01) {
            const flashR = lerp(32, 118, easeOutCubic(Math.min(1, bp / 0.36)));
            drawRadialGlow(
              ctx,
              m.tx,
              cy,
              flashR,
              [
                [0, `rgba(255, 255, 255, ${0.98 * coreFade})`],
                [0.30, `rgba(255, 244, 190, ${0.86 * coreFade})`],
                [0.62, `rgba(104, 222, 255, ${0.46 * coreFade})`],
                [1, 'rgba(72, 180, 255, 0)'],
              ],
              0.88
            );
            drawFourPointStar(ctx, m.tx, cy, flashR * 1.12, flashR * 0.14, bp * 0.35, `rgba(255, 255, 245, ${0.96 * coreFade})`);
            drawFourPointStar(ctx, m.tx, cy, flashR * 0.76, flashR * 0.10, Math.PI / 4 + bp * 0.35, `rgba(176, 242, 255, ${0.84 * coreFade})`);
          }

          ctx.restore();
        }
      }
    }

    // ═══════════════════════════════════════════════════════════════
    // 5. 粒子 & 爆闪统一更新与绘制
    // ═══════════════════════════════════════════════════════════════

    function updateParticles(dt) {
      for (let i = groundParticles.length - 1; i >= 0; i--) {
        const p = groundParticles[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.08, dt);
        p.vy *= Math.pow(0.22, dt);
        if (p.age >= p.dur) groundParticles.splice(i, 1);
      }

      for (let i = frontParticles.length - 1; i >= 0; i--) {
        const p = frontParticles[i];
        p.age += dt;
        if (p.kind === 'floatEmber') {
          p.x += (p.vx + Math.sin(time * 4.5 + p.swayPhase) * p.swayAmp) * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(0.35, dt);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += (p.gravity || 0) * dt;
          if (p.drag) {
            const d = Math.pow(p.drag, dt * 60);
            p.vx *= d;
            p.vy *= d;
          }
          if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
        }
        if (p.age >= p.dur) frontParticles.splice(i, 1);
      }

      for (let i = impactBursts.length - 1; i >= 0; i--) {
        impactBursts[i].age += dt;
        if (impactBursts[i].age >= impactBursts[i].dur) impactBursts.splice(i, 1);
      }
    }

    function drawGroundParticles(ctx) {
      for (let i = 0; i < groundParticles.length; i++) {
        const p = groundParticles[i];
        const frac = clamp(p.age / p.dur, 0, 1);
        const alpha = Math.sin(Math.min(1, frac / 0.18) * Math.PI * 0.5) * Math.pow(1 - frac, 1.35);
        if (alpha <= 0.01) continue;
        const r = p.size * (1 + frac * (p.grow || 1.2));

        drawRadialGlow(
          ctx,
          p.x,
          p.y,
          r,
          [
            [0, hexToRgba(p.color, 0.56 * alpha)],
            [0.55, hexToRgba(p.color, 0.28 * alpha)],
            [1, hexToRgba(p.color, 0)],
          ],
          0.72
        );
      }
    }

    function drawFrontParticlesAndBursts(ctx) {
      // 1. 清透命中接触点星芒（screen 混合：紧凑 4 芒星光十字闪 + 5 条 1.2px 短放射打击线）
      for (let i = 0; i < impactBursts.length; i++) {
        const b = impactBursts[i];
        const bp = clamp(b.age / b.dur, 0, 1);
        const fade = Math.pow(1 - bp, 1.35);
        const pop = easeOutCubic(Math.min(1, bp / 0.38));
        const r = (9 + 11 * pop) * b.scale;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // 紧凑接触点柔和星核
        drawRadialGlow(
          ctx,
          b.x,
          b.y,
          r * 0.95,
          [
            [0, `rgba(255, 255, 248, ${0.92 * fade})`],
            [0.45, hexToRgba(b.color, 0.52 * fade)],
            [1, hexToRgba(b.color, 0)],
          ],
          1
        );

        // 紧凑 4 芒星光十字闪（外彩十字 + 纯白锐芯）
        drawFourPointStar(ctx, b.x, b.y, r * 1.18, r * 0.16, b.rot, hexToRgba(b.color, 0.90 * fade));
        drawFourPointStar(ctx, b.x, b.y, r * 0.76, r * 0.12, b.rot, `rgba(255, 255, 250, ${0.96 * fade})`);

        // 5 条极细 (1.2px) 短放射打击线
        if (b.lines && b.lines.length) {
          ctx.lineWidth = 1.2;
          ctx.lineCap = 'round';
          for (let k = 0; k < b.lines.length; k++) {
            const ln = b.lines[k];
            const r0 = ln.innerR * (0.45 + 0.75 * bp);
            const r1 = ln.outerR * (0.42 + 0.70 * pop);
            const cosA = Math.cos(ln.angle);
            const sinA = Math.sin(ln.angle);
            ctx.strokeStyle = k % 2 === 0
              ? `rgba(255, 254, 242, ${0.92 * fade})`
              : hexToRgba(b.color, 0.85 * fade);
            ctx.beginPath();
            ctx.moveTo(b.x + cosA * r0, b.y + sinA * r0);
            ctx.lineTo(b.x + cosA * r1, b.y + sinA * r1);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 2. 前景细腻粒子
      for (let i = 0; i < frontParticles.length; i++) {
        const p = frontParticles[i];
        const frac = clamp(p.age / p.dur, 0, 1);
        const fade = frac < 0.14 ? (frac / 0.14) : Math.pow(1 - (frac - 0.14) / 0.86, 1.25);
        if (fade <= 0.01) continue;

        ctx.save();
        if (p.kind === 'crystal') {
          // 发光多面体晶屑（带实色体 + 亮白边缘）
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot || 0);
          const s = p.size * (1 - frac * 0.35);
          ctx.fillStyle = hexToRgba(p.color, 0.90 * fade);
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.35);
          ctx.lineTo(s * 0.72, 0);
          ctx.lineTo(0, s * 1.1);
          ctx.lineTo(-s * 0.72, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.88 * fade})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        } else if (p.kind === 'needle') {
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          const len = p.size * 2.2 * (1 - frac * 0.4);
          ctx.fillStyle = hexToRgba(p.color, 0.92 * fade);
          ctx.beginPath();
          ctx.moveTo(len, 0);
          ctx.lineTo(0, -p.size * 0.38);
          ctx.lineTo(-len * 0.7, 0);
          ctx.lineTo(0, p.size * 0.38);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'leaf') {
          // 旋转草叶粒子（Lv.8 炽风回旋斩卷起草地鲜活细节）
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot || 0);
          const s = p.size * (1 - frac * 0.25);
          ctx.fillStyle = hexToRgba(p.color, 0.92 * fade);
          ctx.beginPath();
          ctx.moveTo(s * 1.45, 0);
          ctx.quadraticCurveTo(0, -s * 0.72, -s * 1.25, 0);
          ctx.quadraticCurveTo(0, s * 0.72, s * 1.45, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(235, 255, 200, ${0.55 * fade})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(-s * 0.9, 0);
          ctx.lineTo(s * 1.1, 0);
          ctx.stroke();
        } else if (p.kind === 'star') {
          ctx.globalCompositeOperation = 'lighter';
          const twinkle = 0.72 + 0.28 * Math.sin(time * 18 + i * 2.1);
          const r = p.size * 1.55 * twinkle;
          drawFourPointStar(ctx, p.x, p.y, r, r * 0.24, (p.rot || 0) + frac * 1.2, hexToRgba(p.color, 0.94 * fade));
          drawFourPointStar(ctx, p.x, p.y, r * 0.55, r * 0.14, (p.rot || 0) + frac * 1.2, `rgba(255, 255, 255, ${0.95 * fade})`);
        } else {
          // ember / floatEmber：暖金柔光漂浮余烬
          ctx.globalCompositeOperation = 'lighter';
          const twinkle = 0.78 + 0.22 * Math.sin(time * 12 + i * 1.7);
          const r = p.size * (1.2 + 0.5 * twinkle);
          drawRadialGlow(
            ctx,
            p.x,
            p.y,
            r * 2.1,
            [
              [0, `rgba(255, 255, 240, ${0.95 * fade})`],
              [0.42, hexToRgba(p.color, 0.72 * fade)],
              [1, hexToRgba(p.color, 0)],
            ],
            1
          );
        }
        ctx.restore();
      }
    }

    function hexToRgba(hex, alpha) {
      if (!hex || hex[0] !== '#') return `rgba(255,255,255,${alpha})`;
      const c = hex.length === 4
        ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
        : hex.slice(1, 7);
      const num = parseInt(c, 16);
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;
      return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
    }


    // ═══════════════════════════════════════════════════════════════
    // 5B. 西方骑士长剑纯物理十技引擎（S01–S10 · 80 帧全物理 Flipbook + 全量 #F1–#F12 / #1–#14 驱动）
    // ═══════════════════════════════════════════════════════════════

    function spawnMeadowDust(_x, _y, _dir, _count, _speedScale) {
      // SOP v2.0 洁净底座：禁用程序 createRadialGradient 喷枪尘团，待接入硬边赛璐璐精灵组件 (vfx_aux_cel_dust_0..5.png)
    }

    function spawnCoolSilverMotes(x, y, dir, count, spreadRad) {
      const sp = typeof spreadRad === 'number' ? spreadRad : 0.9;
      const n = Math.min(10, count || 4);
      for (let i = 0; i < n; i++) {
        if (frontParticles.length >= 54) break;
        const off = ((i / Math.max(1, n - 1)) - 0.5) * sp * 2 + (Math.random() - 0.5) * 0.2;
        const ang = dir >= 0 ? off : Math.PI - off;
        const spd = 48 + Math.random() * 88;
        frontParticles.push({
          kind: i % 3 === 0 ? 'star' : 'ember',
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 10,
          gravity: 56,
          drag: 0.93,
          size: i % 3 === 0 ? 2.5 : (1.8 + Math.random() * 1.4),
          color: i % 2 === 0 ? '#f4fbff' : '#8cb8dc',
          age: 0,
          dur: 0.18 + Math.random() * 0.14,
          rot: ang,
        });
      }
    }

    function spawnGrassLeaves(x, y, dir, count) {
      const n = Math.min(6, count || 3);
      for (let i = 0; i < n; i++) {
        if (frontParticles.length >= 54) break;
        const a = (dir >= 0 ? Math.PI : 0) + (Math.random() - 0.5) * 1.4;
        const spd = 38 + Math.random() * 64;
        frontParticles.push({
          kind: 'leaf',
          x: x + (Math.random() - 0.5) * 18,
          y: y - 4 - Math.random() * 18,
          vx: Math.cos(a) * spd,
          vy: -22 - Math.random() * 34,
          gravity: 88,
          drag: 0.94,
          size: 3.4 + Math.random() * 1.6,
          color: i % 2 === 0 ? '#84db62' : '#a8ec7c',
          age: 0,
          dur: 0.30 + Math.random() * 0.18,
          rot: a,
          spin: (Math.random() - 0.5) * 14,
        });
      }
    }

    function makeCycloneMotes(dir) {
      const orbitMotes = [];
      for (let i = 0; i < 12; i++) {
        orbitMotes.push({
          isLeaf: i % 3 !== 2,
          baseAng: (i / 12) * TAU,
          radius: 62 + (i * 23 % 44),
          baseHeight: 12 + (i * 19 % 34),
          riseSpeed: 20 + (i % 4) * 9,
          angSpeed: (9.2 + (i % 4) * 1.4) * dir,
          size: i % 3 !== 2 ? (3.6 + (i % 3) * 0.9) : (2.2 + (i % 3) * 0.8),
          color: i % 3 !== 2
            ? (i % 2 === 0 ? '#7ed957' : '#a8eb6e')
            : (i % 2 === 0 ? '#f4fbff' : '#8cb8dc'),
        });
      }
      return orbitMotes;
    }

    function createSwordEffectInstance(skillKey, hero, opts) {
      const sk = resolveNormSkillKey(skillKey);
      const feel = skillFeel[sk];
      const o = opts || {};
      const dir = (typeof o.dir === 'number' && o.dir !== 0)
        ? (o.dir > 0 ? 1 : -1)
        : (hero && hero.facing < 0 ? -1 : 1);
      const hx = hero && typeof hero.x === 'number' ? hero.x : 380;
      const hy = hero && typeof hero.y === 'number' ? hero.y : 300;
      const originX = typeof o.originX === 'number' ? o.originX : hx;
      const originY = typeof o.originY === 'number' ? o.originY : hy;
      const m0 = evalSkillFeelMotion(sk, 0, dir, null, feel);

      const resolvedVersionMode = (o.versionMode === 'v1' || o.aetherMode === 'v1')
        ? 'v1'
        : ((o.versionMode === 'v2' || o.aetherMode === 'v2') ? 'v2' : getSkillVersionModeGlobal(sk));
      return {
        skillKey: sk,
        originX,
        originY,
        curX: hx,
        curY: hy,
        curZ: 0,
        launchX: originX,
        launchY: originY,
        launchLocked: false,
        landX: originX,
        landY: originY,
        landLocked: false,
        dir,
        ageMs: 0,
        totalMs: m0.totalMs,
        frozen: !!o.frozen,
        clampFn: typeof o.clampFn === 'function' ? o.clampFn : null,
        versionMode: resolvedVersionMode,
        aetherMode: sk === 'aether_knight_waltz'
          ? (o.aetherMode === 'v1' || o.versionMode === 'v1' ? 'v1' : (o.aetherMode === 'v2' || o.versionMode === 'v2' ? 'v2' : getAetherModeGlobal()))
          : 'v1',
        hitMask: [false, false, false, false, false, false, false, false],
        launchDustDone: false,
        brakeDustDone: false,
        trailEmitTimer: 0,
        // SOP v2.8：S03 v2 严禁 makeCycloneMotes 程序散点，仅保留给 S03 v1 A/B 对照
        orbitMotes: (sk === 'cyclone_advance' && resolvedVersionMode === 'v1') ? makeCycloneMotes(dir) : null,
      };
    }

    function castSwordSkill(skillKey, hero, opts) {
      ensureFlipbooksPreloaded();
      const sk = resolveNormSkillKey(skillKey);
      activeSkillKey = sk;
      if (SOP_V2_UPGRADED_SKILLS.indexOf(sk) >= 0) {
        hitCelStars.length = 0;
        resetHitStarTelemetry(sk);
      }
      const ef = createSwordEffectInstance(sk, hero, opts);
      swordEffects.push(ef);
      spawnMeadowDust(ef.originX, ef.originY, ef.dir, 3, 0.85);
      return ef;
    }

    // 10 招实名施放快捷入口（S01–S10）
    function castCrossSlash(hero, opts)            { return castSwordSkill('cross_slash', hero, opts); }
    function castSonicBladeWave(hero, opts)        { return castSwordSkill('sonic_blade_wave', hero, opts); }
    function castCycloneAdvance(hero, opts)        { return castSwordSkill('cyclone_advance', hero, opts); }
    function castSwordRainFlurry(hero, opts)       { return castSwordSkill('sword_rain_flurry', hero, opts); }
    function castAetherKnightWaltz(hero, opts)     { return castSwordSkill('aether_knight_waltz', hero, opts); }
    function castFanBladeVolley(hero, opts)        { return castSwordSkill('fan_blade_volley', hero, opts); }
    function castVanguardWedgeCharge(hero, opts)   { return castSwordSkill('vanguard_wedge_charge', hero, opts); }
    function castZigzagPhantomBlitz(hero, opts)    { return castSwordSkill('zigzag_phantom_blitz', hero, opts); }
    function castHoverWhirlDisc(hero, opts)        { return castSwordSkill('hover_whirl_disc', hero, opts); }
    function castRadialStarburstPulse(hero, opts)  { return castSwordSkill('radial_starburst_pulse', hero, opts); }

    // 兼容旧版 4 招施放名（优雅映射到对应纯物理母本）
    function castThrust(hero)                      { return castSwordRainFlurry(hero); }
    function castFlameDashSlash(hero, sx, sy, ex, ey, dirArg) {
      return castVanguardWedgeCharge(hero, { originX: sx, originY: sy, dir: dirArg });
    }
    function castBlazingWhirlwind(hero)            { return castCycloneAdvance(hero); }
    function castStarflameCleave(hero, dirArg)     { return castAetherKnightWaltz(hero, { dir: typeof dirArg === 'number' ? dirArg : undefined }); }

    function updateSwordEffects(dt, hero, damageCallback, mobs) {
      for (let i = swordEffects.length - 1; i >= 0; i--) {
        const ef = swordEffects[i];
        const sk = ef.skillKey;
        const feel = skillFeel[sk];
        const cfg = skillTuning[sk];
        const sc = cfg.scale;
        const m = evalSkillFeelMotion(sk, ef.ageMs, ef.dir, null, feel);
        ef.totalMs = m.totalMs;

        if (hero && !ef.frozen) {
          ef.curX = hero.x;
          ef.curY = hero.y;
          ef.curZ = typeof hero.zLift === 'number' ? hero.zLift : m.zLift;
        }
        if (ef.frozen) {
          ef.curZ = m.zLift;
          continue;
        }

        ef.ageMs += dt * 1000;
        const tMs = ef.ageMs;
        const mt = evalSkillFeelMotion(sk, tMs, ef.dir, null, feel);
        ef.curZ = mt.zLift;

        // 起势蹬地微尘 + 脱手发射点定锚
        if (!ef.launchDustDone && tMs >= mt.windupMs) {
          ef.launchDustDone = true;
          spawnMeadowDust(ef.curX, ef.curY, ef.dir, 5, 1.15);
          if (sk === 'cyclone_advance' || sk === 'vanguard_wedge_charge') {
            addShake(2.2);
          } else {
            addShake(1.4);
          }
        }
        if (!ef.launchLocked && tMs >= mt.vfxStartMs) {
          ef.launchLocked = true;
          ef.launchX = ef.curX;
          ef.launchY = ef.curY;
        }
        if (!ef.brakeDustDone && tMs >= mt.windupMs + mt.activeMs) {
          ef.brakeDustDone = true;
          spawnMeadowDust(ef.curX + ef.dir * 10, ef.curY, -ef.dir, 4, 0.9);
          if (sk === 'cyclone_advance' && ef.versionMode === 'v1') {
            spawnGrassLeaves(ef.curX, ef.curY, ef.dir, 5);
          }
        }

        // 脱手地波 / 破阵冲锋沿途轻盈草叶尘土尾流（总粒子严格 <= 60）
        if ((sk === 'sonic_blade_wave' || sk === 'vanguard_wedge_charge') && tMs >= mt.vfxStartMs && tMs <= mt.vfxCoreEndMs) {
          ef.trailEmitTimer += dt;
          if (ef.trailEmitTimer >= 0.045) {
            ef.trailEmitTimer = 0;
            if (sk === 'sonic_blade_wave') {
              const flyP = clamp((tMs - mt.vfxStartMs) / Math.max(1, mt.vfxCoreEndMs - mt.vfxStartMs), 0, 1);
              const wx = ef.launchX + ef.dir * (38 + (feel.blastDist - 38) * easeOutQuad(flyP));
              spawnMeadowDust(wx, ef.launchY, ef.dir, 1, 0.7);
              spawnGrassLeaves(wx, ef.launchY, ef.dir, 1);
            } else {
              spawnGrassLeaves(ef.curX, ef.curY, ef.dir, 1);
              spawnMeadowDust(ef.curX, ef.curY, ef.dir, 1, 0.9);
            }
          }
        }

        // ── 分招精确多段打击判定（严格遵循 sword_10_physical_spec.md §5.2，透传 #F9–#F11） ──
        const baseHit = {
          skill: sk,
          targetMob: null,
          atkHitstopMs: feel.atkHitstopMs,
          tgtHitstopMs: feel.tgtHitstopMs,
          color: '#dff2ff',
        };

        if (sk === 'cross_slash') {
          if (ef.versionMode === 'v2') {
            // SOP v3.5 S01 十字迅斩 v3.2：2 处 Shared Hitstop (30ms / 42ms) + 独立受击星芒 (50px / 82px，空挥 0 星)
            const v2 = evalS01V2State(tMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            const actMs = v2.actionTimeMs;
            const hits = v2.sched.hitNotifies;
            for (let h = 0; h < hits.length; h++) {
              const hn = hits[h];
              if (!ef.hitMask[h] && actMs >= hn.triggerAtMs) {
                ef.hitMask[h] = true;
                const hxHit = ef.originX + v2.dx + ef.dir * ((hn.offsetX + v2.surgePx) * sc);
                const hyHit = ef.originY + v2.dy;
                spawnHitStarsForEllipseHit(sk, h, hn, hxHit, hyHit, hn.rx * sc, hn.ry * sc, mobs, actMs);
                emitDamage(damageCallback, Object.assign({}, baseHit, {
                  x: hxHit,
                  y: hyHit,
                  rx: hn.rx * sc,
                  ry: hn.ry * sc,
                  dmg: hn.dmg,
                  kb: hn.kbUseFull ? feel.knockback : hn.kb,
                  shake: hn.shake,
                  isCrit: !!hn.isCrit,
                  spawnSpark: false,
                  hitIndex: h,
                  hitLabel: hn.label,
                  sharedHitstopMs: hn.freezeMs,
                  atkHitstopMs: hn.freezeMs,
                  tgtJitter: true,
                }));
              }
            }
          } else {
            const t1 = mt.windupMs + mt.activeMs * 0.22;
            const t2 = mt.windupMs + mt.activeMs * 0.64;
            if (!ef.hitMask[0] && tMs >= t1) {
              ef.hitMask[0] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (48 * sc), y: ef.curY, rx: 76 * sc, ry: 40 * sc,
                dmg: 28, kb: Math.round(feel.knockback * 0.45), shake: 1.6, isCrit: false, hitIndex: 0,
              }));
            }
            if (!ef.hitMask[1] && tMs >= t2) {
              ef.hitMask[1] = true;
              spawnCoolSilverMotes(ef.curX + ef.dir * (52 + feel.vfxOffsetX), ef.curY - 26, ef.dir, 5, 1.3);
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (56 * sc), y: ef.curY, rx: 84 * sc, ry: 44 * sc,
                dmg: 42, kb: feel.knockback, shake: 2.4, isCrit: true, hitIndex: 1,
              }));
            }
          }
        } else if (sk === 'sonic_blade_wave') {
          if (ef.versionMode === 'v2') {
            // SOP v3.5 S02 真空裂风波 v3.1：分级 Shared Hitstop + 独立受击星芒 (52px / 80px，空挥 0 星)
            const v2 = evalS02V2State(tMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            const pActMs = v2.projActionTimeMs;
            const hits = v2.sched.hitNotifies;
            for (let h = 0; h < hits.length; h++) {
              const hn = hits[h];
              if (!ef.hitMask[h] && pActMs >= hn.triggerAtMs) {
                ef.hitMask[h] = true;
                const hxHit = v2.waveX;
                const hyHit = typeof v2.waveGroundY === 'number' ? v2.waveGroundY : v2.waveY;
                spawnHitStarsForEllipseHit(sk, h, hn, hxHit, hyHit, hn.rx * sc, hn.ry * sc, mobs, pActMs);
                emitDamage(damageCallback, Object.assign({}, baseHit, {
                  x: hxHit,
                  y: hyHit,
                  rx: hn.rx * sc,
                  ry: hn.ry * sc,
                  dmg: hn.dmg,
                  kb: hn.kbUseFull ? feel.knockback : hn.kb,
                  shake: hn.shake,
                  isCrit: !!hn.isCrit,
                  spawnSpark: false,
                  hitIndex: h,
                  hitLabel: hn.label,
                  hitstopScope: hn.scope,
                  sharedHitstopMs: hn.freezeMs,
                  atkHitstopMs: hn.scope === 'hero_and_proj' ? hn.freezeMs : 0,
                  tgtJitter: true,
                }));
              }
            }
          } else {
            const hitFracs = [0.22, 0.56, 0.88];
            const hitDmgs = [46, 48, 52];
            const waveSpan = Math.max(120, mt.vfxCoreEndMs - mt.vfxStartMs);
            for (let h = 0; h < 3; h++) {
              if (!ef.hitMask[h] && tMs >= mt.vfxStartMs + waveSpan * hitFracs[h]) {
                ef.hitMask[h] = true;
                const wx = ef.launchX + ef.dir * (38 + (feel.blastDist - 38) * easeOutQuad(hitFracs[h]));
                emitDamage(damageCallback, Object.assign({}, baseHit, {
                  x: wx, y: ef.launchY, rx: 56 * sc, ry: 42 * sc,
                  dmg: hitDmgs[h], kb: h === 2 ? feel.knockback : Math.round(feel.knockback * 0.6),
                  shake: h === 2 ? 2.6 : 1.8, isCrit: h === 2, hitIndex: h,
                }));
              }
            }
          }
        } else if (sk === 'cyclone_advance') {
          if (ef.versionMode === 'v2') {
            // SOP v3.5 S03 苍风旋进斩 v2.3：2 段 Shared Hitstop (24 / 38 ms) + 独立受击星芒 (50px / 82px，空挥 0 星)
            const v2 = evalS03V2State(tMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            const actMs = v2.actionTimeMs;
            const hits = v2.sched.hitNotifies;
            for (let h = 0; h < hits.length; h++) {
              const hn = hits[h];
              if (!ef.hitMask[h] && actMs >= hn.triggerAtMs) {
                ef.hitMask[h] = true;
                const hxHit = ef.originX + v2.dx + ef.dir * (hn.dxOff * sc);
                const hyHit = ef.originY + v2.dy;
                spawnHitStarsForEllipseHit(sk, h, hn, hxHit, hyHit, hn.rx * sc, hn.ry * sc, mobs, actMs);
                emitDamage(damageCallback, Object.assign({}, baseHit, {
                  x: hxHit,
                  y: hyHit,
                  rx: hn.rx * sc,
                  ry: hn.ry * sc,
                  dmg: hn.dmg,
                  kb: hn.kbUseFull ? feel.knockback : hn.kb,
                  shake: hn.shake,
                  isCrit: !!hn.isCrit,
                  spawnSpark: false,
                  hitIndex: h,
                  hitLabel: hn.label,
                  hitstopScope: hn.scope,
                  sharedHitstopMs: hn.freezeMs,
                  atkHitstopMs: hn.freezeMs,
                  tgtJitter: true,
                }));
              }
            }
          } else {
            const t1 = mt.windupMs + mt.activeMs * 0.28;
            const t2 = mt.windupMs + mt.activeMs * 0.72;
            if (!ef.hitMask[0] && tMs >= t1) {
              ef.hitMask[0] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX, y: ef.curY, rx: 132 * sc, ry: 72 * sc,
                dmg: 52, kb: Math.round(feel.knockback * 0.40), shake: 2.6, isCrit: false, hitIndex: 0,
              }));
            }
            if (!ef.hitMask[1] && tMs >= t2) {
              ef.hitMask[1] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX, y: ef.curY, rx: 138 * sc, ry: 74 * sc,
                dmg: 64, kb: feel.knockback, shake: 3.4, isCrit: true, hitIndex: 1,
              }));
            }
          }
        } else if (sk === 'sword_rain_flurry') {
          if (ef.versionMode === 'v2') {
            // SOP v3.4 S04 秋沙连刺雨 v3.0：6 连加速快刺微顿 (12-14ms) + 末击 flurry_5 45ms Shared Hitstop；仅在真实命中存活目标时生成共享 hit_cel_star（空刺严格 0 星）
            const v2 = evalS04V2State(tMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            const actMs = v2.actionTimeMs;
            const hits = v2.sched.hitNotifies;
            const mobList = Array.isArray(mobs) ? mobs : [];
            const heroWorldX = ef.originX + v2.dx;
            const heroWorldY = ef.originY + v2.dy;
            for (let h = 0; h < hits.length; h++) {
              const hn = hits[h];
              if (!ef.hitMask[h] && actMs >= hn.triggerAtMs) {
                ef.hitMask[h] = true;
                // 严格命中检验：攻击判定框对齐实景风暴范围 [+30, +225]，仅对存活命中目标生成 hit_cel_star
                for (let mi = 0; mi < mobList.length; mi++) {
                  const m = mobList[mi];
                  if (isTargetInS04StormHitbox(m, heroWorldX, heroWorldY, ef.dir, hn.ry)) {
                    const jit = computeHitStarJitter(h, mi);
                    const starSize = hn.isFinisher ? 82 : (48 + ((h * 3 + mi * 2) % 5));
                    const starDur = hn.isFinisher ? 145 : (105 + ((h * 7 + mi * 5) % 21));
                    spawnHitCelStar(m.x + jit.jx, m.y + getMobTorsoOffsetY(m) + jit.jy, {
                      size: starSize,
                      durMs: starDur,
                      isCrit: !!hn.isCrit,
                      freezeWithSkillKey: hn.isFinisher ? 'sword_rain_flurry' : '',
                      hitLabel: hn.label,
                      targetKind: (m.kind || m.dummyKind || m.type || 'mob'),
                      actionTimeMs: actMs,
                    });
                  }
                }
                const hxHit = heroWorldX + ef.dir * (hn.offsetX * sc);
                const hyHit = heroWorldY;
                emitDamage(damageCallback, Object.assign({}, baseHit, {
                  x: hxHit,
                  y: hyHit,
                  rx: hn.rx * sc,
                  ry: hn.ry * sc,
                  dmg: hn.dmg,
                  kb: hn.kbUseFull ? feel.knockback : hn.kb,
                  shake: hn.shake,
                  isCrit: !!hn.isCrit,
                  spawnSpark: false,
                  hitIndex: h,
                  hitLabel: hn.label,
                  hitstopScope: 'hero_and_vfx',
                  sharedHitstopMs: hn.freezeMs,
                  atkHitstopMs: hn.freezeMs,
                  tgtJitter: true,
                }));
              }
            }
          } else {
            // 保留旧版 S04 v1 供一键 A/B 对照
            const needleFracs = [0.09, 0.22, 0.35, 0.48, 0.61];
            for (let h = 0; h < 5; h++) {
              if (!ef.hitMask[h] && tMs >= mt.windupMs + mt.activeMs * needleFracs[h]) {
                ef.hitMask[h] = true;
                emitDamage(damageCallback, Object.assign({}, baseHit, {
                  x: ef.curX + ef.dir * (64 * sc), y: ef.curY, rx: 84 * sc, ry: 40 * sc,
                  dmg: 22, kb: Math.min(10, Math.round(feel.knockback * 0.25)),
                  atkHitstopMs: Math.round(feel.atkHitstopMs * 0.6),
                  tgtHitstopMs: Math.round(feel.tgtHitstopMs * 0.65),
                  shake: 1.2, isCrit: false, hitIndex: h,
                }));
              }
            }
            if (!ef.hitMask[5] && tMs >= mt.windupMs + mt.activeMs * 0.76) {
              ef.hitMask[5] = true;
              spawnCoolSilverMotes(ef.curX + ef.dir * (82 + feel.vfxOffsetX), ef.curY - 24, ef.dir, 7, 0.9);
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (78 * sc), y: ef.curY, rx: 98 * sc, ry: 44 * sc,
                dmg: 68, kb: feel.knockback, shake: 3.4, isCrit: true, hitIndex: 5,
              }));
            }
          }
        } else if (sk === 'aether_knight_waltz') {
          if (ef.aetherMode === 'v2') {
            // SOP v3.5 S05 天翔连环破 v3.1：4 次同步顿帧 + 独立受击星芒 (50px / 84px 暴击大星，空挥 0 星)
            const v2 = evalS05V2State(tMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            const actMs = v2.actionTimeMs;
            const hits = v2.sched.hitNotifies;
            for (let h = 0; h < hits.length; h++) {
              const hn = hits[h];
              if (!ef.hitMask[h] && actMs >= hn.triggerAtMs) {
                ef.hitMask[h] = true;
                let hxHit = ef.originX + v2.dx + ef.dir * (hn.offsetX * sc);
                let hyHit = ef.originY + v2.dy;
                if (hn.useImpactPos) {
                  ef.landLocked = true;
                  ef.landX = v2.landX;
                  ef.landY = v2.landY;
                  hxHit = v2.impactX;
                  hyHit = v2.impactY;
                }
                spawnHitStarsForEllipseHit(sk, h, hn, hxHit, hyHit, hn.rx * sc, hn.ry * sc, mobs, actMs);
                emitDamage(damageCallback, Object.assign({}, baseHit, {
                  x: hxHit,
                  y: hyHit,
                  rx: hn.rx * sc,
                  ry: hn.ry * sc,
                  dmg: hn.dmg,
                  kb: hn.kbUseFull ? feel.knockback : hn.kb,
                  shake: hn.shake,
                  isCrit: !!hn.isCrit,
                  spawnSpark: false,
                  hitIndex: h,
                  hitLabel: hn.label,
                  sharedHitstopMs: hn.freezeMs,
                  atkHitstopMs: hn.freezeMs,
                  tgtJitter: true,
                }));
              }
            }
          } else {
            // 保留旧版 S05 v1 8 帧单轨供一键 A/B 对照
            const t1 = mt.windupMs + mt.activeMs * 0.10;
            const t2 = mt.windupMs + mt.activeMs * 0.38;
            const t3 = mt.windupMs + mt.activeMs * 0.54;
            const t4 = mt.windupMs + mt.activeMs * 0.80;
            if (!ef.hitMask[0] && tMs >= t1) {
              ef.hitMask[0] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (48 * sc), y: ef.curY, rx: 78 * sc, ry: 46 * sc,
                dmg: 44, kb: Math.round(feel.knockback * 0.26), shake: 2.0, isCrit: false, hitIndex: 0,
              }));
            }
            if (!ef.hitMask[1] && tMs >= t2) {
              ef.hitMask[1] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (36 * sc), y: ef.curY, rx: 88 * sc, ry: 52 * sc,
                dmg: 46, kb: Math.round(feel.knockback * 0.24), shake: 2.2, isCrit: false, hitIndex: 1,
              }));
            }
            if (!ef.hitMask[2] && tMs >= t3) {
              ef.hitMask[2] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (42 * sc), y: ef.curY, rx: 88 * sc, ry: 52 * sc,
                dmg: 46, kb: Math.round(feel.knockback * 0.24), shake: 2.2, isCrit: false, hitIndex: 2,
              }));
            }
            if (!ef.hitMask[3] && tMs >= t4) {
              ef.hitMask[3] = true;
              ef.landLocked = true;
              ef.landX = ef.curX;
              ef.landY = ef.curY;
              const landBurstOff = Math.round(feel.blastDist * 0.44);
              const bx = ef.curX + ef.dir * landBurstOff;
              spawnCoolSilverMotes(bx, ef.curY - 18, ef.dir, 9, 1.6);
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: bx, y: ef.curY, rx: 118 * sc, ry: 66 * sc,
                dmg: 138, kb: feel.knockback, shake: 5.2, isCrit: true, hitIndex: 3,
              }));
            }
          }
        } else if (sk === 'fan_blade_volley') {
          const t1 = mt.vfxStartMs + 75;
          const t2 = mt.vfxStartMs + 225;
          if (!ef.hitMask[0] && tMs >= t1) {
            ef.hitMask[0] = true;
            emitDamage(damageCallback, Object.assign({}, baseHit, {
              x: ef.launchX + ef.dir * (feel.blastDist * 0.48), y: ef.launchY, rx: 84 * sc, ry: 64 * sc,
              dmg: 38, kb: Math.round(feel.knockback * 0.65), shake: 2.0, isCrit: false, hitIndex: 0,
            }));
          }
          if (!ef.hitMask[1] && tMs >= t2) {
            ef.hitMask[1] = true;
            emitDamage(damageCallback, Object.assign({}, baseHit, {
              x: ef.launchX + ef.dir * (feel.blastDist * 0.88), y: ef.launchY, rx: 102 * sc, ry: 86 * sc,
              dmg: 46, kb: feel.knockback, shake: 2.6, isCrit: true, hitIndex: 1,
            }));
          }
        } else if (sk === 'vanguard_wedge_charge') {
          const fracs = [0.22, 0.54, 0.84];
          const dmgs = [36, 40, 54];
          for (let h = 0; h < 3; h++) {
            if (!ef.hitMask[h] && tMs >= mt.windupMs + mt.activeMs * fracs[h]) {
              ef.hitMask[h] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (48 * sc), y: ef.curY, rx: 86 * sc, ry: 52 * sc,
                dmg: dmgs[h], kb: h === 2 ? feel.knockback : Math.round(feel.knockback * 0.45),
                shake: h === 2 ? 3.8 : 2.0, isCrit: h === 2, hitIndex: h,
              }));
            }
          }
        } else if (sk === 'zigzag_phantom_blitz') {
          const fracs = [0.18, 0.52, 0.84];
          const dmgs = [40, 44, 64];
          for (let h = 0; h < 3; h++) {
            if (!ef.hitMask[h] && tMs >= mt.windupMs + mt.activeMs * fracs[h]) {
              ef.hitMask[h] = true;
              spawnCoolSilverMotes(ef.curX, ef.curY - 24, ef.dir, 5, 1.4);
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: ef.curX + ef.dir * (22 * sc), y: ef.curY, rx: 82 * sc, ry: 48 * sc,
                dmg: dmgs[h], kb: h === 2 ? feel.knockback : Math.round(feel.knockback * 0.30),
                shake: h === 2 ? 3.6 : 1.8, isCrit: h === 2, hitIndex: h,
              }));
            }
          }
        } else if (sk === 'hover_whirl_disc') {
          const discX = ef.launchX + ef.dir * feel.blastDist;
          const discY = ef.launchY;
          const shredTimes = [0.22, 0.40, 0.58, 0.76];
          for (let h = 0; h < 4; h++) {
            if (!ef.hitMask[h] && tMs >= mt.vfxStartMs + mt.activeMs * shredTimes[h]) {
              ef.hitMask[h] = true;
              emitDamage(damageCallback, Object.assign({}, baseHit, {
                x: discX, y: discY, rx: 82 * sc, ry: 50 * sc,
                dmg: 26, kb: -6, shake: 1.4, isCrit: false, hitIndex: h,
              }));
            }
          }
          if (!ef.hitMask[4] && tMs >= mt.vfxStartMs + mt.activeMs * 0.94) {
            ef.hitMask[4] = true;
            spawnCoolSilverMotes(discX, discY - 24, ef.dir, 7, 1.8);
            emitDamage(damageCallback, Object.assign({}, baseHit, {
              x: discX, y: discY, rx: 94 * sc, ry: 56 * sc,
              dmg: 52, kb: feel.knockback, shake: 3.0, isCrit: true, hitIndex: 4,
            }));
          }
        } else if (sk === 'radial_starburst_pulse') {
          if (!ef.hitMask[0] && tMs >= mt.vfxStartMs + 45) {
            ef.hitMask[0] = true;
            spawnMeadowDust(ef.curX, ef.curY, ef.dir, 6, 1.3);
            spawnCoolSilverMotes(ef.curX, ef.curY - 24, ef.dir, 10, 3.14);
            emitDamage(damageCallback, Object.assign({}, baseHit, {
              x: ef.curX, y: ef.curY, rx: 138 * sc, ry: 78 * sc,
              dmg: 78, kb: feel.knockback, shake: 4.6, isCrit: true, hitIndex: 0,
            }));
          }
        }

        if (ef.ageMs >= m.totalMs) {
          swordEffects.splice(i, 1);
        }
      }
    }

    // ── 峰值弹性过冲曲线辅助（供 S02 / S03 / S10 等主特效爆发帧使用） ──
    function peakElasticOvershoot(p, startP, endP, boost) {
      if (p <= startP || p >= endP) return 1.0;
      const u = (p - startP) / Math.max(0.0001, endP - startP);
      return 1.0 + boost * Math.sin(u * Math.PI);
    }

    /**
     * 长剑纯物理 10 招地面层（SOP v2.2/v2.3）：
     * 严禁在此绘制任何程序 createRadialGradient / createLinearGradient 喷枪软圆、暗压影椭圆或 stroke 线框！
     * S01 v2 / S02 v2 / S05 v2 在此层严格纯 source-over 绘制三档手绘硬边赛璐璐辅助地尘组件：
     *   - T1 定向蹬尘/刹尘（vfx_aux_cel_kick_0..3.png）
     *   - T2 全地形通用冷雾风丝微尘（vfx_aux_cel_wind_0..3.png，地面 perspY=0.60 / 空中 perspY=1.00）
     *   - T3 360° 着地独占大尘环（vfx_aux_cel_dust_0..5.png，仅 S05 v2 着地独占）
     */
    function drawSwordGround(ctx) {
      for (let i = 0; i < swordEffects.length; i++) {
        const ef = swordEffects[i];
        const sk = ef.skillKey;
        const isV2 = (sk === 'aether_knight_waltz' && ef.aetherMode === 'v2')
          || ((sk === 'cross_slash' || sk === 'sonic_blade_wave' || sk === 'cyclone_advance' || sk === 'sword_rain_flurry') && ef.versionMode === 'v2');
        if (!isV2) continue;
        const cfg = skillTuning[sk];
        const feel = skillFeel[sk];
        let v2 = null;
        if (sk === 'aether_knight_waltz') {
          v2 = evalS05V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
        } else if (sk === 'cross_slash') {
          v2 = evalS01V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
        } else if (sk === 'sonic_blade_wave') {
          v2 = evalS02V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
        } else if (sk === 'cyclone_advance') {
          v2 = evalS03V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
        } else if (sk === 'sword_rain_flurry') {
          v2 = evalS04V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
        }
        if (!v2) continue;
        const sc = cfg.scale;
        // SOP v2.5–v3.2：S02-P2 悬空接触压影 / S03 P2–P3 风压影 / S04-P2 终结螺旋轻度细长压影（单枚同源 #2E4C72 38° 椭圆，绘于地形上、T1/T2 与主特效下，零描边/零残痕）
        const groundShadow = (sk === 'sonic_blade_wave')
          ? v2.waveShadow
          : ((sk === 'cyclone_advance') ? v2.windShadow : ((sk === 'sword_rain_flurry') ? v2.spiralShadow : null));
        if (groundShadow && groundShadow.alpha > 0.004) {
          const ws = groundShadow;
          const rx = ws.rx * sc;
          const ry = ws.ry * sc;
          if (rx > 1 && ry > 1) {
            const cx = ws.cx + ef.dir * feel.vfxOffsetX;
            const cy = ws.cy + feel.vfxOffsetY + cfg.yOffset;
            const aStr = clamp(ws.alpha, 0, 0.30).toFixed(3);
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.translate(cx, cy);
            ctx.scale(1, ry / rx);
            const sGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
            sGrad.addColorStop(0, `rgba(46, 76, 114, ${aStr})`);
            sGrad.addColorStop(0.45, `rgba(46, 76, 114, ${aStr})`);
            sGrad.addColorStop(1, 'rgba(52, 82, 118, 0)');
            ctx.fillStyle = sGrad;
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, TAU);
            ctx.fill();
            ctx.restore();
          }
        }
        if (!v2.celDusts || !v2.celDusts.length) continue;
        for (let d = 0; d < v2.celDusts.length; d++) {
          const dust = v2.celDusts[d];
          const bankKey = dust.bankKey || 'aux_cel_dust';
          const spec = SOP_V2_ASSET_SPECS[bankKey];
          const img = getFlipbookFrame(bankKey, dust.frameIdx);
          if (!img || !spec) continue;
          const drawW = (spec.baseW || spec.w) * dust.scale * sc;
          const drawH = (spec.baseH || spec.h) * dust.scale * sc;
          const ox = -drawW * (spec.ax / spec.w);
          const oy = -drawH * (spec.ay / spec.h);
          const dustPerspY = typeof dust.perspY === 'number' ? dust.perspY : 1;
          ctx.save();
          ctx.globalCompositeOperation = 'source-over'; // 严格纯 source-over 硬边平涂赛璐璐，绝不 screen 泛白
          ctx.globalAlpha = clamp(dust.alpha, 0, 1);
          ctx.translate(dust.x, dust.y + cfg.yOffset);
          ctx.scale(ef.dir * (dust.flipX ? -1 : 1), dustPerspY);
          ctx.drawImage(img, ox, oy, drawW, drawH);
          ctx.restore();
        }
      }
    }

    /**
     * 层 2：主角身后中景层（严格 2.5D y=140 拆绘 S03 苍风旋进斩后半环 + S10 八方剑气震后半星芒）
     */
    function drawSwordBehindHero(ctx) {
      const cycSpec = SWORD_FLIPBOOK_SPECS.phys_cyclone;
      const starSpec = SWORD_FLIPBOOK_SPECS.starburst_pulse;
      for (let i = 0; i < swordEffects.length; i++) {
        const ef = swordEffects[i];
        const sk = ef.skillKey;
        if (sk !== 'cyclone_advance' && sk !== 'radial_starburst_pulse') continue;
        const cfg = skillTuning[sk];
        const feel = skillFeel[sk];
        const m = evalSkillFeelMotion(sk, ef.ageMs, ef.dir, null, feel);
        if (ef.ageMs < m.vfxStartMs || ef.ageMs > m.vfxEndMs) continue;

        if (sk === 'cyclone_advance') {
          if (ef.versionMode === 'v2') {
            drawCycloneV2Slice(ctx, ef, cfg, feel, true);
          } else {
            drawCycloneSlice(ctx, ef, m, cfg, feel, cycSpec, true);
          }
        } else {
          drawStarburstSlice(ctx, ef, m, cfg, feel, starSpec, true);
        }
      }
    }

    function drawStarburstSlice(ctx, ef, m, cfg, feel, spec, drawBehind) {
      const sc = cfg.scale;
      const rotRad = (cfg.rotDeg * Math.PI) / 180;
      const localMs = ef.ageMs - m.vfxStartMs;
      const isTrail = ef.ageMs > m.vfxCoreEndMs;
      const trailP = isTrail && m.trailMs > 1 ? clamp((ef.ageMs - m.vfxCoreEndMs) / m.trailMs, 0, 1) : 0;
      const coreP = isTrail ? 1 : clamp(localMs / Math.max(1, m.activeMs), 0, 0.9999);
      const baseEnv = isTrail
        ? Math.pow(Math.max(0, 1 - trailP), 1.45) * 0.90
        : (ef.frozen ? 1.0 : (coreP < 0.10 ? 0.65 + 0.35 * easeOutQuad(coreP / 0.10) : 1.0));
      if (baseEnv <= 0.01) return;

      const frameIdx = isTrail ? (trailP < 0.50 ? 6 : 7) : Math.min(5, Math.floor(coreP * 6));
      const img = getGradedFlipbookFrame('starburst_pulse', frameIdx, cfg, 'radial_starburst_pulse');
      const peakBoost = isTrail ? 1.0 : peakElasticOvershoot(coreP, 0.16, 0.56, 0.18);
      const expand = (isTrail ? (1 + trailP * 0.10) : (0.86 + 0.14 * easeOutQuad(Math.min(1, coreP * 2.2)))) * peakBoost;
      const drawW = 286 * sc * expand;
      const drawH = 248 * sc * expand;
      const halfW = drawW * (spec.ax / spec.w);
      const topH = drawH * (spec.ay / spec.h);
      const botH = drawH - topH;
      const ax = ef.curX + ef.dir * feel.vfxOffsetX;
      const ay = ef.curY - 24 + feel.vfxOffsetY + cfg.yOffset;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(ef.dir, cfg.perspY);
      if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
      if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
      if (img) {
        if (drawBehind) {
          drawTunedFlipbook(ctx, cfg, img, baseEnv, -halfW, -topH, drawW, topH, 0, 0, spec.w, spec.ay);
        } else {
          drawTunedFlipbook(ctx, cfg, img, baseEnv, -halfW, 0, drawW, botH, 0, spec.ay, spec.w, spec.h - spec.ay);
        }
      }
      ctx.restore();
    }

    // SOP v2.8 S03 v2 三阶递进 2.5D 前后拆绘（P1 起旋小环 < P2 旋进主双环 < P3 终结扩张大风环；上半远弧绘于主角背后，下半近弧绘于腰腿前，严守 scaleY=+1 零负向翻转）
    function drawCycloneV2Slice(ctx, ef, cfg, feel, drawBehind) {
      const v2 = evalS03V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
      if (!v2 || !v2.subVfxs || !v2.subVfxs.length) return;
      const sc = cfg.scale;
      const rotRad = (cfg.rotDeg * Math.PI) / 180;
      const safePerspY = Math.max(0.2, Math.abs(cfg.perspY));
      for (let s = 0; s < v2.subVfxs.length; s++) {
        const sub = v2.subVfxs[s];
        const subSpec = SOP_V2_ASSET_SPECS[sub.bankKey] || SWORD_FLIPBOOK_SPECS[sub.bankKey];
        const img = getGradedFlipbookFrame(sub.bankKey, sub.frameIdx, cfg, 'cyclone_advance');
        if (!img || !subSpec) continue;
        const drawW = sub.baseW * sc * sub.overshoot;
        const drawH = sub.baseH * sc * sub.overshoot;
        const splitY = subSpec.splitY || subSpec.ay;
        const ox = -drawW * (subSpec.ax / subSpec.w);
        const topH = drawH * (splitY / subSpec.h);
        const botH = drawH - topH;
        const sx = ef.dir * (sub.flipX ? -1 : 1);
        const useCfg = typeof sub.screenBoostCap === 'number' ? Object.assign({}, cfg, { screenBoostCap: sub.screenBoostCap }) : cfg;
        ctx.save();
        ctx.translate(sub.x + ef.dir * feel.vfxOffsetX, sub.y + feel.vfxOffsetY + cfg.yOffset);
        ctx.scale(sx, safePerspY);
        if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX * 0.55, 1, 0, 0);
        if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
        if (drawBehind) {
          drawTunedFlipbook(ctx, useCfg, img, clamp(sub.alpha, 0, 1), ox, -topH, drawW, topH, 0, 0, subSpec.w, splitY);
        } else {
          drawTunedFlipbook(ctx, useCfg, img, clamp(sub.alpha, 0, 1), ox, 0, drawW, botH, 0, splitY, subSpec.w, subSpec.h - splitY);
        }
        ctx.restore();
      }
    }

    function drawCycloneSlice(ctx, ef, m, cfg, feel, spec, drawBehind) {
      // 保留旧版 S03 v1 原 1.06 / 0.92 视觉比例供训练场 A/B 对照
      const sc = cfg.scale * 1.06;
      const drawW = 256 * sc;
      const drawH = 216 * sc;
      const halfW = drawW * 0.5;
      const halfH = drawH * 0.5;
      const rotRad = (cfg.rotDeg * Math.PI) / 180;
      const localMs = ef.ageMs - m.vfxStartMs;
      const isTrail = ef.ageMs > m.vfxCoreEndMs;
      let frameIdx;
      let env;
      let trailP = 0;
      let coreP = 1;

      if (isTrail) {
        trailP = m.trailMs > 1 ? clamp((ef.ageMs - m.vfxCoreEndMs) / m.trailMs, 0, 1) : 1;
        frameIdx = trailP < 0.50 ? 6 : 7;
        env = Math.pow(Math.max(0, 1 - trailP), 1.45) * 0.90;
      } else {
        coreP = clamp(localMs / Math.max(1, m.activeMs), 0, 0.9999);
        frameIdx = Math.min(6, Math.floor(coreP * 7));
        env = ef.frozen ? 1.0 : (coreP < 0.12 ? 0.62 + 0.38 * easeOutQuad(coreP / 0.12) : 1.0);
      }
      if (env <= 0.01) return;

      const img = getGradedFlipbookFrame('phys_cyclone', frameIdx, cfg, 'cyclone_advance');
      const anchorX = ef.curX + ef.dir * feel.vfxOffsetX;
      const anchorY = ef.curY - 26 + feel.vfxOffsetY + cfg.yOffset;
      const peakBoost = isTrail ? (1 + trailP * 0.08) : peakElasticOvershoot(coreP, 0.24, 0.72, 0.16);

      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.scale(ef.dir * peakBoost, (cfg.perspY * 0.92) * peakBoost);
      if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX * 0.55, 1, 0, 0);
      if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
      if (img) {
        if (drawBehind) {
          drawTunedFlipbook(ctx, cfg, img, env, -halfW, -halfH, drawW, halfH, 0, 0, spec.w, spec.ay);
        } else {
          drawTunedFlipbook(ctx, cfg, img, env, -halfW, 0, drawW, halfH, 0, spec.ay, spec.w, spec.h - spec.ay);
        }
      }
      ctx.restore();

      // 12 枚环飞绿草叶与冷银风屑（严格前后半圆分层）
      if (ef.orbitMotes && ef.orbitMotes.length) {
        const localAge = localMs / 1000;
        const totalSpan = Math.max(0.05, (m.vfxEndMs - m.vfxStartMs) / 1000);
        const p = clamp(localAge / totalSpan, 0, 1);
        const moteEnv = p < 0.14 ? easeOutQuad(p / 0.14) : (p < 0.74 ? 1.0 : Math.max(0, 1 - (p - 0.74) / 0.26));
        const scaleR = (0.86 + 0.18 * easeOutCubic(Math.min(1, p / 0.28))) * sc;
        for (let k = 0; k < ef.orbitMotes.length; k++) {
          const mt = ef.orbitMotes[k];
          const a = mt.baseAng + localAge * mt.angSpeed;
          const sinA = Math.sin(a);
          const isBehind = sinA < 0;
          if (drawBehind ? !isBehind : isBehind) continue;
          const r = mt.radius * scaleR;
          const px = anchorX + Math.cos(a) * r;
          const py = ef.curY - mt.baseHeight * 0.9 - localAge * mt.riseSpeed * 0.72 + sinA * r * 0.34;
          const ma = moteEnv * (drawBehind ? 0.68 : 0.92);

          ctx.save();
          if (mt.isLeaf) {
            ctx.translate(px, py);
            ctx.rotate(a + localAge * 8);
            const s = mt.size * (0.9 + 0.1 * sc);
            ctx.fillStyle = hexToRgba(mt.color, 0.88 * ma);
            ctx.beginPath();
            ctx.moveTo(s * 1.4, 0);
            ctx.quadraticCurveTo(0, -s * 0.68, -s * 1.2, 0);
            ctx.quadraticCurveTo(0, s * 0.68, s * 1.4, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.globalCompositeOperation = 'screen';
            drawFourPointStar(ctx, px, py, mt.size * 1.4, mt.size * 0.28, a, hexToRgba(mt.color, 0.86 * ma));
          }
          ctx.restore();
        }
      }
    }

    /**
     * 层 3：前景主渲染层（逐招精确演绎 S01–S10 独特物理形态、偏移、透视与平滑淡出尾韵）
     */
    function drawSwordFront(ctx) {
      for (let i = 0; i < swordEffects.length; i++) {
        const ef = swordEffects[i];
        const sk = ef.skillKey;
        const cfg = skillTuning[sk];
        const feel = skillFeel[sk];
        const m = evalSkillFeelMotion(sk, ef.ageMs, ef.dir, null, feel);

        // 严格扣拍：vfxStartMs 前（蓄力前摇）与 vfxEndMs 后（淡出结束）绝不绘制主特效
        if (ef.ageMs < m.vfxStartMs || ef.ageMs > m.vfxEndMs) continue;

        if (sk === 'cyclone_advance') {
          if (ef.versionMode === 'v2') {
            drawCycloneV2Slice(ctx, ef, cfg, feel, false);
          } else {
            drawCycloneSlice(ctx, ef, m, cfg, feel, SWORD_FLIPBOOK_SPECS.phys_cyclone, false);
          }
          continue;
        }

        const sc = cfg.scale;
        const rotRad = (cfg.rotDeg * Math.PI) / 180;
        const localMs = ef.ageMs - m.vfxStartMs;
        const isTrail = ef.ageMs > m.vfxCoreEndMs;
        const trailP = isTrail && m.trailMs > 1 ? clamp((ef.ageMs - m.vfxCoreEndMs) / m.trailMs, 0, 1) : 0;
        const coreP = isTrail ? 1 : clamp(localMs / Math.max(1, m.activeMs), 0, 0.9999);
        const baseEnv = isTrail
          ? Math.pow(Math.max(0, 1 - trailP), 1.45) * 0.90
          : (ef.frozen ? 1.0 : (coreP < 0.10 ? 0.65 + 0.35 * easeOutQuad(coreP / 0.10) : 1.0));
        if (baseEnv <= 0.01) continue;

        if (sk === 'cross_slash') {
          if (ef.versionMode === 'v2') {
            // SOP v3.5 S01 十字迅斩 v3.2：P1 上挑弧接力淡化 + P2 反手重劈终斩 + 剑气微前突 + screen 上限 <=0.22 防叠白
            const v2 = evalS01V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            for (let s = 0; s < v2.subVfxs.length; s++) {
              const sub = v2.subVfxs[s];
              const subSpec = SOP_V2_ASSET_SPECS[sub.bankKey];
              const img = getGradedFlipbookFrame(sub.bankKey, sub.frameIdx, cfg, sk);
              if (!img || !subSpec) continue;
              const drawW = sub.baseW * sc * sub.overshoot;
              const drawH = sub.baseH * sc * sub.overshoot;
              const ox = -drawW * (subSpec.ax / subSpec.w);
              const oy = -drawH * (subSpec.ay / subSpec.h);
              const useCfg = typeof sub.screenBoostCap === 'number' ? Object.assign({}, cfg, { screenBoostCap: sub.screenBoostCap }) : cfg;
              ctx.save();
              ctx.translate(sub.x + ef.dir * feel.vfxOffsetX, sub.y + feel.vfxOffsetY + cfg.yOffset);
              ctx.scale(ef.dir, cfg.perspY);
              if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
              if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
              drawTunedFlipbook(ctx, useCfg, img, clamp(sub.alpha, 0, 1), ox, oy, drawW, drawH);
              ctx.restore();
            }
          } else {
            // 保留旧版 S01 v1 8 帧单轨供一键 A/B 对照（保留原 0.82 / 0.92 视觉比例）
            const spec = SWORD_FLIPBOOK_SPECS.cross_slash;
            const frameIdx = isTrail ? (trailP < 0.50 ? 6 : 7) : Math.min(6, Math.floor(coreP * 7));
            const img = getGradedFlipbookFrame('cross_slash', frameIdx, cfg, sk);
            const v1Sc = sc * 0.82;
            const drawW = 168 * v1Sc;
            const drawH = 148 * v1Sc;
            const ox = -drawW * (spec.ax / spec.w);
            const oy = -drawH * (spec.ay / spec.h);
            const ax = ef.curX + ef.dir * (63 + feel.vfxOffsetX + (isTrail ? trailP * 8 : 0));
            const ay = ef.curY - 30 + feel.vfxOffsetY + cfg.yOffset;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.scale(ef.dir * (isTrail ? 1 + trailP * 0.08 : 1), (cfg.perspY * 0.92) * (isTrail ? 1 - trailP * 0.10 : 1));
            if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
            if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
            if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
            ctx.restore();
          }
        } else if (sk === 'sonic_blade_wave') {
          if (ef.versionMode === 'v2') {
            // SOP v3.5 S02 真空裂风波 v3.1：P1-H 接力淡化 + P2-H 三枚世界空间气流残影(screen <=0.16) + 刚性巡航主波(screen <=0.22)
            const v2 = evalS02V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            for (let s = 0; s < v2.subVfxs.length; s++) {
              const sub = v2.subVfxs[s];
              const subSpec = SOP_V2_ASSET_SPECS[sub.bankKey];
              const img = getGradedFlipbookFrame(sub.bankKey, sub.frameIdx, cfg, sk);
              if (!img || !subSpec) continue;
              const drawW = sub.baseW * sc * sub.overshoot;
              const drawH = sub.baseH * sc * sub.overshoot;
              const ox = -drawW * (subSpec.ax / subSpec.w);
              const oy = -drawH * (subSpec.ay / subSpec.h);
              const useCfg = typeof sub.screenBoostCap === 'number' ? Object.assign({}, cfg, { screenBoostCap: sub.screenBoostCap }) : cfg;
              ctx.save();
              ctx.translate(sub.x + ef.dir * feel.vfxOffsetX, sub.y + feel.vfxOffsetY + cfg.yOffset);
              ctx.scale(ef.dir, cfg.perspY);
              if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
              if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
              drawTunedFlipbook(ctx, useCfg, img, clamp(sub.alpha, 0, 1), ox, oy, drawW, drawH);
              ctx.restore();
            }
          } else {
            // 保留旧版 S02 v1 8 帧单轨供一键 A/B 对照（保留原 1.28 / 0.96 视觉比例）
            const spec = SWORD_FLIPBOOK_SPECS.sonic_wave;
            const totalFlySpan = Math.max(1, m.vfxEndMs - m.vfxStartMs);
            const flyP = clamp(localMs / totalFlySpan, 0, 1);
            const travelDist = 38 + (feel.blastDist - 38) * easeOutQuad(flyP);
            const launchBoost = isTrail ? 1.0 : peakElasticOvershoot(coreP, 0.05, 0.42, 0.16);
            const v1Sc = sc * 1.28;
            const drawW = 152 * v1Sc * launchBoost;
            const drawH = 134 * v1Sc * launchBoost;
            const ox = -drawW * (spec.ax / spec.w);
            const oy = -drawH * (spec.ay / spec.h);
            const ax = ef.launchX + ef.dir * (travelDist + feel.vfxOffsetX);
            const ay = ef.launchY + 2 + feel.vfxOffsetY + cfg.yOffset;
            const frameIdx = isTrail ? 6 : Math.min(5, Math.floor(coreP * 6));
            const img = getGradedFlipbookFrame('sonic_wave', frameIdx, cfg, sk);
            const img7 = isTrail ? getGradedFlipbookFrame('sonic_wave', 7, cfg, sk) : null;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.scale(ef.dir * (isTrail ? 1 + trailP * 0.12 : 1), (cfg.perspY * 0.96) * (isTrail ? 1 - trailP * 0.16 : 1));
            if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
            if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
            if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
            if (img7 && trailP > 0.25) drawTunedFlipbook(ctx, cfg, img7, baseEnv * 0.65, ox, oy, drawW, drawH);
            ctx.restore();
          }
        } else if (sk === 'sword_rain_flurry') {
          if (ef.versionMode === 'v2') {
            // SOP v3.5 S04 秋沙连刺雨 v3.1 (方案 B)：薄锐单道逐击接力淡化 (s04v31_thrust_a/b 384×224, baseW=172, baseH=52, 末击 1.18x, 严守 scaleX/Y=+1、perspY=0.98 仅旋转匹配剑身、screen 上限 ≤0.22 防叠白，按旧→新叠绘)
            const v2 = evalS04V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            const relayCfg = Object.assign({}, cfg, { screenBoostCap: 0.22 });
            for (let s = 0; s < v2.subVfxs.length; s++) {
              const sub = v2.subVfxs[s];
              const subSpec = SOP_V2_ASSET_SPECS[sub.bankKey];
              const img = getGradedFlipbookFrame(sub.bankKey, sub.frameIdx, cfg, sk);
              if (!img || !subSpec) continue;
              const drawW = sub.baseW * sc * sub.overshoot;
              const drawH = sub.baseH * sc * sub.overshoot;
              const ox = -drawW * (subSpec.ax / subSpec.w);
              const oy = -drawH * (subSpec.ay / subSpec.h);
              const subRotRad = ((sub.rotDeg || 0) * Math.PI) / 180 + rotRad;
              ctx.save();
              ctx.translate(sub.x + ef.dir * feel.vfxOffsetX, sub.y + feel.vfxOffsetY + cfg.yOffset);
              ctx.scale(ef.dir, cfg.perspY);
              if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
              if (Math.abs(subRotRad) > 0.0005) ctx.rotate(subRotRad);
              drawTunedFlipbook(ctx, relayCfg, img, clamp(sub.alpha, 0, 1), ox, oy, drawW, drawH);
              ctx.restore();
            }
          } else {
            // 保留旧版 S04 v1 8 帧单轨供一键 A/B 对照（保留原 0.92 缩放与 -18px 偏移）
            const spec = SWORD_FLIPBOOK_SPECS.rain_flurry;
            const thrustPoseMap = {
              thrust_1: { deg: 18.4, tipAx: 54, tipAy: -22 },
              thrust_2: { deg: 12.9, tipAx: 68, tipAy: -24 },
              thrust_3: { deg: 11.8, tipAx: 64, tipAy: -25 },
              thrust_4: { deg: 21.0, tipAx: 48, tipAy: -18 },
              thrust_5: { deg: 16.0, tipAx: 52, tipAy: -20 },
              thrust_6: { deg: 15.0, tipAx: 54, tipAy: -20 },
              thrust_7: { deg: 14.0, tipAx: 54, tipAy: -20 },
            };
            const pose = thrustPoseMap[m.frameKey] || thrustPoseMap.thrust_2;
            let frameIdx;
            let bladeDeg = pose.deg;
            let tipAx = pose.tipAx;
            let tipAy = pose.tipAy;
            if (isTrail) {
              frameIdx = 7;
              tipAx = pose.tipAx + trailP * 10;
            } else if (coreP < 0.68) {
              const sub = coreP / 0.68;
              frameIdx = Math.min(4, Math.floor(sub * 5));
            } else {
              const sub = (coreP - 0.68) / 0.32;
              frameIdx = sub < 0.52 ? 5 : 6;
            }
            const img = getGradedFlipbookFrame('rain_flurry', frameIdx, cfg, sk);
            const v1Sc = sc * 0.92;
            const drawW = 176 * v1Sc;
            const drawH = 148 * v1Sc;
            const ox = -drawW * 0.36;
            const oy = -drawH * (spec.ay / spec.h);
            const ax = ef.curX + ef.dir * (tipAx - 18 + feel.vfxOffsetX);
            const ay = ef.curY + tipAy + feel.vfxOffsetY + cfg.yOffset;
            const totalRot = (bladeDeg * Math.PI) / 180 + rotRad;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.scale(ef.dir, 1);
            if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX * 0.5, 1, 0, 0);
            if (Math.abs(totalRot) > 0.0005) ctx.rotate(totalRot);
            ctx.scale(isTrail ? 1 + trailP * 0.14 : 1, (cfg.perspY * 0.94) * (isTrail ? 1 - trailP * 0.24 : 1));
            if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
            ctx.restore();
          }
        } else if (sk === 'aether_knight_waltz') {
          if (ef.aetherMode === 'v2') {
            // SOP v3.5 S05 天翔连环破 v3.1：P1/P2 世界坐标接力淡化 + P3 俯冲十字爆 + screen 上限 <=0.22 防叠白
            const v2 = evalS05V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
            for (let s = 0; s < v2.subVfxs.length; s++) {
              const sub = v2.subVfxs[s];
              const subSpec = S05_V2_ASSET_SPECS[sub.bankKey];
              const img = getGradedFlipbookFrame(sub.bankKey, sub.frameIdx, cfg, sk);
              if (!img || !subSpec) continue;
              const drawW = sub.baseW * sc * sub.overshoot;
              const drawH = sub.baseH * sc * sub.overshoot;
              const ox = -drawW * (subSpec.ax / subSpec.w);
              const oy = -drawH * (subSpec.ay / subSpec.h);
              // 运行期 perspY 默认 1.00（原画自带 38° / 90° 透视，严禁二次压扁；仅在用户主动拉动 #10 滑块时生效）
              const yScale = sub.bankKey === 's05v2_p2_vertwheel' ? 1.0 : cfg.perspY;
              const useCfg = typeof sub.screenBoostCap === 'number' ? Object.assign({}, cfg, { screenBoostCap: sub.screenBoostCap }) : cfg;
              ctx.save();
              ctx.translate(sub.x + ef.dir * feel.vfxOffsetX, sub.y + feel.vfxOffsetY + cfg.yOffset);
              ctx.scale(ef.dir, yScale);
              if (Math.abs(cfg.skewX) > 0.001 && sub.bankKey !== 's05v2_p2_vertwheel') {
                ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
              }
              if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
              drawTunedFlipbook(ctx, useCfg, img, clamp(sub.alpha, 0, 1), ox, oy, drawW, drawH);
              ctx.restore();
            }
          } else {
            // 保留旧版 S05 v1 8 帧单轨供一键 A/B 对照
            const spec = SWORD_FLIPBOOK_SPECS.aether_waltz;
            const zLift = m.zLift || 0;
            const landBurstOff = Math.round(feel.blastDist * 0.44);
            let frameIdx;
            let ax;
            let ay;
            let drawW = 196 * sc;
            let drawH = 178 * sc;
            let anchorXFrac = spec.ax / spec.w;
            let anchorYFrac = 150 / 280;
            let scaleYUse = cfg.perspY;

            if (isTrail) {
              frameIdx = 7;
              const lx = ef.landLocked ? ef.landX : ef.curX;
              const ly = ef.landLocked ? ef.landY : ef.curY;
              ax = lx + ef.dir * (landBurstOff + feel.vfxOffsetX);
              ay = ly + 4 + feel.vfxOffsetY + cfg.yOffset;
              drawW = 283 * sc;
              drawH = 247 * sc;
              anchorXFrac = 176 / 320;
              anchorYFrac = 232 / 280;
              scaleYUse = 0.90 + 0.10 * cfg.perspY;
            } else if (coreP < 0.28) {
              frameIdx = coreP < 0.14 ? 0 : 1;
              ax = ef.curX + ef.dir * (34 + feel.vfxOffsetX);
              ay = ef.curY - 36 - zLift + feel.vfxOffsetY + cfg.yOffset;
              drawW = 192 * sc;
              drawH = 176 * sc;
              scaleYUse = 1.0;
            } else if (coreP < 0.66) {
              const sub = (coreP - 0.28) / 0.38;
              frameIdx = 2 + Math.min(2, Math.floor(sub * 3));
              ax = ef.curX + ef.dir * (12 + feel.vfxOffsetX);
              ay = ef.curY - 38 - zLift + feel.vfxOffsetY + cfg.yOffset;
              drawW = 224 * sc;
              drawH = 214 * sc;
              scaleYUse = 1.0;
            } else if (coreP < 0.82) {
              frameIdx = 5;
              ax = ef.curX + ef.dir * (56 + feel.vfxOffsetX);
              ay = ef.curY + 4 - zLift * 0.22 + feel.vfxOffsetY + cfg.yOffset;
              drawW = 240 * sc;
              drawH = 212 * sc;
              anchorXFrac = 186 / 320;
              anchorYFrac = 238 / 280;
              scaleYUse = 0.92 + 0.08 * cfg.perspY;
            } else {
              frameIdx = 6;
              const impactSub = clamp((coreP - 0.82) / 0.18, 0, 1);
              const impactPop = 1.0 + 0.22 * Math.sin(Math.min(1, impactSub * 1.15) * Math.PI);
              ax = ef.curX + ef.dir * (landBurstOff + feel.vfxOffsetX);
              ay = ef.curY + 4 + feel.vfxOffsetY + cfg.yOffset;
              drawW = 283 * sc * impactPop;
              drawH = 247 * sc * impactPop;
              anchorXFrac = 176 / 320;
              anchorYFrac = 232 / 280;
              scaleYUse = 0.90 + 0.10 * cfg.perspY;
            }
            const img = getGradedFlipbookFrame('aether_waltz', frameIdx, cfg, sk);
            const ox = -drawW * anchorXFrac;
            const oy = -drawH * anchorYFrac;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.scale(ef.dir * (isTrail ? 1 + trailP * 0.08 : 1), scaleYUse);
            if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
            if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
            ctx.restore();
          }
        } else if (sk === 'fan_blade_volley') {
          // S06 散华扇影刃：三叉 -24°/0°/+24° 同步向前滑飞外扩至 blastDist (195px)，F6 叠加平滑淡出
          const spec = SWORD_FLIPBOOK_SPECS.fan_volley;
          const totalFlySpan = Math.max(1, m.vfxEndMs - m.vfxStartMs);
          const flyP = clamp(localMs / totalFlySpan, 0, 1);
          const glide = 28 + (feel.blastDist - 68) * easeOutQuad(flyP);
          const drawW = (174 + flyP * 54) * sc;
          const drawH = (154 + flyP * 44) * sc;
          const ox = -drawW * (spec.ax / spec.w);
          const oy = -drawH * (spec.ay / spec.h);
          const ax = ef.launchX + ef.dir * (glide + feel.vfxOffsetX);
          const ay = ef.launchY - 24 + feel.vfxOffsetY + cfg.yOffset;
          const frameIdx = isTrail ? 6 : Math.min(5, Math.floor(coreP * 6));
          const img = getGradedFlipbookFrame('fan_volley', frameIdx, cfg, sk);
          const img7 = isTrail ? getGradedFlipbookFrame('fan_volley', 7, cfg, sk) : null;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.scale(ef.dir, cfg.perspY);
          if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
          if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
          if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
          if (img7 && trailP > 0.25) drawTunedFlipbook(ctx, cfg, img7, baseEnv * 0.60, ox, oy, drawW, drawH);
          ctx.restore();
        } else if (sk === 'vanguard_wedge_charge') {
          // S07 燕翼破阵冲：V 形双翼紧包人物中空后袋全速冲锋推进
          const spec = SWORD_FLIPBOOK_SPECS.wedge_charge;
          const frameIdx = isTrail ? (trailP < 0.50 ? 6 : 7) : Math.min(5, Math.floor(coreP * 6));
          const img = getGradedFlipbookFrame('wedge_charge', frameIdx, cfg, sk);
          const drawW = 228 * sc;
          const drawH = 196 * sc;
          const ox = -drawW * (spec.ax / spec.w);
          const oy = -drawH * (spec.ay / spec.h);
          const ax = ef.curX + ef.dir * (38 + feel.vfxOffsetX + (isTrail ? trailP * 14 : 0));
          const ay = ef.curY - 28 + feel.vfxOffsetY + cfg.yOffset;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.scale(ef.dir * (isTrail ? 1 + trailP * 0.10 : 1), cfg.perspY * (isTrail ? 1 - trailP * 0.14 : 1));
          if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
          if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
          if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
          ctx.restore();
        } else if (sk === 'zigzag_phantom_blitz') {
          // S08 游隼折影闪：与三段二维折线位移 (+68,-26)→(+62,+46)→(+56,-20) 同步点亮的 Z 字风轨
          const spec = SWORD_FLIPBOOK_SPECS.zigzag_blitz;
          const frameIdx = isTrail ? (trailP < 0.50 ? 6 : 7) : Math.min(5, Math.floor(coreP * 6));
          const img = getGradedFlipbookFrame('zigzag_blitz', frameIdx, cfg, sk);
          const spanW = Math.max(206, feel.dashDist * 1.22) * sc;
          const drawW = spanW;
          const drawH = 188 * sc;
          const ox = -drawW * (spec.ax / spec.w);
          const oy = -drawH * (spec.ay / spec.h);
          const ax = ef.originX + ef.dir * (feel.dashDist * 0.52 + feel.vfxOffsetX);
          const ay = ef.originY - 22 + feel.vfxOffsetY + cfg.yOffset;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.scale(ef.dir, cfg.perspY);
          if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
          if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
          if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
          ctx.restore();
        } else if (sk === 'hover_whirl_disc') {
          // S09 旋轮御风斩：perspY=0.94 取消二次压扁 + scale=1.20 (~2.65H) + 高峰 1.14× 绞杀脉冲 + F6 收爆 1.24× 瞬张，下压切穿双靶且不糊哥布林头
          const spec = SWORD_FLIPBOOK_SPECS.whirl_disc;
          const transitP = clamp(localMs / 105, 0, 1);
          const discDist = 26 + (feel.blastDist - 26) * easeOutQuad(transitP);
          let frameIdx;
          let pulse = 1.0;
          if (isTrail) {
            frameIdx = trailP < 0.45 ? 6 : 7;
            pulse = trailP < 0.45 ? (1.24 - trailP * 0.18) : (1.10 + trailP * 0.08);
          } else if (localMs < 105) {
            frameIdx = localMs < 55 ? 0 : 1;
            pulse = 0.88 + 0.12 * easeOutQuad(transitP);
          } else if (coreP < 0.88) {
            // 高速循环自转 F2..F5（手绘 4 帧自带 36° 水平透视，叠加 1.14× 绞杀脉冲）
            const loopIdx = Math.floor((localMs - 105) / 52) % 4;
            frameIdx = 2 + loopIdx;
            pulse = 1.0 + 0.14 * (0.5 + 0.5 * Math.sin((localMs - 105) * 0.036));
          } else {
            // F6 向心收爆气环 1.24× 瞬张
            frameIdx = 6;
            const burstSub = clamp((coreP - 0.88) / 0.12, 0, 1);
            pulse = 1.04 + 0.20 * Math.sin(burstSub * Math.PI * 0.85);
          }
          const img = getGradedFlipbookFrame('whirl_disc', frameIdx, cfg, sk);
          const drawW = 192 * sc * pulse;
          const drawH = 144 * sc * pulse;
          const ox = -drawW * (spec.ax / spec.w);
          const oy = -drawH * (spec.ay / spec.h);
          const ax = ef.launchX + ef.dir * (discDist + feel.vfxOffsetX);
          const ay = ef.launchY - 6 + feel.vfxOffsetY + cfg.yOffset;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.scale(ef.dir, cfg.perspY);
          if (Math.abs(cfg.skewX) > 0.001) ctx.transform(1, 0, cfg.skewX, 1, 0, 0);
          if (Math.abs(rotRad) > 0.0005) ctx.rotate(rotRad);
          if (img) drawTunedFlipbook(ctx, cfg, img, baseEnv, ox, oy, drawW, drawH);
          ctx.restore();
        } else if (sk === 'radial_starburst_pulse') {
          // S10 八方剑气震：严格 2.5D y=140 前后分层，后半星芒在身后，前半星芒在身前
          drawStarburstSlice(ctx, ef, m, cfg, feel, SWORD_FLIPBOOK_SPECS.starburst_pulse, false);
        }
      }
    }

    /**
     * 训练场单招定格 / 逐帧步进预览接口（支持全部 10 招 S01–S10）：
     * 自动按当前 `skillFeel[sk]` (#F1–#F12) 与 `evalSkillFeelMotion` 还原起手原点与实时位置，
     * 拖动任意手感或视觉滑块即刻实时生效！
     */
    function previewSwordSkillAtProgress(skillKey, hero, progress01, opts) {
      ensureFlipbooksPreloaded();
      clear();
      const normKey = resolveNormSkillKey(skillKey);
      activeSkillKey = normKey;
      const feel = skillFeel[normKey];
      const hx = hero && typeof hero.x === 'number' ? hero.x : 380;
      const hy = hero && typeof hero.y === 'number' ? hero.y : 300;
      const dir = hero && hero.facing < 0 ? -1 : 1;
      const o = opts || {};
      const clampCb = typeof o.clampFn === 'function' ? o.clampFn : null;
      const m0 = evalSkillFeelMotion(normKey, 0, dir, clampCb, feel);
      const p = clamp(typeof progress01 === 'number' && Number.isFinite(progress01) ? progress01 : m0.climaxProgress, 0, 0.999);
      const elapsedMs = p * m0.totalMs;
      const mt = evalSkillFeelMotion(normKey, elapsedMs, dir, clampCb, feel);

      // 反推起手原点，使脱手飞波 / 扇刃 / Z 轨 / 悬停轮 / S05 v2 独立子特效与地尘在定帧拖动时严丝合缝！
      const originX = typeof o.originX === 'number' ? o.originX : (hx - mt.dx);
      const originY = typeof o.originY === 'number' ? o.originY : (hy - mt.dy);
      const mLaunch = evalSkillFeelMotion(normKey, mt.vfxStartMs, dir, clampCb, feel);
      const mLand = evalSkillFeelMotion(normKey, mt.windupMs + mt.activeMs * 0.94, dir, clampCb, feel);
      lastHeroY = hy;

      const ef = createSwordEffectInstance(normKey, hero, {
        originX,
        originY,
        dir,
        frozen: true,
        clampFn: clampCb,
        versionMode: o.versionMode,
        aetherMode: o.aetherMode,
      });
      ef.curX = hx;
      ef.curY = hy;
      ef.curZ = mt.zLift;
      ef.launchX = originX + mLaunch.dx;
      ef.launchY = originY + mLaunch.dy;
      ef.launchLocked = true;
      ef.landX = originX + mLand.dx;
      ef.landY = originY + mLand.dy;
      ef.landLocked = elapsedMs >= mt.windupMs + mt.activeMs * 0.90;
      ef.ageMs = elapsedMs;
      ef.totalMs = m0.totalMs;
      ef.hitMask = [true, true, true, true, true, true, true, true];
      swordEffects.push(ef);

      // SOP v3.4/v3.5：五招升级版（S01/S02/S03/S04/S05）实验室定帧/巡演态按真实双靶与各招命中盒确定性重建独立受击星芒（空挥或无靶时严格 0 星）
      const isUpgradedLabV2 = (normKey === 'aether_knight_waltz' && ef.aetherMode === 'v2')
        || ((normKey === 'cross_slash' || normKey === 'sonic_blade_wave' || normKey === 'cyclone_advance' || normKey === 'sword_rain_flurry') && ef.versionMode === 'v2');
      if (isUpgradedLabV2) {
        hitCelStars.length = 0;
        resetHitStarTelemetry(normKey);
        const emptyFlag = !!(typeof globalScope !== 'undefined' && globalScope && (globalScope.__EMPTY_SWING_TEST__ || globalScope.__S04_EMPTY_SWING_TEST__));
        let labTargets = [];
        if (!emptyFlag) {
          if (Array.isArray(o.targets)) labTargets = o.targets;
          else if (Array.isArray(o.mobs)) labTargets = o.mobs;
          else if (typeof globalScope !== 'undefined' && globalScope && globalScope.__HERO_DEMO_DEBUG__ && typeof globalScope.__HERO_DEMO_DEBUG__.getLabDummies === 'function') {
            labTargets = globalScope.__HERO_DEMO_DEBUG__.getLabDummies(normKey, originX, originY, dir) || [];
          }
        }
        const cfgLab = skillTuning[normKey] || DEFAULT_SKILL_TUNING.cross_slash;
        const scLab = cfgLab.scale || 1.0;
        let v2Prev = null;
        let clockNow = 0;
        if (normKey === 'cross_slash') {
          v2Prev = evalS01V2State(elapsedMs, dir, originX, originY, clampCb, feel);
          clockNow = v2Prev.actionTimeMs;
        } else if (normKey === 'sonic_blade_wave') {
          v2Prev = evalS02V2State(elapsedMs, dir, originX, originY, clampCb, feel);
          clockNow = v2Prev.projActionTimeMs;
        } else if (normKey === 'cyclone_advance') {
          v2Prev = evalS03V2State(elapsedMs, dir, originX, originY, clampCb, feel);
          clockNow = v2Prev.actionTimeMs;
        } else if (normKey === 'sword_rain_flurry') {
          v2Prev = evalS04V2State(elapsedMs, dir, originX, originY, clampCb, feel);
          clockNow = v2Prev.actionTimeMs;
        } else if (normKey === 'aether_knight_waltz') {
          v2Prev = evalS05V2State(elapsedMs, dir, originX, originY, clampCb, feel);
          clockNow = v2Prev.actionTimeMs;
        }
        if (v2Prev && v2Prev.sched && Array.isArray(v2Prev.sched.hitNotifies)) {
          const hits = v2Prev.sched.hitNotifies;
          const sched = v2Prev.sched;
          for (let h = 0; h < hits.length; h++) {
            const hn = hits[h];
            if (clockNow < hn.triggerAtMs) continue;
            let cx = originX;
            let cy = originY;
            if (normKey === 'cross_slash') {
              const pHit = sampleS01V2Pose(hn.triggerAtMs, dir, clampCb, sched);
              let surgeAtHit = 0;
              if (h === 0 && hn.triggerAtMs >= sched.p1StartMs) {
                const u1 = clamp((hn.triggerAtMs - sched.p1StartMs) / Math.max(1, sched.p1CoreDurMs || sched.p1DurMs), 0, 1);
                surgeAtHit = Math.round(sched.p1SurgePx * easeOutCubic(u1));
              } else if (h === 1 && hn.triggerAtMs >= sched.p2StartMs) {
                const u2 = clamp((hn.triggerAtMs - sched.p2StartMs) / Math.max(1, sched.p2DurMs), 0, 1);
                surgeAtHit = Math.round(sched.p2SurgePx * easeOutCubic(u2));
              }
              cx = originX + pHit.dx + dir * ((hn.offsetX + surgeAtHit) * scLab);
              cy = originY + pHit.dy;
            } else if (normKey === 'sonic_blade_wave') {
              const pLaunch = sampleS02V2Pose(sched.p2StartMs, dir, clampCb, sched);
              const localP = clamp((hn.triggerAtMs - sched.p2StartMs) / Math.max(1, sched.p2DurMs), 0, 1);
              cx = originX + pLaunch.dx + dir * (56 + sched.blastDist * easeOutQuad(localP));
              cy = originY + pLaunch.dy;
            } else if (normKey === 'cyclone_advance') {
              const pHit = sampleS03V2Pose(hn.triggerAtMs, dir, clampCb, sched);
              cx = originX + pHit.dx + dir * (hn.dxOff * scLab);
              cy = originY + pHit.dy;
            } else if (normKey === 'sword_rain_flurry') {
              const pHit = sampleS04V2Pose(hn.triggerAtMs, dir, clampCb, sched);
              cx = originX + pHit.dx;
              cy = originY + pHit.dy;
            } else if (normKey === 'aether_knight_waltz') {
              if (hn.useImpactPos) {
                cx = v2Prev.impactX;
                cy = v2Prev.impactY;
              } else {
                const pHit = sampleS05V2Pose(hn.triggerAtMs, dir, clampCb, sched);
                cx = originX + pHit.dx + dir * (hn.offsetX * scLab);
                cy = originY + pHit.dy;
              }
            }
            for (let mi = 0; mi < labTargets.length; mi++) {
              const m = labTargets[mi];
              const isHit = (normKey === 'sword_rain_flurry')
                ? isTargetInS04StormHitbox(m, cx, cy, dir, hn.ry)
                : isTargetInEllipseHitbox(m, cx, cy, hn.rx * scLab, hn.ry * scLab);
              if (!isHit) continue;
              const jit = computeHitStarJitter(h, mi);
              const spec = getSkillHitStarSpec(normKey, h, hn, mi);
              const ageAtNow = clockNow - hn.triggerAtMs;
              const sx = m.x + jit.jx;
              const sy = m.y + getMobTorsoOffsetY(m) + jit.jy;
              if (ageAtNow >= 0 && ageAtNow < spec.durMs) {
                spawnHitCelStar(sx, sy, {
                  size: spec.size,
                  durMs: spec.durMs,
                  initialAgeMs: ageAtNow,
                  isCrit: !!hn.isCrit,
                  freezeWithSkillKey: hn.freezeMs > 0 ? normKey : '',
                  hitLabel: hn.label,
                  targetKind: (m.kind || m.dummyKind || m.type || 'dummy'),
                  actionTimeMs: hn.triggerAtMs,
                });
              } else {
                hitStarTelemetry.spawnCount++;
                if (hitStarTelemetry.events.length < 64) {
                  hitStarTelemetry.events.push({
                    x: Math.round(sx * 10) / 10,
                    y: Math.round(sy * 10) / 10,
                    size: spec.size,
                    durMs: spec.durMs,
                    isCrit: !!hn.isCrit,
                    hitLabel: hn.label,
                    targetKind: (m.kind || m.dummyKind || m.type || 'dummy'),
                    actionTimeMs: Math.round(hn.triggerAtMs),
                  });
                }
              }
            }
          }
        }
        hitStarTelemetry.activeCount = hitCelStars.length;
      }

      return {
        skillKey: normKey,
        progress: p,
        elapsedMs,
        t: elapsedMs / 1000,
        totalMs: m0.totalMs,
        totalDur: m0.totalDur,
        motion: mt,
      };
    }

    // ═══════════════════════════════════════════════════════════════
    // 6. 公开生命周期与 4 层渲染方法
    // ═══════════════════════════════════════════════════════════════

    function update(dt, hero, mobs, damageCallback) {
      const safeDt = clamp(typeof dt === 'number' && !Number.isNaN(dt) ? dt : 0, 0, 0.05);
      if (hero && typeof hero.y === 'number' && !Number.isNaN(hero.y)) {
        lastHeroY = hero.y;
      }
      time += safeDt;
      if (shake > 0) shake = Math.max(0, shake - safeDt * 22);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - safeDt * 4.8);

      // 西方骑士长剑纯物理 10 招统一更新（传入存活目标列表供 SOP v3.4 独立受击星芒命中核验）
      updateSwordEffects(safeDt, hero, damageCallback, mobs);

      // 法杖流派 3 招更新（原封不动保留）
      updateCrystalCleaves(safeDt, damageCallback);
      updateOrbitBlades(safeDt, hero, mobs, damageCallback);
      updateMeteors(safeDt, damageCallback);

      updateHitCelStars(safeDt);
      updateParticles(safeDt);
    }

    /**
     * 层 0：全屏柔和天光压暗（仅 Lv.12 苍穹陨星法杖分支触发；纯物理长剑十招零压暗）
     */
    function drawSkyDim(ctx, W, H) {
      if (skyDimAlpha <= 0.004 && warmDimAlpha <= 0.004 && screenFlash <= 0.004) return;
      ctx.save();

      if (skyDimAlpha > 0.004) {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, `rgba(10, 14, 38, ${skyDimAlpha * 1.05})`);
        bgGrad.addColorStop(0.62, `rgba(18, 22, 52, ${skyDimAlpha * 0.88})`);
        bgGrad.addColorStop(1, `rgba(38, 24, 48, ${skyDimAlpha * 0.72})`);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        const vig = ctx.createRadialGradient(W * 0.5, H * 0.52, W * 0.22, W * 0.5, H * 0.52, W * 0.72);
        vig.addColorStop(0, 'rgba(10, 12, 32, 0)');
        vig.addColorStop(1, `rgba(6, 8, 24, ${skyDimAlpha * 0.52})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < skyStars.length; i++) {
          const st = skyStars[i];
          const tw = 0.45 + 0.55 * Math.sin(time * 4.2 + st.phase);
          const sa = clamp(skyDimAlpha * 1.9, 0, 1) * tw;
          drawFourPointStar(
            ctx,
            st.nx * W,
            st.ny * H,
            st.r * 2.6,
            st.r * 0.55,
            0,
            st.gold ? `rgba(255, 236, 174, ${sa})` : `rgba(184, 234, 255, ${sa})`
          );
        }
      } else if (warmDimAlpha > 0.004) {
        const warmG = ctx.createRadialGradient(W * 0.5, H * 0.52, W * 0.18, W * 0.5, H * 0.52, W * 0.76);
        warmG.addColorStop(0, `rgba(48, 16, 10, ${warmDimAlpha * 0.42})`);
        warmG.addColorStop(1, `rgba(32, 10, 8, ${warmDimAlpha * 1.05})`);
        ctx.fillStyle = warmG;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }

    /**
     * 层 1：地面层（长剑 10 招地面柔晕/微尘 + 法杖 3 招星晶裂纹/星盘/冲击波）
     */
    function drawGroundLayer(ctx) {
      drawSwordGround(ctx);
      drawCrystalGround(ctx);
      drawOrbitGround(ctx);
      drawMeteorGround(ctx);
      drawGroundParticles(ctx);
    }

    /**
     * 层 2：主角身后中景层（S03 苍风旋进斩后半环与草叶风屑、Y < heroY 星晶柱、背部浮游星刃）
     */
    function drawMidLayerBehindHero(ctx, heroY) {
      const hy = typeof heroY === 'number' ? heroY : 300;
      drawSwordBehindHero(ctx);
      drawCrystalPillarsByDepth(ctx, hy, true);
      drawOrbitBladesByDepth(ctx, hy, true);
    }

    /**
     * 层 3：前景爆发层（长剑 10 招主特效 + 法杖身前晶柱/浮游星刃/陨星及全部粒子）
     */
    function drawFrontLayer(ctx) {
      drawCrystalPillarsByDepth(ctx, lastHeroY, false);
      drawOrbitBladesByDepth(ctx, lastHeroY, false);
      drawSwordFront(ctx);
      drawHitCelStars(ctx);
      drawMeteorFront(ctx);
      drawFrontParticlesAndBursts(ctx);

      if (screenFlash > 0.01) {
        const w = ctx.canvas ? ctx.canvas.width : 800;
        const h = ctx.canvas ? ctx.canvas.height : 500;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        fg.addColorStop(0, `rgba(255, 252, 232, ${screenFlash * 0.42})`);
        fg.addColorStop(0.55, `rgba(136, 224, 255, ${screenFlash * 0.22})`);
        fg.addColorStop(1, 'rgba(255, 220, 128, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }

    let lastHeroY = 300;
    function drawMidLayerBehindHeroTracked(ctx, heroY) {
      if (typeof heroY === 'number' && !Number.isNaN(heroY)) {
        lastHeroY = heroY;
      }
      drawMidLayerBehindHero(ctx, lastHeroY);
    }

    function setSkillVersionMode(skillKey, mode) {
      const k = normUpgradedSkillKey(skillKey);
      if (!k) return 'v1';
      const m = setSkillVersionModeGlobal(k, mode);
      for (let i = 0; i < swordEffects.length; i++) {
        if (swordEffects[i].skillKey === k) {
          swordEffects[i].versionMode = m;
          if (k === 'aether_knight_waltz') swordEffects[i].aetherMode = m;
        }
      }
      return m;
    }

    function getSkillVersionMode(skillKey) {
      return getSkillVersionModeGlobal(skillKey);
    }

    function getAllSkillVersionModes() {
      return getAllSkillVersionModesGlobal();
    }

    function setAetherMode(mode) {
      return setSkillVersionMode('aether_knight_waltz', mode);
    }

    function getAetherMode() {
      return getSkillVersionMode('aether_knight_waltz');
    }

    function getSharedHitstopState() {
      for (let i = swordEffects.length - 1; i >= 0; i--) {
        const ef = swordEffects[i];
        const sk = ef.skillKey;
        if (sk === 'aether_knight_waltz' && ef.aetherMode === 'v2') {
          const feel = skillFeel.aether_knight_waltz;
          const v2 = evalS05V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
          return {
            skillKey: sk,
            active: v2.inSharedHitstop,
            remainingMs: v2.hitstopRemainingMs,
            label: v2.hitstopLabel,
            hitstopScope: 'hero_and_vfx',
            combatTimeScale: v2.inSharedHitstop ? 0 : 1,
            projTimeScale: v2.inSharedHitstop ? 0 : 1,
            frameKey: v2.frameKey,
            actionTimeMs: v2.actionTimeMs,
            surgePx: 0,
            activeSubVfxNames: v2.activeSubVfxNames,
            activeSubVfxKeys: v2.activeSubVfxKeys,
            hitStarSpawnCount: hitStarTelemetry.spawnCount,
            hitStarActiveCount: hitCelStars.length,
            skillVersionMode: 'v2',
            aetherMode: 'v2',
          };
        }
        if (sk === 'cross_slash' && ef.versionMode === 'v2') {
          const feel = skillFeel.cross_slash;
          const v2 = evalS01V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
          return {
            skillKey: sk,
            active: v2.inSharedHitstop,
            remainingMs: v2.hitstopRemainingMs,
            label: v2.hitstopLabel,
            hitstopScope: 'hero_and_vfx',
            combatTimeScale: v2.inSharedHitstop ? 0 : 1,
            projTimeScale: v2.inSharedHitstop ? 0 : 1,
            frameKey: v2.frameKey,
            actionTimeMs: v2.actionTimeMs,
            surgePx: v2.surgePx,
            activeSubVfxNames: v2.activeSubVfxNames,
            activeSubVfxKeys: v2.activeSubVfxKeys,
            hitStarSpawnCount: hitStarTelemetry.spawnCount,
            hitStarActiveCount: hitCelStars.length,
            skillVersionMode: 'v2',
            aetherMode: getAetherModeGlobal(),
          };
        }
        if (sk === 'sonic_blade_wave' && ef.versionMode === 'v2') {
          const feel = skillFeel.sonic_blade_wave;
          const v2 = evalS02V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
          return {
            skillKey: sk,
            active: v2.inSharedHitstop,
            remainingMs: v2.hitstopRemainingMs,
            label: v2.hitstopLabel,
            hitstopScope: v2.hitstopScope,
            combatTimeScale: v2.combatTimeScale,
            projTimeScale: v2.projTimeScale,
            frameKey: v2.frameKey,
            actionTimeMs: v2.actionTimeMs,
            surgePx: v2.surgePx,
            activeSubVfxNames: v2.activeSubVfxNames,
            activeSubVfxKeys: v2.activeSubVfxKeys,
            hitStarSpawnCount: hitStarTelemetry.spawnCount,
            hitStarActiveCount: hitCelStars.length,
            skillVersionMode: 'v2',
            aetherMode: getAetherModeGlobal(),
          };
        }
        if (sk === 'cyclone_advance' && ef.versionMode === 'v2') {
          const feel = skillFeel.cyclone_advance;
          const v2 = evalS03V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
          return {
            skillKey: sk,
            active: v2.inSharedHitstop,
            remainingMs: v2.hitstopRemainingMs,
            label: v2.hitstopLabel,
            hitstopScope: 'hero_and_vfx',
            combatTimeScale: v2.inSharedHitstop ? 0 : 1,
            projTimeScale: v2.inSharedHitstop ? 0 : 1,
            frameKey: v2.frameKey,
            actionTimeMs: v2.actionTimeMs,
            surgePx: 0,
            activeSubVfxNames: v2.activeSubVfxNames,
            activeSubVfxKeys: v2.activeSubVfxKeys,
            hitStarSpawnCount: hitStarTelemetry.spawnCount,
            hitStarActiveCount: hitCelStars.length,
            skillVersionMode: 'v2',
            aetherMode: getAetherModeGlobal(),
          };
        }
        if (sk === 'sword_rain_flurry' && ef.versionMode === 'v2') {
          const feel = skillFeel.sword_rain_flurry;
          const v2 = evalS04V2State(ef.ageMs, ef.dir, ef.originX, ef.originY, ef.clampFn, feel);
          return {
            skillKey: sk,
            active: v2.inSharedHitstop,
            remainingMs: v2.hitstopRemainingMs,
            label: v2.hitstopLabel,
            hitstopScope: 'hero_and_vfx',
            combatTimeScale: v2.inSharedHitstop ? 0 : 1,
            projTimeScale: v2.inSharedHitstop ? 0 : 1,
            frameKey: v2.frameKey,
            actionTimeMs: v2.actionTimeMs,
            surgePx: 0,
            activeSubVfxNames: v2.activeSubVfxNames,
            activeSubVfxKeys: v2.activeSubVfxKeys,
            activeThrustCount: v2.activeThrustCount,
            thrustSeries: v2.thrustSeries,
            hitStarSpawnCount: hitStarTelemetry.spawnCount,
            hitStarActiveCount: hitCelStars.length,
            skillVersionMode: 'v2',
            aetherMode: getAetherModeGlobal(),
          };
        }
      }
      return {
        skillKey: activeSkillKey,
        active: false,
        remainingMs: 0,
        label: '',
        hitstopScope: '',
        combatTimeScale: 1,
        projTimeScale: 1,
        frameKey: '',
        actionTimeMs: 0,
        surgePx: 0,
        activeSubVfxNames: [],
        activeSubVfxKeys: [],
        hitStarSpawnCount: hitStarTelemetry.spawnCount,
        hitStarActiveCount: hitCelStars.length,
        skillVersionMode: getSkillVersionModeGlobal(activeSkillKey),
        aetherMode: getAetherModeGlobal(),
      };
    }

    function clear() {
      swordEffects.length = 0;
      hitCelStars.length = 0;
      resetHitStarTelemetry('');
      crystalCleaves.length = 0;
      orbitSystem = null;
      meteors.length = 0;
      groundParticles.length = 0;
      frontParticles.length = 0;
      impactBursts.length = 0;
      shake = 0;
      skyDimAlpha = 0;
      warmDimAlpha = 0;
      screenFlash = 0;
      screenFlashWarm = false;
    }

    return {
      // 西方骑士长剑纯物理 10 招统一施放入口与独立快捷方法（S01–S10）
      castSwordSkill,
      castCrossSlash,
      castSonicBladeWave,
      castCycloneAdvance,
      castSwordRainFlurry,
      castAetherKnightWaltz,
      castFanBladeVolley,
      castVanguardWedgeCharge,
      castZigzagPhantomBlitz,
      castHoverWhirlDisc,
      castRadialStarburstPulse,
      // 兼容旧版 4 招施放名
      castThrust,
      castFlameDashSlash,
      castBlazingWhirlwind,
      castStarflameCleave,
      // 法杖流派（Staff · 原封不动保留 3 招元素法术）
      castCrystalCleave,
      castOrbitBlades,
      castMeteorStarfall,
      // 生命周期与 4 层渲染
      update,
      drawSkyDim,
      drawGroundLayer,
      drawMidLayerBehindHero: drawMidLayerBehindHeroTracked,
      drawFrontLayer,
      getShakeIntensity: () => shake,
      getSkyDimAlpha: () => Math.max(skyDimAlpha, warmDimAlpha),
      spawnImpactSpark,
      spawnHitCelStar,
      getHitStarTelemetry,
      // SOP v2.2/v2.3 工业样板统一 A/B 切换与同步顿帧实时状态接口（覆盖 S01 / S02 / S05）
      setSkillVersionMode,
      getSkillVersionMode,
      getAllSkillVersionModes,
      setAetherMode,
      getAetherMode,
      getSharedHitstopState,
      // 10 招同源位移与动作帧求解器（自动读取该招实时 #F1–#F12）
      evalSkillFeelMotion: (sk, elapsedMs, facing, clampFn) => {
        const k = resolveNormSkillKey(sk);
        return evalSkillFeelMotion(k, elapsedMs, facing, clampFn, skillFeel[k]);
      },
      // 10 招独立手感与时序调参接口 (#F1–#F12)
      getSkillFeel,
      setSkillFeel,
      resetSkillFeel,
      resetAllSkillFeel,
      getAllSkillFeel,
      formatSkillFeelString: (sk) => formatSkillFeelString(sk || activeSkillKey, getSkillFeel(sk || activeSkillKey)),
      formatFullSkillTuning: (sk) => {
        const k = normalizeSkillKey(sk) || activeSkillKey;
        return formatFullSkillTuning(k, getSkillFeel(k), getSkillTuning(k));
      },
      formatAllFullTuning: () => formatAllFullTuning(getAllSkillFeel(), getAllSkillTuning()),
      // 10 招独立视觉与透视调参接口 (#1–#14)
      getSkillTuning,
      setSkillTuning,
      resetSkillTuning,
      resetAllSkillTuning,
      getAllSkillTuning,
      formatSkillTuningString: (sk) => formatSkillTuningString(sk || activeSkillKey, getSkillTuning(sk || activeSkillKey)),
      formatAllTuningString: () => formatAllTuningString(getAllSkillTuning()),
      // 兼容旧版调参接口
      setVFXTuning,
      getVFXTuning,
      setSkillScale,
      previewSwordSkillAtProgress,
      formatTuningString: (sk) => (sk ? formatSkillTuningString(sk, getSkillTuning(sk)) : formatTuningString(getVFXTuning())),
      clear,
    };
  }

  // ── 西方骑士长剑纯物理 10 招顺序注册表（S01–S10，供 @ui 网格与连续巡演直接读取） ──
  const SWORD_10_SKILLS = [
    {
      code: 'S01', id: 'cross_slash', name: '十字迅斩', lv: 1, glyph: 'X',
      flipbook: 'cross_slash', cd: 3.0, range: 112, tag: '对称双斜刃 · 近身二连',
      labBaseXFrac: 0.34, targets: { goblin: { dx: 136, dy: 0 }, slime: { dx: 114, dy: 10 } },
    },
    {
      code: 'S02', id: 'sonic_blade_wave', name: '真空裂风波', lv: 3, glyph: '|',
      flipbook: 'sonic_wave', cd: 4.2, range: 215, tag: '脱手贴地竖波 · 远距穿透',
      labBaseXFrac: 0.24, targets: { goblin: { dx: 260, dy: 0 }, slime: { dx: 168, dy: 8 } },
    },
    {
      code: 'S03', id: 'cyclone_advance', name: '苍风旋进斩', lv: 6, glyph: '◎',
      flipbook: 'phys_cyclone', cd: 5.4, range: 122, tag: '2.5D 前后旋风 · 360° 群清',
      labBaseXFrac: 0.42, targets: { goblin: { dx: 144, dy: 0 }, slime: { dx: 52, dy: 26 } },
    },
    {
      code: 'S04', id: 'sword_rain_flurry', name: '秋沙连刺雨', lv: 10, glyph: '≡▶',
      flipbook: 'rain_flurry', cd: 6.0, range: 132, tag: '高频银针雨 · 螺旋涡锥终结',
      labBaseXFrac: 0.32, targets: { goblin: { dx: 150, dy: 0 }, slime: { dx: 172, dy: 10 } },
    },
    {
      code: 'S05', id: 'aether_knight_waltz', name: '天翔连环破', lv: 16, glyph: '⌒⟳╲',
      flipbook: 'aether_waltz', cd: 8.4, range: 195, tag: '离地腾跃 · 90° 竖轮 · 俯冲爆',
      labBaseXFrac: 0.24, targets: { goblin: { dx: 245, dy: 0 }, slime: { dx: 160, dy: 10 } },
    },
    {
      code: 'S06', id: 'fan_blade_volley', name: '散华扇影刃', lv: 5, glyph: '╲|╱',
      flipbook: 'fan_volley', cd: 4.6, range: 195, tag: '三叉 60° 扇面 · 中距清散怪',
      labBaseXFrac: 0.28, targets: { goblin: { dx: 195, dy: -36 }, slime: { dx: 195, dy: 36 } },
    },
    {
      code: 'S07', id: 'vanguard_wedge_charge', name: '燕翼破阵冲', lv: 8, glyph: '＞',
      flipbook: 'wedge_charge', cd: 5.8, range: 170, tag: '全速破阵冲锋 · V 形双翼罩',
      labBaseXFrac: 0.22, targets: { goblin: { dx: 165, dy: 0 }, slime: { dx: 112, dy: 8 } },
    },
    {
      code: 'S08', id: 'zigzag_phantom_blitz', name: '游隼折影闪', lv: 14, glyph: 'Z',
      flipbook: 'zigzag_blitz', cd: 7.4, range: 195, tag: '三段锐角折闪 · 3 尊钢青残影',
      labBaseXFrac: 0.22, targets: { goblin: { dx: 152, dy: 18 }, slime: { dx: 94, dy: -14 } },
    },
    {
      code: 'S09', id: 'hover_whirl_disc', name: '旋轮御风斩', lv: 11, glyph: '☸',
      flipbook: 'whirl_disc', cd: 6.4, range: 175, tag: '脱手悬停锯齿轮 · 4 段绞杀',
      labBaseXFrac: 0.30, targets: { goblin: { dx: 180, dy: 0 }, slime: { dx: 166, dy: 14 } },
    },
    {
      code: 'S10', id: 'radial_starburst_pulse', name: '八方剑气震', lv: 12, glyph: '✳',
      flipbook: 'starburst_pulse', cd: 6.8, range: 135, tag: '360° 八向笔直尖刺 · 解围震退',
      labBaseXFrac: 0.48, targets: { goblin: { dx: 108, dy: 0 }, slime: { dx: -96, dy: 14 } },
    },
  ];

  const SKILL_CLASSES = {
    sword: SWORD_10_SKILLS.map((s) => s.id),
    staff: ['castCrystalCleave', 'castOrbitBlades', 'castMeteorStarfall'],
  };

  const SKILL_FEEL_LIMITS = {
    windupMs:     { min: 0,    max: 400, step: 5,  unit: 'ms', id: '#F1',  label: '原地蓄力前摇' },
    dashDist:     { min: 0,    max: 240, step: 2,  unit: 'px', id: '#F2',  label: '前冲/旋进距离' },
    activeMs:     { min: 160,  max: 900, step: 10, unit: 'ms', id: '#F3',  label: '挥招/爆发时长' },
    brakeSlide:   { min: 0,    max: 45,  step: 1,  unit: 'px', id: '#F4',  label: '收招制动滑距' },
    vfxDelayMs:   { min: -120, max: 260, step: 5,  unit: 'ms', id: '#F5',  label: '特效起播偏移' },
    vfxOffsetX:   { min: -100, max: 120, step: 2,  unit: 'px', id: '#F6',  label: '特效水平偏移' },
    vfxOffsetY:   { min: -80,  max: 80,  step: 2,  unit: 'px', id: '#F7',  label: '特效垂直偏移' },
    vfxTrailMs:   { min: 0,    max: 360, step: 10, unit: 'ms', id: '#F8',  label: '尾帧过渡淡出' },
    atkHitstopMs: { min: 0,    max: 100, step: 2,  unit: 'ms', id: '#F9',  label: '攻方顿帧' },
    tgtHitstopMs: { min: 0,    max: 120, step: 2,  unit: 'ms', id: '#F10', label: '受击顿帧' },
    knockback:    { min: 0,    max: 80,  step: 2,  unit: '',   id: '#F11', label: '击退力度' },
    blastDist:    { min: 80,   max: 300, step: 5,  unit: 'px', id: '#F12', label: '投射/爆点距' },
    surgeDist:    { min: 0,    max: 56,  step: 2,  unit: 'px', id: '#F13', label: '剑气微前突' },
  };

  // 严格对照 sword_10_physical_spec.md §5.1 与 SOP v3.5 (S01 v3.2 / S02 v3.1 / S03 v2.3 / S04 v3.2 / S05 v3.1) 实景几何校准参数表
  const DEFAULT_SKILL_FEEL = {
    cross_slash:            { windupMs: 70,  dashDist: 68,  activeMs: 200, brakeSlide: 14, vfxDelayMs: 0,  vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 180, atkHitstopMs: 36, tgtHitstopMs: 50, knockback: 20, blastDist: 92,  surgeDist: 28 },
    sonic_blade_wave:       { windupMs: 150, dashDist: 84,  activeMs: 150, brakeSlide: 20, vfxDelayMs: 0,  vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 190, atkHitstopMs: 36, tgtHitstopMs: 54, knockback: 28, blastDist: 215, surgeDist: 0  },
    cyclone_advance:        { windupMs: 275, dashDist: 74,  activeMs: 130, brakeSlide: 18, vfxDelayMs: 0,  vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 145, atkHitstopMs: 38, tgtHitstopMs: 56, knockback: 34, blastDist: 100, surgeDist: 0  },
    sword_rain_flurry:      { windupMs: 75,  dashDist: 42,  activeMs: 472, brakeSlide: 2,  vfxDelayMs: 0,  vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 135, atkHitstopMs: 45, tgtHitstopMs: 60, knockback: 26, blastDist: 118, surgeDist: 0  },
    aether_knight_waltz:    { windupMs: 150, dashDist: 152, activeMs: 410, brakeSlide: 16, vfxDelayMs: 0,  vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 240, atkHitstopMs: 48, tgtHitstopMs: 70, knockback: 46, blastDist: 110, surgeDist: 0  },
    fan_blade_volley:       { windupMs: 130, dashDist: 38,  activeMs: 260, brakeSlide: 10, vfxDelayMs: 15, vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 180, atkHitstopMs: 30, tgtHitstopMs: 46, knockback: 22, blastDist: 195, surgeDist: 0  },
    vanguard_wedge_charge:  { windupMs: 145, dashDist: 155, activeMs: 360, brakeSlide: 18, vfxDelayMs: 0,  vfxOffsetX: 8,   vfxOffsetY: 0, vfxTrailMs: 190, atkHitstopMs: 34, tgtHitstopMs: 58, knockback: 44, blastDist: 155, surgeDist: 0  },
    zigzag_phantom_blitz:   { windupMs: 140, dashDist: 186, activeMs: 540, brakeSlide: 14, vfxDelayMs: 0,  vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 210, atkHitstopMs: 42, tgtHitstopMs: 62, knockback: 34, blastDist: 186, surgeDist: 0  },
    hover_whirl_disc:       { windupMs: 135, dashDist: 34,  activeMs: 640, brakeSlide: 8,  vfxDelayMs: 20, vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 200, atkHitstopMs: 20, tgtHitstopMs: 32, knockback: 24, blastDist: 145, surgeDist: 0  },
    radial_starburst_pulse: { windupMs: 150, dashDist: 10,  activeMs: 300, brakeSlide: 0,  vfxDelayMs: 0,  vfxOffsetX: 0,   vfxOffsetY: 0, vfxTrailMs: 210, atkHitstopMs: 44, tgtHitstopMs: 68, knockback: 52, blastDist: 135, surgeDist: 0  },
  };

  function makeVisualDefault(scale, perspY, groundGlow) {
    return {
      scale,
      blendMode: 'hybrid', // SOP v1.1 / Gate 5：source-over 主层保钢青轮廓 + 0.30 screen 提亮冷银白芯
      alpha: 0.94,
      brightness: 1.04,
      contrast: 1.02,
      saturate: 1.00,
      hueShift: 0,
      warmth: 0,
      darkEdgeTrim: 0.04,
      perspY,
      skewX: 0.00,
      rotDeg: 0,
      yOffset: 0,
      groundGlow,
    };
  }

  const DEFAULT_SKILL_TUNING = {
    cross_slash:            makeVisualDefault(1.00, 1.00, 0.12),
    sonic_blade_wave:       makeVisualDefault(1.00, 1.00, 0.14),
    cyclone_advance:        makeVisualDefault(1.00, 1.00, 0.14),
    sword_rain_flurry:      makeVisualDefault(1.00, 0.98, 0.12),
    aether_knight_waltz:    makeVisualDefault(1.00, 1.00, 0.16),
    fan_blade_volley:       makeVisualDefault(1.00, 0.68, 0.12),
    vanguard_wedge_charge:  makeVisualDefault(0.88, 0.86, 0.14),
    zigzag_phantom_blitz:   makeVisualDefault(1.00, 0.82, 0.12),
    hover_whirl_disc:       makeVisualDefault(1.20, 0.94, 0.14),
    radial_starburst_pulse: makeVisualDefault(1.00, 0.86, 0.16),
  };

  const DEFAULT_VFX_TUNING = Object.assign({}, DEFAULT_SKILL_TUNING.cross_slash);
  const VFX_BLEND_MODES = ['hybrid', 'source-over', 'screen', 'lighter'];

  const SKILL_ALIAS_MAP = {
    S01: 'cross_slash',
    S02: 'sonic_blade_wave',
    S03: 'cyclone_advance',
    S04: 'sword_rain_flurry',
    S05: 'aether_knight_waltz',
    S06: 'fan_blade_volley',
    S07: 'vanguard_wedge_charge',
    S08: 'zigzag_phantom_blitz',
    S09: 'hover_whirl_disc',
    S10: 'radial_starburst_pulse',
    // 兼容旧版 4 招 ID
    thrust: 'sword_rain_flurry',
    flame_dash: 'vanguard_wedge_charge',
    flameDashSlash: 'vanguard_wedge_charge',
    flameslash: 'vanguard_wedge_charge',
    whirlwind: 'cyclone_advance',
    blazingWhirlwind: 'cyclone_advance',
    starflame_cleave: 'aether_knight_waltz',
    starflameCleave: 'aether_knight_waltz',
    starflame: 'aether_knight_waltz',
  };

  function resolveNormSkillKey(rawKey, returnNullOnMiss) {
    if (typeof rawKey === 'string') {
      if (DEFAULT_SKILL_FEEL[rawKey]) return rawKey;
      if (SKILL_ALIAS_MAP[rawKey]) return SKILL_ALIAS_MAP[rawKey];
    }
    return returnNullOnMiss ? null : 'cross_slash';
  }

  // ── SOP v3.0 `S05 天翔连环破` AnimNotify 9 帧事件表（aether_0..4 原样保留 + aether_5 俯冲砸地触零 + aether_6 145ms 残心定势 + aether_7 半起提剑 + aether_8 柔和回正） ──
  const S05_V2_ANIM_NOTIFY_TABLE = [
    { frame: 'aether_0', holdMs: 150, dxStart: 0,   dxEnd: -8,  zStart: 0,  zEnd: 0,  shStart: 1.00, shEnd: 1.00, phase: 'windup', notifies: ['[T1]cel_kick(p=0.50,-dir,scale=0.45,a=0.50,f1)'] },
    { frame: 'aether_1', holdMs: 65,  dxStart: -8,  dxEnd: 26,  zStart: 0,  zEnd: 24, shStart: 1.00, shEnd: 0.80, phase: 'active', notifies: ['p1_uppercut(world,220ms)', '[T1]cel_kick(-dir,scale=0.72,a=0.64)', 'hit:uppercut(36ms)'] },
    { frame: 'aether_2', holdMs: 75,  dxStart: 26,  dxEnd: 54,  zStart: 24, zEnd: 42, shStart: 0.80, shEnd: 0.66, phase: 'active', notifies: ['p1_uppercut(F1-F2 peak)'] },
    { frame: 'aether_3', holdMs: 80,  dxStart: 54,  dxEnd: 76,  zStart: 42, zEnd: 44, shStart: 0.66, shEnd: 0.64, phase: 'active', notifies: ['p2_vertwheel(hero,310ms,+80ms overlap)', '[T2]cel_wind(p=0.10,scale=0.82,a=0.62,perspY=1.0)', 'hit:wheel_1(32ms)'] },
    { frame: 'aether_4', holdMs: 105, dxStart: 76,  dxEnd: 98,  zStart: 44, zEnd: 38, shStart: 0.64, shEnd: 0.69, phase: 'active', notifies: ['p2_vertwheel(F1-F3 peak)', 'hit:wheel_2(38ms)'] },
    { frame: 'aether_5', holdMs: 85,  dxStart: 98,  dxEnd: 132, zStart: 38, zEnd: 0,  shStart: 0.69, shEnd: 1.00, phase: 'active', notifies: ['p3_diveimpact(F0 tip-locked -> p=0.65 F1 world-impact)', '[T3独占]cel_dust(p=0.65,scale=1.12,a=0.98)', 'hit:dive_finisher(p=0.65,68ms crit)'] },
    { frame: 'aether_6', holdMs: 145, dxStart: 132, dxEnd: 152, zStart: 0,  zEnd: 0,  shStart: 1.00, shEnd: 1.00, phase: 'brake',  notifies: ['低伏剑插地残心定势(145ms稳吃P3 F2-F4与T3大尘环)'] },
    { frame: 'aether_7', holdMs: 80,  dxStart: 152, dxEnd: 164, zStart: 0,  zEnd: 0,  shStart: 1.00, shEnd: 1.00, phase: 'brake',  notifies: ['半起提剑微滑', '[T1]cel_kick(+dir镜像,scale=0.52,a=0.54,f1)'] },
    { frame: 'aether_8', holdMs: 75,  dxStart: 164, dxEnd: 168, zStart: 0,  zEnd: 0,  shStart: 1.00, shEnd: 1.00, phase: 'brake',  notifies: ['收剑柔和起身(860ms平滑衔接idle_calm_0)'] },
  ];

  function buildS05V2Schedule(feel) {
    const f = feel || DEFAULT_SKILL_FEEL.aether_knight_waltz;
    const windupMs = Math.max(0, Math.round(f.windupMs));
    const activeScale = Math.max(0.25, f.activeMs / 410);
    const trailScale = clamp(f.vfxTrailMs / 240, 0.35, 2.0);
    const dashScale = Math.max(0, f.dashDist) / 152;
    const brakeSlide = Math.max(0, f.brakeSlide);
    const hitstopScale = Math.max(0, f.atkHitstopMs) / 48;
    const landBurstOff = clamp(Math.round(f.blastDist * 0.44), 36, 72);

    const holds = [
      windupMs,                                   // aether_0: 150ms
      Math.max(20, Math.round(65 * activeScale)), // aether_1: 65ms
      Math.max(20, Math.round(75 * activeScale)), // aether_2: 75ms
      Math.max(20, Math.round(80 * activeScale)), // aether_3: 80ms
      Math.max(24, Math.round(105 * activeScale)),// aether_4: 105ms
      Math.max(24, Math.round(85 * activeScale)), // aether_5: 85ms (p=0.65 触地 Z=0 爆发)
      Math.max(36, Math.round(145 * activeScale)),// aether_6: 145ms (低伏残心定势)
      Math.max(24, Math.round(80 * activeScale)), // aether_7: 80ms (半起提剑)
      Math.max(24, Math.round(75 * activeScale)), // aether_8: 75ms (收剑回正 -> idle_calm_0)
    ];
    const tStart = [0];
    for (let i = 0; i < holds.length; i++) {
      tStart.push(tStart[i] + holds[i]);
    }
    const actionTotalMs = tStart[9]; // 基准 860ms 纯动作时长

    const p1StartMs = tStart[1];
    const p2StartMs = tStart[3];
    const p3StartMs = tStart[5];                  // 475ms (aether_5 p=0.00，F0 贴剑俯冲剑束)
    const p3ImpactStartMs = tStart[5] + Math.round(holds[5] * 0.65); // 530ms (aether_5 p=0.65 触地 Z=0，F1 爆裂 + T3 + 68ms 顿帧)
    const p3PostDurMs = Math.round(310 * trailScale); // 530..840ms，aether_6 残心吃 F2-F4，aether_7/8 吃 F5 散尽
    const p3EndActionMs = p3ImpactStartMs + p3PostDurMs;

    // SOP v3.5 分治规范：S05 属跨形态切高度三段招式，不硬拖半透明滞空残影，各段靠原图自带尾帧利落收束（保留独立受击星芒）
    const p1CoreDurMs = Math.round(220 * trailScale); // 150..370ms 原生四帧利落收束
    const p1RelayTailMs = 0;
    const p1DurMs = p1CoreDurMs;
    const p2CoreDurMs = Math.round(310 * trailScale); // 290..600ms 空中竖轮原生六帧利落收束（砸地时干净交棒给 P3，无半空残留脏影）
    const p2RelayTailMs = 0;
    const p2DurMs = p2CoreDurMs;

    const hitNotifies = [
      {
        label: 'uppercut',
        triggerAtMs: tStart[1] + holds[1] * 0.45,
        freezeMs: Math.round(36 * hitstopScale),
        offsetX: 46, rx: 88, ry: 46, dmg: 44, kb: 10, shake: 2.2, isCrit: false, useImpactPos: false,
      },
      {
        label: 'wheel_1',
        triggerAtMs: tStart[3] + holds[3] * 0.55,
        freezeMs: Math.round(32 * hitstopScale),
        offsetX: 34, rx: 98, ry: 54, dmg: 46, kb: 8, shake: 2.4, isCrit: false, useImpactPos: false,
      },
      {
        label: 'wheel_2',
        triggerAtMs: tStart[4] + holds[4] * 0.50,
        freezeMs: Math.round(38 * hitstopScale),
        offsetX: 40, rx: 102, ry: 56, dmg: 48, kb: 10, shake: 2.8, isCrit: false, useImpactPos: false,
      },
      {
        label: 'dive_finisher',
        triggerAtMs: p3ImpactStartMs,
        freezeMs: Math.round(68 * hitstopScale),
        offsetX: landBurstOff, rx: 138, ry: 72, dmg: 142, kb: 48, kbUseFull: true, shake: 6.0, isCrit: true, useImpactPos: true,
      },
    ];
    let totalHitstopMs = 0;
    for (let i = 0; i < hitNotifies.length; i++) totalHitstopMs += hitNotifies[i].freezeMs;

    const maxActionEnd = Math.max(actionTotalMs, p3EndActionMs);
    const totalMs = maxActionEnd + totalHitstopMs + 40;

    return {
      holds,
      tStart,
      actionTotalMs,
      hitNotifies,
      totalHitstopMs,
      windupMs,
      activeSpanMs: tStart[6] - tStart[1],
      brakeMs: tStart[9] - tStart[6],
      dashScale,
      brakeSlide,
      trailScale,
      landBurstOff,
      p1StartMs,
      p1CoreDurMs,
      p1RelayTailMs,
      p1DurMs,
      p2StartMs,
      p2CoreDurMs,
      p2RelayTailMs,
      p2DurMs,
      p3StartMs,
      p3ImpactStartMs,
      p3PostDurMs,
      p3EndActionMs,
      totalMs,
    };
  }

  function mapWallToActionS05V2(wallMs, hitNotifies) {
    let rem = Math.max(0, wallMs);
    for (let i = 0; i < hitNotifies.length; i++) {
      const h = hitNotifies[i];
      if (h.freezeMs <= 0) continue;
      if (rem > h.triggerAtMs) {
        if (rem <= h.triggerAtMs + h.freezeMs) {
          return {
            actionTimeMs: h.triggerAtMs,
            inSharedHitstop: true,
            hitstopLabel: h.label,
            hitstopRemainingMs: (h.triggerAtMs + h.freezeMs) - rem,
          };
        }
        rem -= h.freezeMs;
      }
    }
    return {
      actionTimeMs: rem,
      inSharedHitstop: false,
      hitstopLabel: '',
      hitstopRemainingMs: 0,
    };
  }

  function sampleS05V2Pose(actionMs, dir, clampCb, sched) {
    const t = sched.tStart;
    const h = sched.holds;
    const ds = sched.dashScale;
    const brake7 = sched.brakeSlide * 0.75; // 12px @ default 16px (aether_7)
    const brake8 = sched.brakeSlide - brake7; // 4px @ default 16px (aether_8)
    let rawDx = 0;
    let zLift = 0;
    let shadowScale = 1.0;
    let frameKey = 'aether_0';
    let phase = 'windup';
    let phaseProgress = 0;
    const afterimages = [];

    if (actionMs < t[1]) {
      const p = h[0] > 0 ? clamp(actionMs / h[0], 0, 1) : 1;
      rawDx = -8 * easeOutQuad(p) * ds;
      zLift = 0;
      shadowScale = 1.0;
      frameKey = 'aether_0';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[2]) {
      const p = clamp((actionMs - t[1]) / h[1], 0, 1);
      const eq = easeOutQuad(p);
      rawDx = (-8 + 34 * eq) * ds;
      zLift = 24 * eq;
      shadowScale = lerp(1.00, 0.80, eq);
      frameKey = 'aether_1';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[3]) {
      const p = clamp((actionMs - t[2]) / h[2], 0, 1);
      const ec = easeOutCubic(p);
      rawDx = (26 + 28 * easeOutQuad(p)) * ds;
      zLift = 24 + 18 * ec;
      shadowScale = lerp(0.80, 0.66, ec);
      frameKey = 'aether_2';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[4]) {
      const p = clamp((actionMs - t[3]) / h[3], 0, 1);
      rawDx = (54 + 22 * p) * ds;
      zLift = 42 + 2 * Math.sin(p * Math.PI * 0.5);
      shadowScale = lerp(0.66, 0.64, p);
      frameKey = 'aether_3';
      phase = 'active';
      phaseProgress = p;
      afterimages.push({ dx: dir * Math.max(0, rawDx - 16), dy: 0, zLift: zLift + 3, frameKey: 'aether_2', alpha: 0.28, tint: '#7fb5de' });
    } else if (actionMs < t[5]) {
      const p = clamp((actionMs - t[4]) / h[4], 0, 1);
      rawDx = (76 + 22 * p) * ds;
      zLift = 44 - 6 * p;
      shadowScale = lerp(0.64, 0.69, p);
      frameKey = 'aether_4';
      phase = 'active';
      phaseProgress = p;
      afterimages.push({ dx: dir * Math.max(0, rawDx - 18), dy: 0, zLift: zLift + 4, frameKey: 'aether_3', alpha: 0.30, tint: '#7fb5de' });
    } else if (actionMs < t[6]) {
      const p = clamp((actionMs - t[5]) / Math.max(1, h[5]), 0, 1);
      const diveSpan = Math.max(1, sched.p3ImpactStartMs - t[5]);
      const diveP = clamp((actionMs - t[5]) / diveSpan, 0, 1);
      const ei = diveP * diveP;
      rawDx = (98 + 34 * easeOutQuad(p)) * ds;
      zLift = 38 * (1 - ei);
      shadowScale = lerp(0.69, 1.00, ei);
      frameKey = 'aether_5';
      phase = 'active';
      phaseProgress = p;
      if (actionMs < sched.p3ImpactStartMs) {
        afterimages.push({ dx: dir * Math.max(0, rawDx - 16), dy: 0, zLift: zLift + 10, frameKey: 'aether_4', alpha: 0.28, tint: '#7fb5de' });
      }
    } else if (actionMs < t[7]) {
      const p = clamp((actionMs - t[6]) / Math.max(1, h[6]), 0, 1);
      rawDx = (132 + 20 * easeOutCubic(p)) * ds;
      zLift = 0;
      shadowScale = 1.00;
      frameKey = 'aether_6';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[8]) {
      const p = clamp((actionMs - t[7]) / Math.max(1, h[7]), 0, 1);
      rawDx = 152 * ds + brake7 * easeOutCubic(p);
      zLift = 0;
      shadowScale = 1.00;
      frameKey = 'aether_7';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[9]) {
      const p = clamp((actionMs - t[8]) / Math.max(1, h[8]), 0, 1);
      rawDx = 152 * ds + brake7 + brake8 * easeOutCubic(p);
      zLift = 0;
      shadowScale = 1.00;
      frameKey = 'aether_8';
      phase = 'brake';
      phaseProgress = p;
    } else {
      rawDx = 152 * ds + sched.brakeSlide;
      zLift = 0;
      shadowScale = 1.00;
      frameKey = 'idle_calm_0';
      phase = 'recover';
      phaseProgress = 1;
    }

    let signedDx = dir * rawDx;
    let outDy = 0;
    if (clampCb) {
      const cl = clampCb(signedDx, outDy);
      if (cl && typeof cl === 'object') {
        if (typeof cl.dx === 'number' && Number.isFinite(cl.dx)) signedDx = cl.dx;
        else if (typeof cl.x === 'number' && Number.isFinite(cl.x)) signedDx = cl.x;
        if (typeof cl.dy === 'number' && Number.isFinite(cl.dy)) outDy = cl.dy;
        else if (typeof cl.y === 'number' && Number.isFinite(cl.y)) outDy = cl.y;
      }
      for (let i = 0; i < afterimages.length; i++) {
        const ai = afterimages[i];
        const ac = clampCb(ai.dx, ai.dy);
        if (ac && typeof ac === 'object') {
          if (typeof ac.dx === 'number' && Number.isFinite(ac.dx)) ai.dx = ac.dx;
          else if (typeof ac.x === 'number' && Number.isFinite(ac.x)) ai.dx = ac.x;
          if (typeof ac.dy === 'number' && Number.isFinite(ac.dy)) ai.dy = ac.dy;
          else if (typeof ac.y === 'number' && Number.isFinite(ac.y)) ai.dy = ac.y;
        }
      }
    }

    return {
      dx: signedDx,
      dy: outDy,
      rawDx,
      zLift,
      shadowScale: Number(shadowScale.toFixed(3)),
      frameKey,
      phase,
      phaseProgress,
      afterimages,
    };
  }

  function evalS05V2State(wallMs, dir, originX, originY, clampCb, feel) {
    const sched = buildS05V2Schedule(feel);
    const timeMap = mapWallToActionS05V2(wallMs, sched.hitNotifies);
    const actMs = timeMap.actionTimeMs;
    const pose = sampleS05V2Pose(actMs, dir, clampCb, sched);
    const ox = typeof originX === 'number' ? originX : 0;
    const oy = typeof originY === 'number' ? originY : 0;
    const curX = ox + pose.dx;
    const curY = oy + pose.dy;

    // 关键锚点采样（全部经同一 clampCb，遇墙不穿墙不脱剑）
    const pTakeoff = sampleS05V2Pose(sched.tStart[1], dir, clampCb, sched);
    const pTakeoffMid = sampleS05V2Pose(sched.tStart[1] + sched.holds[1] * 0.72, dir, clampCb, sched);
    const pWheelStart = sampleS05V2Pose(sched.tStart[3] + sched.holds[3] * 0.10, dir, clampCb, sched);
    const pLand = sampleS05V2Pose(sched.p3ImpactStartMs, dir, clampCb, sched);
    const pBrake = sampleS05V2Pose(sched.tStart[7], dir, clampCb, sched);

    const landX = ox + pLand.dx;
    const landY = oy + pLand.dy;
    const impactX = landX + dir * sched.landBurstOff;
    const impactY = landY;

    const subVfxs = [];
    const activeSubVfxNames = [];
    const activeSubVfxKeys = [];

    // 1. 子特效 P1：挑空弯弧 (原生 220ms 四帧利落收束，零硬拖半透明残影)
    if (actMs >= sched.p1StartMs && actMs < sched.p1StartMs + sched.p1DurMs) {
      const u = clamp((actMs - sched.p1StartMs) / Math.max(1, sched.p1DurMs), 0, 0.9999);
      let frameIdx = 0;
      let overshoot = 1.0;
      let alpha = 1.0;
      if (u < 0.18) {
        frameIdx = 0;
        overshoot = 0.96;
      } else if (u < 0.50) {
        frameIdx = 1;
        overshoot = 1.03;
      } else if (u < 0.78) {
        frameIdx = 2;
        overshoot = 1.00;
        alpha = 0.92;
      } else {
        frameIdx = 3;
        overshoot = 0.98;
        alpha = Math.max(0.08, (1 - (u - 0.78) / 0.22) * 0.76);
      }
      subVfxs.push({
        key: 'p1_uppercut',
        bankKey: 's05v2_p1_uppercut',
        frameIdx,
        x: ox + pTakeoffMid.dx + dir * 34,
        y: oy + pTakeoffMid.dy - 76,
        baseW: 152,
        baseH: 126,
        overshoot,
        alpha,
        screenBoostCap: 0.22,
      });
      activeSubVfxKeys.push('p1_uppercut');
      activeSubVfxNames.push(frameIdx >= 3 ? 'P1 挑空弧(尾韵)' : 'P1 挑空弧');
    }

    // 2. 子特效 P2：空中竖轮 (原生 310ms 六帧利落收束，砸地瞬间干净交棒给 P3，杜绝半空滞留半透明残影)
    if (actMs >= sched.p2StartMs && actMs < sched.p2StartMs + sched.p2DurMs) {
      const u = clamp((actMs - sched.p2StartMs) / Math.max(1, sched.p2DurMs), 0, 0.9999);
      let frameIdx = 0;
      let overshoot = 1.0;
      let alpha = 1.0;
      if (u < 0.14) {
        frameIdx = 0;
        overshoot = 0.96;
      } else if (u < 0.36) {
        frameIdx = 1;
        overshoot = 1.05;
      } else if (u < 0.56) {
        frameIdx = 2;
        overshoot = 1.08;
      } else if (u < 0.72) {
        frameIdx = 3;
        overshoot = 1.05;
      } else if (u < 0.86) {
        frameIdx = 4;
        overshoot = 1.02;
        alpha = 0.84;
      } else {
        frameIdx = 5;
        overshoot = 1.00;
        alpha = Math.max(0.08, (1 - (u - 0.86) / 0.14) * 0.68);
      }
      subVfxs.push({
        key: 'p2_vertwheel',
        bankKey: 's05v2_p2_vertwheel',
        frameIdx,
        x: curX + dir * 4,
        y: curY - pose.zLift - 34,
        baseW: 198,
        baseH: 198,
        overshoot,
        alpha,
        screenBoostCap: 0.22,
      });
      activeSubVfxKeys.push('p2_vertwheel');
      activeSubVfxNames.push(frameIdx >= 4 ? 'P2 空中竖轮(甩散)' : 'P2 空中竖轮');
    }

    // 3. 子特效 P3：俯冲斜斩与着地十字爆 (F0 紧贴 aether_5 俯冲至 p=0.65 无缝对接 landBurstOff；p=0.65 切 F1 世界坐标爆裂，叠 P2 尾韵期 screenBoostCap=0.22 防叠白)
    if (actMs >= sched.p3StartMs && actMs < sched.p3EndActionMs) {
      if (actMs < sched.p3ImpactStartMs) {
        const diveP = clamp((actMs - sched.p3StartMs) / Math.max(1, sched.p3ImpactStartMs - sched.p3StartMs), 0, 1);
        subVfxs.push({
          key: 'p3_diveimpact',
          bankKey: 's05v2_p3_diveimpact',
          frameIdx: 0,
          x: curX + dir * (sched.landBurstOff + 6 * (1 - diveP)),
          y: curY + 2,
          baseW: 440,
          baseH: 294,
          overshoot: 0.96 + 0.06 * diveP,
          alpha: 1.0,
          screenBoostCap: 0.22,
        });
        activeSubVfxKeys.push('p3_diveimpact');
        activeSubVfxNames.push('P3 俯冲剑束');
      } else {
        const v = clamp((actMs - sched.p3ImpactStartMs) / Math.max(1, sched.p3PostDurMs), 0, 0.9999);
        let frameIdx = 1;
        let overshoot = 1.0;
        let alpha = 1.0;
        if (v < 0.22) {
          frameIdx = 1;
          overshoot = 1.16;
        } else if (v < 0.44) {
          frameIdx = 2;
          overshoot = 1.07;
        } else if (v < 0.64) {
          frameIdx = 3;
          overshoot = 1.00;
          alpha = 0.92;
        } else if (v < 0.82) {
          frameIdx = 4;
          overshoot = 1.00;
          alpha = 0.80;
        } else {
          frameIdx = 5;
          overshoot = 1.00;
          alpha = Math.max(0.08, (1 - (v - 0.82) / 0.18) * 0.70);
        }
        subVfxs.push({
          key: 'p3_diveimpact',
          bankKey: 's05v2_p3_diveimpact',
          frameIdx,
          x: impactX,
          y: impactY + 2,
          baseW: 472,
          baseH: 315,
          overshoot,
          alpha,
          screenBoostCap: 0.22,
        });
        activeSubVfxKeys.push('p3_diveimpact');
        activeSubVfxNames.push(frameIdx <= 2 ? 'P3 十字星爆' : 'P3 十字星爆(余波)');
      }
    }

    // 4. 三档能量-浓度-方向手绘硬边赛璐璐辅助地尘（SOP v3.0：T1 蹬尘/刹尘 + T2 空中通用风丝 + T3 aether_5 p=0.65 砸地独占 360° 大尘环，纯 source-over）
    const dustSpecs = [
      // aether_0 (frameP=0.50)：[T1] 后脚极轻定向蹬尘（sprayDir=-dir，不镜像）
      {
        id: 'crouch', bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 定向蹬尘',
        startMs: sched.tStart[0] + sched.holds[0] * 0.50, durMs: 210,
        x: ox - dir * 8, y: oy + 2, scale: 0.45, baseAlpha: 0.50, startFrame: 1, flipX: false, perspY: 1.0,
      },
      // aether_1 (frameP=0.00)：[T1] 起跳斜后向推尘（sprayDir=-dir，不镜像）
      {
        id: 'takeoff', bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 定向蹬尘',
        startMs: sched.tStart[1], durMs: 270,
        x: ox + pTakeoff.dx - dir * 4, y: oy + pTakeoff.dy + 2, scale: 0.72, baseAlpha: 0.64, startFrame: 0, flipX: false, perspY: 1.0,
      },
      // aether_3 (frameP=0.10)：[T2] 空中竖轮正下方全地形通用冷雾风丝（perspY=1.00，中空零绿叶，不遮缩淡脚影）
      {
        id: 'airwind', bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 通用风丝',
        startMs: sched.tStart[3] + sched.holds[3] * 0.10, durMs: 300,
        x: ox + pWheelStart.dx, y: oy + pWheelStart.dy + 2, scale: 0.82, baseAlpha: 0.62, startFrame: 0, flipX: false, perspY: 1.0,
      },
      // aether_5 (frameP=0.65)：[T3 独占] 全招唯一 360° 饱满着地大尘环（与 P3 F1 与 68ms 顿帧同刻爆开，aether_6 残心稳吃）
      {
        id: 'landing', bankKey: 'aux_cel_dust', tier: 'T3', label: 'T3 着地大尘环',
        startMs: sched.p3ImpactStartMs, durMs: Math.round(310 * sched.trailScale),
        x: landX + dir * (sched.landBurstOff - 4), y: landY + 2, scale: 1.12, baseAlpha: 0.98, startFrame: 0, flipX: false, perspY: 1.0,
      },
      // aether_7 (frameP=0.00)：[T1] 半起提剑微滑轻薄急刹尘（sprayDir=+dir，水平镜像 flipX=true）
      {
        id: 'brake', bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 急刹轻尘',
        startMs: sched.tStart[7], durMs: 155,
        x: ox + pBrake.dx + dir * 12, y: oy + pBrake.dy + 2, scale: 0.52, baseAlpha: 0.54, startFrame: 1, flipX: true, perspY: 1.0,
      },
    ];
    const celDusts = [];
    const seenDustLabels = {};
    for (let i = 0; i < dustSpecs.length; i++) {
      const ds = dustSpecs[i];
      if (actMs >= ds.startMs && actMs < ds.startMs + ds.durMs) {
        const bankSpec = S05_V2_ASSET_SPECS[ds.bankKey];
        const totalFrames = bankSpec ? bankSpec.frames : 4;
        const u = clamp((actMs - ds.startMs) / Math.max(1, ds.durMs), 0, 0.9999);
        const frameSpan = Math.max(1, totalFrames - ds.startFrame);
        const frameIdx = ds.startFrame + Math.min(frameSpan - 1, Math.floor(u * frameSpan));
        const endFade = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1.0;
        celDusts.push({
          id: ds.id,
          bankKey: ds.bankKey,
          tier: ds.tier,
          label: ds.label,
          frameIdx,
          x: ds.x,
          y: ds.y,
          scale: ds.scale,
          alpha: ds.baseAlpha * endFade,
          flipX: ds.flipX,
          perspY: typeof ds.perspY === 'number' ? ds.perspY : 1.0,
        });
        if (!seenDustLabels[ds.label]) {
          seenDustLabels[ds.label] = true;
          activeSubVfxKeys.push(ds.bankKey);
          activeSubVfxNames.push(ds.label);
        }
      }
    }

    return {
      sched,
      actionTimeMs: actMs,
      inSharedHitstop: timeMap.inSharedHitstop,
      hitstopLabel: timeMap.hitstopLabel,
      hitstopRemainingMs: timeMap.hitstopRemainingMs,
      dx: pose.dx,
      dy: pose.dy,
      rawDx: pose.rawDx,
      zLift: pose.zLift,
      shadowScale: pose.shadowScale,
      frameKey: pose.frameKey,
      phase: pose.phase,
      phaseProgress: pose.phaseProgress,
      afterimages: pose.afterimages,
      landX,
      landY,
      impactX,
      impactY,
      subVfxs,
      celDusts,
      activeSubVfxNames,
      activeSubVfxKeys,
    };
  }

  // ── SOP v3.1 `S01 十字迅斩` v3.1 AnimNotify 7 帧事件表（低位蓄势 ↙ → 逆袈裟上挑 ↗ → 高点 8 字折返 ↖ → 正袈裟重劈 ↘ → 130ms 身前低位顺向残心 → 半起身 → 回正 + 2 套原向子特效 P1<P2 + 剑气微前突 + 2 处同步顿帧 + 共享 T1 轻尘） ──
  const S01_V2_ANIM_NOTIFY_TABLE = [
    { frame: 'cross_0', holdMs: 70,  dxStart: 0,  dxEnd: -6, phase: 'windup', notifies: ['左腰低位蓄势(↙,严格零主刀光)', '[T1]cel_kick(p=0.45,-dir,scale=0.42,a=0.48,f1)'] },
    { frame: 'cross_1', holdMs: 65,  dxStart: -6, dxEnd: 24, phase: 'active', notifies: ['逆袈裟上挑(/,↗)', 'p1_rise(world,+0.43*surgeDist,185ms,同向↗)', '[T1]cel_kick(-dir,scale=0.64,a=0.62)', 'hit:cross_hit_1(p=0.45,30ms)'] },
    { frame: 'cross_2', holdMs: 60,  dxStart: 24, dxEnd: 40, phase: 'active', notifies: ['高点8字折返蓄势(↖)', 'p1_rise(F1-F2 peak 1.04x + surge)'] },
    { frame: 'cross_3', holdMs: 75,  dxStart: 40, dxEnd: 68, phase: 'active', notifies: ['正袈裟重劈(\\,↘)', 'p2_cross(p=0.00,world,+1.00*surgeDist,220ms,60ms overlap,同向↘)', 'hit:cross_hit_2(p=0.25,42ms crit)'] },
    { frame: 'cross_4', holdMs: 130, dxStart: 68, dxEnd: 78, phase: 'brake',  notifies: ['身前低位顺向残心定势(130ms稳吃P2 F2-F4余波)', '[T1]cel_kick(+dir镜像,scale=0.48,a=0.54,f1)'] },
    { frame: 'cross_5', holdMs: 75,  dxStart: 78, dxEnd: 81, phase: 'brake',  notifies: ['半起收势(P2 F5淡尽)'] },
    { frame: 'cross_6', holdMs: 65,  dxStart: 81, dxEnd: 82, phase: 'brake',  notifies: ['收剑柔和起身(540ms平滑衔接idle_calm_0)'] },
  ];

  function buildS01V2Schedule(feel) {
    const f = feel || DEFAULT_SKILL_FEEL.cross_slash;
    const windupMs = Math.max(0, Math.round(f.windupMs));
    const activeScale = Math.max(0.25, f.activeMs / 200);
    const trailScale = clamp(f.vfxTrailMs / 180, 0.35, 2.0);
    const dashScale = Math.max(0, f.dashDist) / 68;
    const brakeSlide = Math.max(0, f.brakeSlide);
    const hitstopScale = Math.max(0, f.atkHitstopMs) / 36;
    const surgeDist = clamp(typeof f.surgeDist === 'number' && Number.isFinite(f.surgeDist) ? Math.round(f.surgeDist) : 28, 0, 56);

    const holds = [
      windupMs,                                   // cross_0: 70ms
      Math.max(20, Math.round(65 * activeScale)), // cross_1: 65ms
      Math.max(20, Math.round(60 * activeScale)), // cross_2: 60ms
      Math.max(24, Math.round(75 * activeScale)), // cross_3: 75ms
      Math.max(36, Math.round(130 * activeScale)),// cross_4: 130ms (身前低位顺向残心定势)
      Math.max(24, Math.round(75 * activeScale)), // cross_5: 75ms (半起收势)
      Math.max(20, Math.round(65 * activeScale)), // cross_6: 65ms (柔和回正 -> idle_calm_0)
    ];
    const tStart = [0];
    for (let i = 0; i < holds.length; i++) tStart.push(tStart[i] + holds[i]);
    const actionTotalMs = tStart[7]; // 基准 540ms 纯动作

    const hitNotifies = [
      {
        label: 'cross_hit_1',
        triggerAtMs: tStart[1] + holds[1] * 0.45, // ~99.25ms (cross_1 p=0.45)
        freezeMs: Math.round(30 * hitstopScale),
        offsetX: 56, rx: 74, ry: 42, dmg: 28, kb: 8, shake: 1.8, isCrit: false,
      },
      {
        label: 'cross_hit_2',
        triggerAtMs: tStart[3] + holds[3] * 0.25, // ~213.75ms (cross_3 p=0.25)
        freezeMs: Math.round(42 * hitstopScale),
        offsetX: 74, rx: 94, ry: 48, dmg: 46, kb: 20, kbUseFull: true, shake: 3.2, isCrit: true,
      },
    ];
    let totalHitstopMs = 0;
    for (let i = 0; i < hitNotifies.length; i++) totalHitstopMs += hitNotifies[i].freezeMs;

    // SOP v3.5 分治规范：S01 属快节奏双拍交叉斩，恢复原生 185ms 干脆收段，不硬拖半透明延尾（保留独立受击星芒）
    const p1StartMs = tStart[1];
    const p2StartMs = tStart[3];
    const p1CoreDurMs = Math.round(185 * activeScale);
    const p1RelayTailMs = 0;
    const p1DurMs = p1CoreDurMs;
    const p2DurMs = Math.round(220 * trailScale);
    const p2EndActionMs = p2StartMs + p2DurMs;
    const maxActionEnd = Math.max(actionTotalMs, p2EndActionMs, p1StartMs + p1DurMs);
    const totalMs = maxActionEnd + totalHitstopMs + 35;

    return {
      holds, tStart, actionTotalMs, hitNotifies, totalHitstopMs,
      windupMs, activeSpanMs: tStart[4] - tStart[1], brakeMs: tStart[7] - tStart[4],
      dashScale, brakeSlide, trailScale, surgeDist,
      p1SurgePx: Math.round(surgeDist * 0.43),
      p2SurgePx: surgeDist,
      p1StartMs, p1CoreDurMs, p1RelayTailMs, p1DurMs, p2StartMs, p2DurMs, p2EndActionMs, totalMs,
    };
  }

  function sampleS01V2Pose(actionMs, dir, clampCb, sched) {
    const t = sched.tStart;
    const h = sched.holds;
    const ds = sched.dashScale;
    const brake1 = sched.brakeSlide * (10 / 14); // 10px @ default 14px (cross_4)
    const brake2 = sched.brakeSlide * (3 / 14);  //  3px @ default 14px (cross_5)
    const brake3 = sched.brakeSlide - brake1 - brake2; // 1px @ default 14px (cross_6)
    let rawDx = 0;
    let frameKey = 'cross_0';
    let phase = 'windup';
    let phaseProgress = 0;

    if (actionMs < t[1]) {
      const p = h[0] > 0 ? clamp(actionMs / h[0], 0, 1) : 1;
      rawDx = -6 * easeOutQuad(p) * ds;
      frameKey = 'cross_0';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[2]) {
      const p = clamp((actionMs - t[1]) / Math.max(1, h[1]), 0, 1);
      rawDx = (-6 + 30 * easeOutQuad(p)) * ds;
      frameKey = 'cross_1';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[3]) {
      const p = clamp((actionMs - t[2]) / Math.max(1, h[2]), 0, 1);
      rawDx = (24 + 16 * easeOutQuad(p)) * ds;
      frameKey = 'cross_2';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[4]) {
      const p = clamp((actionMs - t[3]) / Math.max(1, h[3]), 0, 1);
      rawDx = (40 + 28 * easeOutCubic(p)) * ds;
      frameKey = 'cross_3';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[5]) {
      const p = clamp((actionMs - t[4]) / Math.max(1, h[4]), 0, 1);
      rawDx = 68 * ds + brake1 * easeOutCubic(p);
      frameKey = 'cross_4';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[6]) {
      const p = clamp((actionMs - t[5]) / Math.max(1, h[5]), 0, 1);
      rawDx = 68 * ds + brake1 + brake2 * easeOutCubic(p);
      frameKey = 'cross_5';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[7]) {
      const p = clamp((actionMs - t[6]) / Math.max(1, h[6]), 0, 1);
      rawDx = 68 * ds + brake1 + brake2 + brake3 * easeOutCubic(p);
      frameKey = 'cross_6';
      phase = 'brake';
      phaseProgress = p;
    } else {
      // 540ms 纯动作收招完毕后平滑承接 idle_calm_0
      rawDx = 68 * ds + sched.brakeSlide;
      frameKey = 'idle_calm_0';
      phase = 'recover';
      phaseProgress = 1;
    }

    let signedDx = dir * rawDx;
    let outDy = 0;
    if (clampCb) {
      const cl = clampCb(signedDx, outDy);
      if (cl && typeof cl === 'object') {
        if (typeof cl.dx === 'number' && Number.isFinite(cl.dx)) signedDx = cl.dx;
        else if (typeof cl.x === 'number' && Number.isFinite(cl.x)) signedDx = cl.x;
        if (typeof cl.dy === 'number' && Number.isFinite(cl.dy)) outDy = cl.dy;
        else if (typeof cl.y === 'number' && Number.isFinite(cl.y)) outDy = cl.y;
      }
    }
    return { dx: signedDx, dy: outDy, rawDx, zLift: 0, shadowScale: 1.0, frameKey, phase, phaseProgress, afterimages: [] };
  }

  function evalS01V2State(wallMs, dir, originX, originY, clampCb, feel) {
    const sched = buildS01V2Schedule(feel);
    const timeMap = mapWallToActionS05V2(wallMs, sched.hitNotifies);
    const actMs = timeMap.actionTimeMs;
    const pose = sampleS01V2Pose(actMs, dir, clampCb, sched);
    const ox = typeof originX === 'number' ? originX : 0;
    const oy = typeof originY === 'number' ? originY : 0;

    const pRise = sampleS01V2Pose(sched.tStart[1] + sched.holds[1] * 0.65, dir, clampCb, sched);
    const pTakeoff = sampleS01V2Pose(sched.tStart[1], dir, clampCb, sched);
    const pCross = sampleS01V2Pose(sched.tStart[3] + sched.holds[3] * 0.25, dir, clampCb, sched);
    const pBrake = sampleS01V2Pose(sched.tStart[4], dir, clampCb, sched);

    const subVfxs = [];
    const activeSubVfxNames = [];
    const activeSubVfxKeys = [];
    let liveSurgePx = 0;

    // P1：首拍逆袈裟上挑弧 (原生 185ms 四帧利落收束，零硬拖半透明残影)
    if (actMs >= sched.p1StartMs && actMs < sched.p1StartMs + sched.p1DurMs) {
      const u = clamp((actMs - sched.p1StartMs) / Math.max(1, sched.p1DurMs), 0, 0.9999);
      const surgeP1 = sched.p1SurgePx * easeOutCubic(u);
      liveSurgePx = Math.round(surgeP1);
      let frameIdx = 0;
      let overshoot = 1.0;
      let alpha = 1.0;
      if (u < 0.14) { frameIdx = 0; overshoot = 0.96; }
      else if (u < 0.52) { frameIdx = 1; overshoot = 1.04; }
      else if (u < 0.76) { frameIdx = 2; overshoot = 1.00; alpha = 0.90; }
      else { frameIdx = 3; overshoot = 0.98; alpha = Math.max(0.08, (1 - (u - 0.76) / 0.24) * 0.78); }
      subVfxs.push({
        key: 's01_p1_rise',
        bankKey: 's01v2_p1_rise',
        frameIdx,
        x: ox + pRise.dx + dir * (20 + surgeP1),
        y: oy + pRise.dy - 38,
        baseW: 152,
        baseH: 87,
        overshoot,
        alpha,
        screenBoostCap: 0.22,
      });
      activeSubVfxKeys.push('s01_p1_rise');
      activeSubVfxNames.push(frameIdx >= 3 ? 'P1 上挑弧(尾韵)' : 'P1 上挑弧');
    }

    // P2：二拍正袈裟立体交叉终斩 (严守原图 scaleX=+1, scaleY=+1, ↘ 同向；screenBoostCap=0.22 防叠白)
    if (actMs >= sched.p2StartMs && actMs < sched.p2StartMs + sched.p2DurMs) {
      const u = clamp((actMs - sched.p2StartMs) / Math.max(1, sched.p2DurMs), 0, 0.9999);
      const surgeP2 = sched.p2SurgePx * easeOutCubic(u);
      liveSurgePx = Math.round(surgeP2);
      let frameIdx = 0;
      let overshoot = 1.0;
      let alpha = 1.0;
      if (u < 0.14) { frameIdx = 0; overshoot = 0.96; }
      else if (u < 0.36) { frameIdx = 1; overshoot = 1.12; }
      else if (u < 0.54) { frameIdx = 2; overshoot = 1.08; }
      else if (u < 0.70) { frameIdx = 3; overshoot = 1.03; alpha = 0.94; }
      else if (u < 0.86) { frameIdx = 4; overshoot = 1.00; alpha = 0.82; }
      else { frameIdx = 5; overshoot = 0.98; alpha = Math.max(0.08, (1 - (u - 0.86) / 0.14) * 0.72); }
      subVfxs.push({
        key: 's01_p2_cross',
        bankKey: 's01v2_p2_cross',
        frameIdx,
        x: ox + pCross.dx + dir * (44 + surgeP2),
        y: oy + pCross.dy - 26,
        baseW: 218,
        baseH: 125,
        overshoot,
        alpha,
        screenBoostCap: 0.22,
      });
      activeSubVfxKeys.push('s01_p2_cross');
      activeSubVfxNames.push(frameIdx <= 2 ? 'P2 重劈终斩' : 'P2 重劈终斩(余波)');
    }

    // 仅调用共享 T1 定向轻尘（初阶快斩严禁 T2/T3 大尘环与程序渐变）
    const dustSpecs = [
      { id: 's01_crouch',  bankKey: 'aux_cel_kick', label: 'T1 定向轻尘', startMs: sched.tStart[0] + sched.holds[0] * 0.45, durMs: 180, x: ox - dir * 8, y: oy + 2, scale: 0.42, baseAlpha: 0.48, startFrame: 1, flipX: false },
      { id: 's01_takeoff', bankKey: 'aux_cel_kick', label: 'T1 定向轻尘', startMs: sched.tStart[1], durMs: 220, x: ox + pTakeoff.dx - dir * 6, y: oy + pTakeoff.dy + 2, scale: 0.64, baseAlpha: 0.62, startFrame: 0, flipX: false },
      { id: 's01_brake',   bankKey: 'aux_cel_kick', label: 'T1 急刹轻尘', startMs: sched.tStart[4], durMs: 210, x: ox + pBrake.dx + dir * 12, y: oy + pBrake.dy + 2, scale: 0.48, baseAlpha: 0.54, startFrame: 1, flipX: true },
    ];
    const celDusts = [];
    const seenLabels = {};
    for (let i = 0; i < dustSpecs.length; i++) {
      const ds = dustSpecs[i];
      if (actMs >= ds.startMs && actMs < ds.startMs + ds.durMs) {
        const bankSpec = SOP_V2_ASSET_SPECS[ds.bankKey];
        const totalFrames = bankSpec ? bankSpec.frames : 4;
        const u = clamp((actMs - ds.startMs) / Math.max(1, ds.durMs), 0, 0.9999);
        const frameSpan = Math.max(1, totalFrames - ds.startFrame);
        const frameIdx = ds.startFrame + Math.min(frameSpan - 1, Math.floor(u * frameSpan));
        const endFade = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1.0;
        celDusts.push({
          id: ds.id, bankKey: ds.bankKey, tier: 'T1', label: ds.label,
          frameIdx, x: ds.x, y: ds.y, scale: ds.scale, alpha: ds.baseAlpha * endFade, flipX: ds.flipX,
        });
        if (!seenLabels[ds.label]) {
          seenLabels[ds.label] = true;
          activeSubVfxKeys.push(ds.bankKey);
          activeSubVfxNames.push(ds.label);
        }
      }
    }

    return {
      sched,
      actionTimeMs: actMs,
      inSharedHitstop: timeMap.inSharedHitstop,
      hitstopLabel: timeMap.hitstopLabel,
      hitstopRemainingMs: timeMap.hitstopRemainingMs,
      dx: pose.dx, dy: pose.dy, rawDx: pose.rawDx, zLift: 0, shadowScale: 1.0,
      frameKey: pose.frameKey, phase: pose.phase, phaseProgress: pose.phaseProgress,
      afterimages: [],
      surgePx: liveSurgePx,
      subVfxs, celDusts, activeSubVfxNames, activeSubVfxKeys,
    };
  }

  // ── SOP v3.0 `S02 真空裂风波` v3.0 AnimNotify 7 帧事件表（右手非持剑侧→持剑侧顺时针外挥 hero_v2_wave_0..6 + 130ms 单手后展残心定势 + 保持 scaleY=+1 同向 P1-H < P2-H 38°斜横单弯月 + 腰高悬空压影 + 分级顿帧 + T1/T2 赛璐璐地尘） ──
  const S02_V2_ANIM_NOTIFY_TABLE = [
    { frame: 'wave_0', holdMs: 70,  dxStart: 0,   dxEnd: -4,  phase: 'windup', notifies: ['向非持剑侧收剑起势(严格零主刀光)'] },
    { frame: 'wave_1', holdMs: 80,  dxStart: -4,  dxEnd: -10, phase: 'windup', notifies: ['非持剑侧深蹲蓄满', '[T1]cel_kick(p=0.50,-dir,scale=0.44,a=0.48,f1)'] },
    { frame: 'wave_2', holdMs: 55,  dxStart: -10, dxEnd: 26,  phase: 'active', notifies: ['[T1]cel_kick(-dir,scale=0.68,a=0.62)', 'p1_launch(p=0.05,scaleY=+1,world,+8px,210ms)'] },
    { frame: 'wave_3', holdMs: 95,  dxStart: 26,  dxEnd: 74,  phase: 'active', notifies: ['持剑侧大弧外展释波', 'p2_wave(p=0.00,dy=-26,cruise F1-F3,215px)', '[T2]cel_wind(waveX-28,perspY=0.60)', 'hit:sonic_hit_1(36ms hero_and_proj)'] },
    { frame: 'wave_4', holdMs: 130, dxStart: 74,  dxEnd: 90,  phase: 'brake',  notifies: ['持剑侧单手后展残心定势(130ms稳吃P1尾韵)', '[T1]cel_kick(+dir镜像,scale=0.50,a=0.54)', 'hit:sonic_hit_2(26ms proj_only)'] },
    { frame: 'wave_5', holdMs: 75,  dxStart: 90,  dxEnd: 93,  phase: 'brake',  notifies: ['半起收势微滑'] },
    { frame: 'wave_6', holdMs: 70,  dxStart: 93,  dxEnd: 94,  phase: 'brake',  notifies: ['hit:sonic_hit_3(30ms proj_only)', 'p2_wave(82-100% F4-F5 decay)', '575ms 平滑衔接 idle_calm_0'] },
  ];

  function buildS02V2Schedule(feel) {
    const f = feel || DEFAULT_SKILL_FEEL.sonic_blade_wave;
    const windupMs = Math.max(0, Math.round(f.windupMs));
    const windupScale = windupMs / 150;
    const activeScale = Math.max(0.25, f.activeMs / 150);
    const trailScale = clamp(f.vfxTrailMs / 190, 0.35, 2.0);
    const dashScale = Math.max(0, f.dashDist) / 84;
    const brakeSlide = Math.max(0, f.brakeSlide);
    const hitstopScale = Math.max(0, f.atkHitstopMs) / 36;
    const blastDist = clamp(Math.round(f.blastDist), 80, 300);

    const w0Hold = windupMs > 0 ? Math.max(16, Math.round(70 * windupScale)) : 0;
    const w1Hold = Math.max(0, windupMs - w0Hold);
    const holds = [
      w0Hold,                                     // wave_0: 70ms
      w1Hold,                                     // wave_1: 80ms
      Math.max(20, Math.round(55 * activeScale)), // wave_2: 55ms
      Math.max(32, Math.round(95 * activeScale)), // wave_3: 95ms
      Math.max(36, Math.round(130 * activeScale)),// wave_4: 130ms (单手后展残心定势)
      Math.max(24, Math.round(75 * activeScale)), // wave_5: 75ms (半起收势)
      Math.max(24, Math.round(70 * activeScale)), // wave_6: 70ms (柔和回正 -> idle_calm_0)
    ];
    const tStart = [0];
    for (let i = 0; i < holds.length; i++) tStart.push(tStart[i] + holds[i]);
    const actionTotalMs = tStart[7]; // 基准 575ms 纯动作

    // SOP v3.5 S02 纯单波由小扩散：完全移除独立弯月 P1，避免出现“先大 P1 消失再弹出小 P2”的两道剑气割裂感！
    // 直接由唯一一道 P2-H 从 wave_2 挥剑出锋处（~165ms）以 0.42x 紧凑小波连续加速扩散至 1.24x/1.34x！
    const p1StartMs = tStart[2] + Math.round(holds[2] * 0.05);
    const p1CoreDurMs = 0;
    const p1RelayTailMs = 0;
    const p1DurMs = 0;
    const p2StartMs = tStart[2] + Math.round(holds[2] * 0.25); // ~165ms (wave_2 挥剑起锋即单一小波连续出锋)
    // 巡航段 + 末端 F4-F5 拉丝消散，按 blastDist 适配巡航时长（基准 484 + 106 = 590ms，82% 切入 F4-F5）
    const rangeRatio = clamp(blastDist / 215, 0.55, 1.55);
    const p2CruiseDurMs = Math.round(484 * rangeRatio);
    const p2EndDurMs = Math.round(106 * trailScale);
    const p2DurMs = p2CruiseDurMs + p2EndDurMs; // 基准 590ms
    const p2EndActionMs = p2StartMs + p2DurMs;

    // 分级 Shared Hitstop：hit_1 (36ms) 同步冻结主角与投射物；hit_2/3 (26/30ms) 仅冻结投射物推进与靶怪，不阻碍收剑主角！
    const hitNotifies = [
      {
        label: 'sonic_hit_1',
        scope: 'hero_and_proj',
        triggerAtMs: tStart[3] + holds[3] * 0.15, // ~219ms
        freezeMs: Math.round(36 * hitstopScale),
        rx: 66, ry: 46, dmg: 46, kb: 18, shake: 2.6, isCrit: false,
      },
      {
        label: 'sonic_hit_2',
        scope: 'proj_only',
        triggerAtMs: p2StartMs + Math.round(p2DurMs * 0.305), // ~385ms
        freezeMs: Math.round(26 * hitstopScale),
        rx: 66, ry: 46, dmg: 48, kb: 22, shake: 2.4, isCrit: false,
      },
      {
        label: 'sonic_hit_3',
        scope: 'proj_only',
        triggerAtMs: p2StartMs + Math.round(p2DurMs * 0.576), // ~545ms
        freezeMs: Math.round(30 * hitstopScale),
        rx: 70, ry: 50, dmg: 52, kb: 28, kbUseFull: true, shake: 3.0, isCrit: true,
      },
    ];
    const heroHitNotifies = [hitNotifies[0]];
    const totalHeroHitstopMs = hitNotifies[0].freezeMs;
    const totalProjHitstopMs = hitNotifies[0].freezeMs + hitNotifies[1].freezeMs + hitNotifies[2].freezeMs;
    const totalMs = Math.max(actionTotalMs + totalHeroHitstopMs, p2EndActionMs + totalProjHitstopMs) + 40;

    return {
      holds, tStart, actionTotalMs,
      hitNotifies, heroHitNotifies, totalHeroHitstopMs, totalProjHitstopMs,
      windupMs, activeSpanMs: tStart[4] - tStart[2], brakeMs: tStart[7] - tStart[4],
      dashScale, brakeSlide, trailScale, blastDist,
      p1StartMs, p1CoreDurMs, p1RelayTailMs, p1DurMs, p2StartMs, p2DurMs, p2CruiseDurMs, p2EndDurMs, p2EndActionMs,
      totalMs,
    };
  }

  function sampleS02V2Pose(actionMs, dir, clampCb, sched) {
    const t = sched.tStart;
    const h = sched.holds;
    const ds = sched.dashScale;
    const brake1 = sched.brakeSlide * 0.80; // 16px @ default 20px (wave_4)
    const brake2 = sched.brakeSlide * 0.15; //  3px @ default 20px (wave_5)
    const brake3 = sched.brakeSlide - brake1 - brake2; // 1px @ default 20px (wave_6)
    let rawDx = 0;
    let frameKey = 'wave_0';
    let phase = 'windup';
    let phaseProgress = 0;

    if (actionMs < t[1]) {
      const p = h[0] > 0 ? clamp(actionMs / h[0], 0, 1) : 1;
      rawDx = -4 * easeOutQuad(p) * ds;
      frameKey = 'wave_0';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[2]) {
      const p = h[1] > 0 ? clamp((actionMs - t[1]) / h[1], 0, 1) : 1;
      rawDx = (-4 - 6 * easeOutQuad(p)) * ds;
      frameKey = 'wave_1';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[3]) {
      const p = clamp((actionMs - t[2]) / Math.max(1, h[2]), 0, 1);
      rawDx = (-10 + 36 * easeOutQuad(p)) * ds;
      frameKey = 'wave_2';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[4]) {
      const p = clamp((actionMs - t[3]) / Math.max(1, h[3]), 0, 1);
      rawDx = (26 + 48 * easeOutCubic(p)) * ds;
      frameKey = 'wave_3';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[5]) {
      const p = clamp((actionMs - t[4]) / Math.max(1, h[4]), 0, 1);
      rawDx = 74 * ds + brake1 * easeOutCubic(p);
      frameKey = 'wave_4';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[6]) {
      const p = clamp((actionMs - t[5]) / Math.max(1, h[5]), 0, 1);
      rawDx = 74 * ds + brake1 + brake2 * easeOutCubic(p);
      frameKey = 'wave_5';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[7]) {
      const p = clamp((actionMs - t[6]) / Math.max(1, h[6]), 0, 1);
      rawDx = 74 * ds + brake1 + brake2 + brake3 * easeOutCubic(p);
      frameKey = 'wave_6';
      phase = 'brake';
      phaseProgress = p;
    } else {
      // 575ms 纯动作收招完毕后直接平稳承接 idle_calm_0（绝不回落至旧 combo_4 拼帧）
      rawDx = 74 * ds + sched.brakeSlide;
      frameKey = 'idle_calm_0';
      phase = 'recover';
      phaseProgress = 1;
    }

    let signedDx = dir * rawDx;
    let outDy = 0;
    if (clampCb) {
      const cl = clampCb(signedDx, outDy);
      if (cl && typeof cl === 'object') {
        if (typeof cl.dx === 'number' && Number.isFinite(cl.dx)) signedDx = cl.dx;
        else if (typeof cl.x === 'number' && Number.isFinite(cl.x)) signedDx = cl.x;
        if (typeof cl.dy === 'number' && Number.isFinite(cl.dy)) outDy = cl.dy;
        else if (typeof cl.y === 'number' && Number.isFinite(cl.y)) outDy = cl.y;
      }
    }
    return { dx: signedDx, dy: outDy, rawDx, zLift: 0, shadowScale: 1.0, frameKey, phase, phaseProgress, afterimages: [] };
  }

  function evalS02V2State(wallMs, dir, originX, originY, clampCb, feel) {
    const sched = buildS02V2Schedule(feel);
    // 分离两条时间线：hero 只受 hit_1 (hero_and_proj) 冻结；投射物 P2 受 hit_1 + hit_2 + hit_3 冻结！
    const heroMap = mapWallToActionS05V2(wallMs, sched.heroHitNotifies);
    const projMap = mapWallToActionS05V2(wallMs, sched.hitNotifies);
    const heroActMs = heroMap.actionTimeMs;
    const projActMs = projMap.actionTimeMs;

    const pose = sampleS02V2Pose(heroActMs, dir, clampCb, sched);
    const ox = typeof originX === 'number' ? originX : 0;
    const oy = typeof originY === 'number' ? originY : 0;

    const pCrouch = sampleS02V2Pose(sched.tStart[1] + sched.holds[1] * 0.50, dir, clampCb, sched);
    const pTakeoff = sampleS02V2Pose(sched.tStart[2], dir, clampCb, sched);
    const pLaunch = sampleS02V2Pose(sched.p2StartMs, dir, clampCb, sched);
    const pBrake = sampleS02V2Pose(sched.tStart[4], dir, clampCb, sched);

    const launchWorldX = ox + pLaunch.dx + dir * 32;
    const waveGroundY = oy + pLaunch.dy;
    const launchWorldY = waveGroundY - 26; // SOP v3.0 S02：腰胸高度 dy = -26 px 水平平飞

    const subVfxs = [];
    const activeSubVfxNames = [];
    const activeSubVfxKeys = [];
    let liveSurgePx = 0;
    let waveX = launchWorldX;
    let waveY = launchWorldY;
    const wavePosAt = (frac) => launchWorldX + dir * ((sched.blastDist + 24) * easeOutQuad(clamp(frac, 0, 1)));

    let waveShadow = null;

    // P2-H：唯一一道 38° 斜横平飞弯月剑气（连续匀滑由小扩散：F0 原图外接框较 F1 偏小 0.70x，乘 1.44 归一化补偿消除 F0->F1 瞬时突变，再沿单一连续线性曲线 0.55x->1.22x->1.32x 平滑扩散，全程严格零第二道剑气）
    if (projActMs >= sched.p2StartMs && projActMs < sched.p2EndActionMs) {
      const localP = clamp((projActMs - sched.p2StartMs) / Math.max(1, sched.p2DurMs), 0, 0.9999);
      const travel = (sched.blastDist + 24) * easeOutQuad(localP);
      waveX = launchWorldX + dir * travel;
      waveY = launchWorldY;

      let frameIdx = 0;
      let targetScale = 1.0;
      let scaleCurve = 1.0;
      let alpha = 1.0;
      let shadowFadeIn = 1.0;
      let label = 'P2 唯一单波匀滑扩散(F1-F3)';
      if (localP < 0.14) {
        const startU = localP / 0.14;
        frameIdx = 0;
        targetScale = lerp(0.55, 0.664, startU);
        // F0 原图实像素为 180x91 vs F1-F3 为 244x137（均值比 0.70），乘 1.44 补偿实现 F0->F1 像素级无缝衔接！
        scaleCurve = targetScale * 1.44;
        shadowFadeIn = easeOutQuad(startU);
        label = 'P2 贴剑小波起锋(F0)';
      } else if (localP < 0.82) {
        const cruiseP = (localP - 0.14) / 0.68;
        const loopStep = Math.floor((projActMs - sched.p2StartMs) / 62) % 3;
        frameIdx = 1 + loopStep; // 巡航稳定循环 F1 -> F2 -> F3
        targetScale = lerp(0.664, 1.22, cruiseP); // 单调匀速平滑扩散，彻底消除 f26->f34 突变感
        scaleCurve = targetScale;
      } else {
        const endP = (localP - 0.82) / 0.18;
        frameIdx = endP < 0.52 ? 4 : 5;
        targetScale = lerp(1.22, 1.32, endP);
        scaleCurve = targetScale;
        alpha = endP < 0.52 ? lerp(0.92, 0.50, endP / 0.52) : lerp(0.50, 0.00, (endP - 0.52) / 0.48);
        label = 'P2 末端扩散淡隐(F4-F5)';
      }
      subVfxs.push({
        key: 's02_p2_wave',
        bankKey: 's02v2_p2_wave',
        frameIdx,
        x: waveX,
        y: waveY,
        baseW: 352,
        baseH: 201,
        overshoot: scaleCurve,
        alpha,
        screenBoostCap: 0.22,
      });
      // SOP v2.7 腰高悬空平飞正下方单枚 #2E4C72 38° 椭圆接触压影（按统一 targetScale 连续放大，零突变）
      waveShadow = {
        cx: waveX - dir * 2,
        cy: waveGroundY + 6,
        rx: 46 * targetScale,
        ry: 16 * targetScale,
        alpha: 0.17 * shadowFadeIn * alpha,
      };
      activeSubVfxKeys.push('s02_p2_wave');
      activeSubVfxNames.push(label);
    }

    // 共享 T1 轻尘（wave_1 蓄力轻蹬 / wave_2 跨步推尘 / wave_4 前靴急刹）+ T2 全地形通用风丝（波后正下方地面 waveX - dir*28 沿 -X 拂起，perspY=0.60 贴合 38° 地面，零绿叶/零 T3）
    const dustSpecs = [
      { id: 's02_crouch',  bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 定向轻尘', useProjClock: false, startMs: sched.tStart[1] + sched.holds[1] * 0.50, durMs: 190, x: ox + pCrouch.dx - dir * 8, y: oy + pCrouch.dy + 2, scale: 0.44, baseAlpha: 0.48, startFrame: 1, flipX: false, perspY: 1.0 },
      { id: 's02_launch',  bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 定向轻尘', useProjClock: false, startMs: sched.tStart[2], durMs: 240, x: ox + pTakeoff.dx - dir * 6, y: oy + pTakeoff.dy + 2, scale: 0.68, baseAlpha: 0.62, startFrame: 0, flipX: false, perspY: 1.0 },
      { id: 's02_brake',   bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 急刹轻尘', useProjClock: false, startMs: sched.tStart[4], durMs: 220, x: ox + pBrake.dx + dir * 12, y: oy + pBrake.dy + 2, scale: 0.50, baseAlpha: 0.54, startFrame: 1, flipX: true, perspY: 1.0 },
      { id: 's02_wind_1',  bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 通用风丝', useProjClock: true,  startMs: sched.p2StartMs + Math.round(sched.p2DurMs * 0.16), durMs: 260, x: wavePosAt(0.16) - dir * 28, y: waveGroundY + 2, scale: 0.62, baseAlpha: 0.60, startFrame: 0, flipX: false, perspY: 0.60 },
      { id: 's02_wind_2',  bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 通用风丝', useProjClock: true,  startMs: sched.p2StartMs + Math.round(sched.p2DurMs * 0.45), durMs: 260, x: wavePosAt(0.45) - dir * 28, y: waveGroundY + 2, scale: 0.68, baseAlpha: 0.65, startFrame: 0, flipX: true, perspY: 0.60 },
      { id: 's02_wind_3',  bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 通用风丝', useProjClock: true,  startMs: sched.p2StartMs + Math.round(sched.p2DurMs * 0.74), durMs: 260, x: wavePosAt(0.74) - dir * 28, y: waveGroundY + 2, scale: 0.64, baseAlpha: 0.60, startFrame: 0, flipX: false, perspY: 0.60 },
    ];
    const celDusts = [];
    const seenLabels = {};
    for (let i = 0; i < dustSpecs.length; i++) {
      const ds = dustSpecs[i];
      const clk = ds.useProjClock ? projActMs : heroActMs;
      if (clk >= ds.startMs && clk < ds.startMs + ds.durMs) {
        const bankSpec = SOP_V2_ASSET_SPECS[ds.bankKey];
        const totalFrames = bankSpec ? bankSpec.frames : 4;
        const u = clamp((clk - ds.startMs) / Math.max(1, ds.durMs), 0, 0.9999);
        const frameSpan = Math.max(1, totalFrames - ds.startFrame);
        const frameIdx = ds.startFrame + Math.min(frameSpan - 1, Math.floor(u * frameSpan));
        const endFade = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1.0;
        // T2 波底风丝随时间沿 -X 向后轻飘，顺应空气动力学流向
        const driftX = ds.tier === 'T2' ? (-dir * 14 * u) : 0;
        celDusts.push({
          id: ds.id, bankKey: ds.bankKey, tier: ds.tier, label: ds.label,
          frameIdx, x: ds.x + driftX, y: ds.y, scale: ds.scale, alpha: ds.baseAlpha * endFade, flipX: ds.flipX,
          perspY: typeof ds.perspY === 'number' ? ds.perspY : 1.0,
        });
        if (!seenLabels[ds.label]) {
          seenLabels[ds.label] = true;
          activeSubVfxKeys.push(ds.bankKey);
          activeSubVfxNames.push(ds.label);
        }
      }
    }

    const inAnyHitstop = projMap.inSharedHitstop;
    const isHeroFrozen = heroMap.inSharedHitstop;
    const hitstopScope = isHeroFrozen ? 'hero_and_proj' : (inAnyHitstop ? 'proj_only' : '');

    return {
      sched,
      actionTimeMs: heroActMs,
      projActionTimeMs: projActMs,
      inSharedHitstop: inAnyHitstop,
      hitstopLabel: projMap.hitstopLabel,
      hitstopRemainingMs: projMap.hitstopRemainingMs,
      hitstopScope,
      combatTimeScale: isHeroFrozen ? 0 : 1,
      projTimeScale: inAnyHitstop ? 0 : 1,
      dx: pose.dx, dy: pose.dy, rawDx: pose.rawDx, zLift: 0, shadowScale: 1.0,
      frameKey: pose.frameKey, phase: pose.phase, phaseProgress: pose.phaseProgress,
      afterimages: [],
      surgePx: liveSurgePx,
      waveX, waveY, waveGroundY,
      waveShadow,
      subVfxs, celDusts, activeSubVfxNames, activeSubVfxKeys,
    };
  }

  // ── SOP v2.10 `S03 苍风旋进斩` v2.2 AnimNotify 8 帧收放事件表（微流 → 背身向内聚拢 P1-Gather → 挥剑错拍双环外炸 P2+P3 → 145ms 低伏残心定势） ──
  const S03_V2_ANIM_NOTIFY_TABLE = [
    { frame: 'cyclone_0', holdMs: 65,  dxStart: 0,  dxEnd: -4, phase: 'windup', notifies: ['低身准备(严禁主风环)'] },
    { frame: 'cyclone_1', holdMs: 75,  dxStart: -4, dxEnd: -8, phase: 'windup', notifies: ['非持剑侧引剑微蓄(严禁主风环)', '[T2 微流]cel_wind(a=0.30,scale=0.52,perspY=0.60)'] },
    { frame: 'cyclone_2', holdMs: 65,  dxStart: -8, dxEnd: -8, phase: 'windup', notifies: ['上半背身蓄势', 's03_p1_gather(384x224,2.42H->1.45H向内收束,2.5D)'] },
    { frame: 'cyclone_3', holdMs: 70,  dxStart: -8, dxEnd: -6, phase: 'windup', notifies: ['3/4背身蓄满峰值(P1-Gather F2->F3收亮)', '[T1]cel_kick(p=0.50,a=0.44)'] },
    { frame: 'cyclone_4', holdMs: 65,  dxStart: -6, dxEnd: 34, phase: 'active', notifies: ['爆发转正向前下猛挥', 's03_p2_burst1(第1圈外炸2.45H,2.5D)', '#2E4C72风压影', '[T1]推尘', '[T2]风丝', 'hit:cyclone_hit_1(24ms)'] },
    { frame: 'cyclone_5', holdMs: 65,  dxStart: 34, dxEnd: 68, phase: 'active', notifies: ['错拍+65ms跨步外展', 's03_p3_burst2(第2圈大环外炸3.40H,2.5D)', '[T2]风丝', 'hit:cyclone_hit_2(38ms crit)'] },
    { frame: 'cyclone_6', holdMs: 145, dxStart: 68, dxEnd: 84, phase: 'brake',  notifies: ['低伏大弓步剑后挥残心定势(145ms稳吃双环散丝)', 'P2/P3脱手世界坐标播完消散', '[T1]急刹轻尘'] },
    { frame: 'cyclone_7', holdMs: 70,  dxStart: 84, dxEnd: 86, phase: 'brake',  notifies: ['两圈550ms散尽后柔和起身，620ms平滑衔接idle_calm_0'] },
  ];

  function buildS03V2Schedule(feel) {
    const f = feel || DEFAULT_SKILL_FEEL.cyclone_advance;
    const windupMs = Math.max(0, Math.round(f.windupMs));
    const windupScale = windupMs / 275;
    const activeScale = Math.max(0.25, f.activeMs / 130);
    const trailScale = clamp(f.vfxTrailMs / 145, 0.35, 2.0);
    const dashScale = Math.max(0, f.dashDist) / 74;
    const brakeSlide = Math.max(0, f.brakeSlide);
    const hitstopScale = Math.max(0, f.atkHitstopMs) / 38;

    const h0 = windupMs > 0 ? Math.max(16, Math.round(65 * windupScale)) : 0;
    const h1 = windupMs > 0 ? Math.max(16, Math.round(75 * windupScale)) : 0;
    const h2 = windupMs > 0 ? Math.max(16, Math.round(65 * windupScale)) : 0;
    const h3 = Math.max(0, windupMs - h0 - h1 - h2);
    const holds = [
      h0,                                           // cyclone_0: 65ms
      h1,                                           // cyclone_1: 75ms
      h2,                                           // cyclone_2: 65ms
      h3,                                           // cyclone_3: 70ms
      Math.max(24, Math.round(65 * activeScale)),   // cyclone_4: 65ms
      Math.max(24, Math.round(65 * activeScale)),   // cyclone_5: 65ms
      Math.max(48, Math.round(145 * trailScale)),   // cyclone_6: 145ms 低伏大弓步残心定势
      Math.max(28, Math.round(70 * activeScale)),   // cyclone_7: 70ms 柔和起身回正
    ];
    const tStart = [0];
    for (let i = 0; i < holds.length; i++) tStart.push(tStart[i] + holds[i]);
    const actionTotalMs = tStart[8]; // 基准 620ms 纯动作

    // SOP v3.5 分治规范：S03 属高速同心双环旋转，恢复各段原生干脆收束，不硬拖半透明延尾（保留独立受击星芒）
    const p1StartMs = tStart[2];
    const p1CoreDurMs = Math.max(60, (tStart[4] - tStart[2]) + 5); // 基准 140ms (覆盖 F2+F3)
    const p1RelayTailMs = 0;
    const p1DurMs = p1CoreDurMs;
    const p2StartMs = tStart[4];
    const p3StartMs = tStart[5];
    const p2CoreDurMs = Math.round(165 * activeScale); // 基准 165ms (275..440ms 原生四帧利落收束)
    const p2RelayTailMs = 0;
    const p2DurMs = p2CoreDurMs;
    const p3CoreDurMs = holds[5]; // 基准 65ms
    const p3TrailDurMs = holds[6]; // 基准 145ms
    const p3DurMs = p3CoreDurMs + p3TrailDurMs; // 基准 210ms (340..550ms)
    const p3EndActionMs = p3StartMs + p3DurMs; // 基准 550ms (精确对齐 tStart[7]!)

    // 2 段高潮爆发 Shared Hitstop（24 / 38 ms = 62 ms；蓄力段零顿帧、残心与回正 F6/F7 零冻结）
    const hitNotifies = [
      {
        label: 'cyclone_hit_1',
        scope: 'hero_and_vfx',
        triggerAtMs: tStart[4] + holds[4] * 0.25, // ~291ms (F4 第1圈外炸)
        freezeMs: Math.round(24 * hitstopScale),
        dxOff: 16, rx: 104, ry: 56, dmg: 52, kb: 14, shake: 2.4, isCrit: false,
      },
      {
        label: 'cyclone_hit_2',
        scope: 'hero_and_vfx',
        triggerAtMs: tStart[5] + holds[5] * 0.25, // ~356ms (F5 错拍第2圈暴击)
        freezeMs: Math.round(38 * hitstopScale),
        dxOff: 12, rx: 132, ry: 70, dmg: 92, kb: 34, kbUseFull: true, shake: 4.4, isCrit: true,
      },
    ];
    let totalHitstopMs = 0;
    let preClimaxHitstopMs = 0;
    for (let i = 0; i < hitNotifies.length; i++) {
      totalHitstopMs += hitNotifies[i].freezeMs;
      if (hitNotifies[i].triggerAtMs < tStart[5]) preClimaxHitstopMs += hitNotifies[i].freezeMs;
    }
    const totalMs = Math.max(actionTotalMs, p3EndActionMs) + totalHitstopMs + 40;

    return {
      holds, tStart, actionTotalMs,
      hitNotifies, totalHitstopMs, preClimaxHitstopMs,
      windupMs: tStart[4], activeSpanMs: tStart[6] - tStart[4], brakeMs: tStart[8] - tStart[6],
      dashScale, brakeSlide, trailScale,
      p1StartMs, p1CoreDurMs, p1RelayTailMs, p1DurMs, p2StartMs, p2CoreDurMs, p2RelayTailMs, p2DurMs, p3StartMs, p3CoreDurMs, p3TrailDurMs, p3DurMs, p3EndActionMs,
      totalMs,
    };
  }

  function sampleS03V2Pose(actionMs, dir, clampCb, sched) {
    const t = sched.tStart;
    const h = sched.holds;
    const ds = sched.dashScale;
    const brake1 = sched.brakeSlide * (16 / 18); // 16px @ default 18px (cyclone_6)
    const brake2 = sched.brakeSlide * (2 / 18);  //  2px @ default 18px (cyclone_7)
    let rawDx = 0;
    let frameKey = 'cyclone_0';
    let phase = 'windup';
    let phaseProgress = 0;

    if (actionMs < t[1]) {
      const p = h[0] > 0 ? clamp(actionMs / h[0], 0, 1) : 1;
      rawDx = -4 * easeOutQuad(p) * ds;
      frameKey = 'cyclone_0';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[2]) {
      const p = h[1] > 0 ? clamp((actionMs - t[1]) / h[1], 0, 1) : 1;
      rawDx = (-4 - 4 * easeOutQuad(p)) * ds;
      frameKey = 'cyclone_1';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[3]) {
      const p = h[2] > 0 ? clamp((actionMs - t[2]) / h[2], 0, 1) : 1;
      rawDx = -8 * ds;
      frameKey = 'cyclone_2';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[4]) {
      const p = h[3] > 0 ? clamp((actionMs - t[3]) / h[3], 0, 1) : 1;
      rawDx = (-8 + 2 * p) * ds;
      frameKey = 'cyclone_3';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[5]) {
      const p = clamp((actionMs - t[4]) / Math.max(1, h[4]), 0, 1);
      rawDx = (-6 + 40 * easeOutQuad(p)) * ds;
      frameKey = 'cyclone_4';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[6]) {
      const p = clamp((actionMs - t[5]) / Math.max(1, h[5]), 0, 1);
      rawDx = (34 + 34 * easeOutCubic(p)) * ds;
      frameKey = 'cyclone_5';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[7]) {
      const p = clamp((actionMs - t[6]) / Math.max(1, h[6]), 0, 1);
      rawDx = 68 * ds + brake1 * easeOutCubic(p);
      frameKey = 'cyclone_6';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[8]) {
      const p = clamp((actionMs - t[7]) / Math.max(1, h[7]), 0, 1);
      rawDx = 68 * ds + brake1 + brake2 * easeOutCubic(p);
      frameKey = 'cyclone_7';
      phase = 'brake';
      phaseProgress = p;
    } else {
      // 620ms 纯动作收招完毕后平滑承接 idle_calm_0（绝不回落至旧 whirlwind_7）
      rawDx = 68 * ds + sched.brakeSlide;
      frameKey = 'idle_calm_0';
      phase = 'recover';
      phaseProgress = 1;
    }

    let signedDx = dir * rawDx;
    let outDy = 0;
    if (clampCb) {
      const cl = clampCb(signedDx, outDy);
      if (cl && typeof cl === 'object') {
        if (typeof cl.dx === 'number' && Number.isFinite(cl.dx)) signedDx = cl.dx;
        else if (typeof cl.x === 'number' && Number.isFinite(cl.x)) signedDx = cl.x;
        if (typeof cl.dy === 'number' && Number.isFinite(cl.dy)) outDy = cl.dy;
        else if (typeof cl.y === 'number' && Number.isFinite(cl.y)) outDy = cl.y;
      }
    }
    return { dx: signedDx, dy: outDy, rawDx, zLift: 0, shadowScale: 1.0, frameKey, phase, phaseProgress, afterimages: [] };
  }

  function evalS03V2State(wallMs, dir, originX, originY, clampCb, feel) {
    const sched = buildS03V2Schedule(feel);
    const map = mapWallToActionS05V2(wallMs, sched.hitNotifies);
    const actMs = map.actionTimeMs;
    const pose = sampleS03V2Pose(actMs, dir, clampCb, sched);
    const ox = typeof originX === 'number' ? originX : 0;
    const oy = typeof originY === 'number' ? originY : 0;

    const pLeadIn = sampleS03V2Pose(sched.tStart[1], dir, clampCb, sched);
    const pCrouch = sampleS03V2Pose(sched.tStart[3] + sched.holds[3] * 0.50, dir, clampCb, sched);
    const pBurst1 = sampleS03V2Pose(sched.tStart[4], dir, clampCb, sched);
    const pWind1  = sampleS03V2Pose(sched.tStart[4] + sched.holds[4] * 0.10, dir, clampCb, sched);
    const pWind2  = sampleS03V2Pose(sched.tStart[5] + sched.holds[5] * 0.05, dir, clampCb, sched);
    const pDetach = sampleS03V2Pose(sched.tStart[6], dir, clampCb, sched);

    const subVfxs = [];
    const activeSubVfxNames = [];
    const activeSubVfxKeys = [];

    if (actMs >= sched.tStart[1] && actMs < sched.tStart[2]) {
      activeSubVfxNames.push('微流起势');
    }

    // 阶段 2 · 背身向内聚拢 P1-Gather（SOP v3.5 S03 v2.3：核心 140ms + 45ms 世界坐标 F3 柔和交叠 0.52->0.00，screenBoostCap <=0.22）
    if (actMs >= sched.p1StartMs && actMs < sched.p1StartMs + sched.p1DurMs) {
      const localMs = actMs - sched.p1StartMs;
      const inTail = localMs >= sched.p1CoreDurMs;
      let frameIdx = 0;
      let alpha = 0.72;
      let wx = ox + pose.dx;
      let wy = oy + pose.dy - 26;
      let screenCap = 0.22;
      if (!inTail) {
        const u = clamp(localMs / Math.max(1, sched.p1CoreDurMs), 0, 0.9999);
        if (u < 0.25) { frameIdx = 0; alpha = 0.72; }
        else if (u < 0.50) { frameIdx = 1; alpha = 0.88; }
        else if (u < 0.75) { frameIdx = 2; alpha = 0.96; }
        else { frameIdx = 3; alpha = 1.00; }
      } else {
        const tv = clamp((localMs - sched.p1CoreDurMs) / Math.max(1, sched.p1RelayTailMs), 0, 1);
        frameIdx = 3;
        alpha = lerp(0.52, 0.00, tv);
        wx = ox + pBurst1.dx;
        wy = oy + pBurst1.dy - 26;
        screenCap = 0.18;
      }
      if (alpha > 0.01) {
        subVfxs.push({
          key: 's03_p1_gather',
          bankKey: 's03v2_p1_gather',
          frameIdx,
          flipX: false, // 4 帧手性一致，严守 scaleX=+1, scaleY=+1
          x: wx,
          y: wy,
          baseW: 200,
          baseH: 117,
          overshoot: 1.00,
          alpha,
          screenBoostCap: screenCap,
          isRelayTail: inTail,
        });
        activeSubVfxKeys.push('s03_p1_gather');
        activeSubVfxNames.push(inTail ? 'P1-Gather(柔退)' : 'P1-Gather 向内聚拢');
      }
    }

    // 阶段 3a · 第 1 圈外炸风环 P2（原版 v2.2 黄金紧凑硬边比例，保留独立受击星芒）
    if (actMs >= sched.p2StartMs && actMs < sched.p2StartMs + sched.p2DurMs) {
      const u = clamp((actMs - sched.p2StartMs) / Math.max(1, sched.p2DurMs), 0, 0.9999);
      let frameIdx = 2;
      let overshoot = 1.02;
      let alpha = 1.0;
      if (u < 0.08) { frameIdx = 2; overshoot = 1.02; }
      else if (u < 0.42) { frameIdx = 3; overshoot = 1.10; }
      else if (u < 0.72) { frameIdx = 4; overshoot = 1.06; alpha = 0.90; }
      else { frameIdx = 5; overshoot = 1.00; alpha = Math.max(0.08, (1 - (u - 0.72) / 0.28) * 0.74); }
      const isDetached = actMs >= sched.tStart[6];
      subVfxs.push({
        key: 's03_p2_burst1',
        bankKey: 'phys_cyclone',
        frameIdx,
        flipX: frameIdx === 2,
        x: ox + (isDetached ? pDetach.dx : pose.dx),
        y: oy + (isDetached ? pDetach.dy : pose.dy) - 26,
        baseW: 194,
        baseH: 170,
        overshoot,
        alpha,
        screenBoostCap: 0.22,
      });
      activeSubVfxKeys.push('s03_p2_burst1');
      activeSubVfxNames.push('P2 第1圈外炸');
    }

    // 阶段 3b · 第 2 圈错拍外炸大风环 P3（无损还原 v2.2 黄金硬边赛璐璐原图与紧凑缩放，仅保留精炼独立受击星芒）
    let p3AlphaForShadow = 1.0;
    if (actMs >= sched.p3StartMs && actMs < sched.p3EndActionMs) {
      const u = clamp((actMs - sched.p3StartMs) / Math.max(1, sched.p3DurMs), 0, 0.9999);
      let frameIdx = 0;
      let overshoot = 0.96;
      let alpha = 1.0;
      if (u < 0.06) { frameIdx = 0; overshoot = 0.96; }
      else if (u < 0.34) { frameIdx = 1; overshoot = 1.15; }
      else if (u < 0.54) { frameIdx = 2; overshoot = 1.12; alpha = 0.96; }
      else if (u < 0.72) { frameIdx = 3; overshoot = 1.06; alpha = 0.84; }
      else if (u < 0.87) { frameIdx = 4; overshoot = 1.02; alpha = 0.62; }
      else { frameIdx = 5; overshoot = 1.00; alpha = Math.max(0.06, (1 - (u - 0.87) / 0.13) * 0.52); }
      p3AlphaForShadow = alpha;
      const isDetached = actMs >= sched.tStart[6];
      subVfxs.push({
        key: 's03_p3_burst2',
        bankKey: 's03v2_p3_burst',
        frameIdx,
        flipX: false,
        x: ox + (isDetached ? pDetach.dx : pose.dx),
        y: oy + (isDetached ? pDetach.dy : pose.dy) - 26,
        baseW: 272,
        baseH: 155,
        overshoot,
        alpha,
        screenBoostCap: 0.22,
      });
      activeSubVfxKeys.push('s03_p3_burst2');
      activeSubVfxNames.push(isDetached ? 'P3 离心拉丝(F3-F5)' : 'P3 第2圈错拍外炸');
    }

    if (pose.frameKey === 'cyclone_6') {
      activeSubVfxNames.push('残心定势');
    } else if (subVfxs.length >= 2) {
      activeSubVfxNames.push('双环错拍');
    }

    // 极克制单枚 #2E4C72 脚底风压影（v2.2 原版 rx=48->56->66, ry/rx=0.35）
    let windShadow = null;
    if (actMs >= sched.p2StartMs && actMs < sched.p3EndActionMs) {
      const isDetached = actMs >= sched.tStart[6];
      const shX = ox + (isDetached ? pDetach.dx : pose.dx);
      const shY = oy + (isDetached ? pDetach.dy : pose.dy) + 4;
      let rx = 48;
      let ry = 17;
      let shAlpha = 0.12;
      if (actMs < sched.p3StartMs) {
        const p2u = clamp((actMs - sched.p2StartMs) / Math.max(1, sched.p3StartMs - sched.p2StartMs), 0, 1);
        const fadeIn = p2u < 0.20 ? easeOutQuad(p2u / 0.20) : 1.0;
        rx = 48 + 8 * p2u; // 48 -> 56
        ry = rx * 0.35;    // 16.8 -> 19.6
        shAlpha = (0.12 + 0.015 * p2u) * fadeIn;
      } else {
        const p3u = clamp((actMs - sched.p3StartMs) / Math.max(1, sched.p3DurMs), 0, 1);
        const grow = p3u < 0.25 ? easeOutQuad(p3u / 0.25) : 1.0;
        rx = 56 + 10 * grow; // 56 -> 66
        ry = rx * 0.35;      // 19.6 -> 23.1
        shAlpha = 0.15 * p3AlphaForShadow;
      }
      windShadow = { cx: shX, cy: shY, rx, ry, alpha: shAlpha };
    }

    // 全地形通用 T2 冷雾风丝（F1 极淡微流 a=0.30 + F4/F5 外炸伴随风丝，perspY=0.60）+ T1 轻尘（F3 蓄力微蹬 / F4 爆发推尘 / F6 弓步急刹），严禁绿叶、T3 大环与程序散点
    const dustSpecs = [
      { id: 's03_wind_0', bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 通用风丝', startMs: sched.tStart[1],                         durMs: 140, x: ox + pLeadIn.dx,           y: oy + pLeadIn.dy + 2,  scale: 0.52, baseAlpha: 0.30, startFrame: 0, flipX: false, perspY: 0.60 },
      { id: 's03_crouch', bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 轻尘',     startMs: sched.tStart[3] + sched.holds[3] * 0.50, durMs: 160, x: ox + pCrouch.dx - dir * 6, y: oy + pCrouch.dy + 2, scale: 0.42, baseAlpha: 0.44, startFrame: 1, flipX: false, perspY: 1.0 },
      { id: 's03_launch', bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 轻尘',     startMs: sched.tStart[4],                         durMs: 220, x: ox + pBurst1.dx - dir * 8, y: oy + pBurst1.dy + 2, scale: 0.68, baseAlpha: 0.64, startFrame: 0, flipX: false, perspY: 1.0 },
      { id: 's03_wind_1', bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 通用风丝', startMs: sched.tStart[4] + sched.holds[4] * 0.10, durMs: 210, x: ox + pWind1.dx,            y: oy + pWind1.dy + 2,   scale: 0.78, baseAlpha: 0.60, startFrame: 0, flipX: false, perspY: 0.60 },
      { id: 's03_wind_2', bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 通用风丝', startMs: sched.tStart[5] + sched.holds[5] * 0.05, durMs: 220, x: ox + pWind2.dx,            y: oy + pWind2.dy + 2,   scale: 0.94, baseAlpha: 0.68, startFrame: 0, flipX: true,  perspY: 0.60 },
      { id: 's03_brake',  bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 轻尘',     startMs: sched.tStart[6],                         durMs: 210, x: ox + pDetach.dx + dir * 12, y: oy + pDetach.dy + 2, scale: 0.56, baseAlpha: 0.56, startFrame: 1, flipX: true,  perspY: 1.0 },
    ];
    const celDusts = [];
    const seenLabels = {};
    for (let i = 0; i < dustSpecs.length; i++) {
      const ds = dustSpecs[i];
      if (actMs >= ds.startMs && actMs < ds.startMs + ds.durMs) {
        const bankSpec = SOP_V2_ASSET_SPECS[ds.bankKey];
        const totalFrames = bankSpec ? bankSpec.frames : 4;
        const u = clamp((actMs - ds.startMs) / Math.max(1, ds.durMs), 0, 0.9999);
        const frameSpan = Math.max(1, totalFrames - ds.startFrame);
        const frameIdx = ds.startFrame + Math.min(frameSpan - 1, Math.floor(u * frameSpan));
        const endFade = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1.0;
        celDusts.push({
          id: ds.id, bankKey: ds.bankKey, tier: ds.tier, label: ds.label,
          frameIdx, x: ds.x, y: ds.y, scale: ds.scale, alpha: ds.baseAlpha * endFade, flipX: ds.flipX,
          perspY: typeof ds.perspY === 'number' ? ds.perspY : 1.0,
        });
        if (!seenLabels[ds.label]) {
          seenLabels[ds.label] = true;
          activeSubVfxKeys.push(ds.bankKey);
          activeSubVfxNames.push(ds.label);
        }
      }
    }

    return {
      sched,
      actionTimeMs: actMs,
      inSharedHitstop: map.inSharedHitstop,
      hitstopLabel: map.hitstopLabel,
      hitstopRemainingMs: map.hitstopRemainingMs,
      dx: pose.dx, dy: pose.dy, rawDx: pose.rawDx, zLift: 0, shadowScale: 1.0,
      frameKey: pose.frameKey, phase: pose.phase, phaseProgress: pose.phaseProgress,
      afterimages: [],
      windShadow,
      subVfxs, celDusts, activeSubVfxNames, activeSubVfxKeys,
    };
  }

  // ── SOP v3.5 `S04 秋沙连刺雨` v3.2 AnimNotify 15 拍推进活塞连刺事件表（flurry_v32_0..5 真实收肘↔伸刺循环 + flurry_6/7/8 顺向残心回正，纯动作 817ms，净前压严格 +44px；6 道方案 B 薄锐单道 172×52 / 末击 1.18×，沿剑身方向前突 +24..+34px，screen 上限 <=0.22，精炼独立受击星芒） ──
  const S04_V2_ANIM_NOTIFY_TABLE = [
    { frame: 'flurry_v32_0', holdMs: 75,  dxStart: 0,  dxEnd: -4, phase: 'windup', notifies: ['左弓箭步低重心蓄势(严格零主刺光)', '[T1]cel_kick(p=0.50,-dir,scale=0.38,a=0.22,f1)'] },
    { frame: 'flurry_v32_1', holdMs: 48,  dxStart: -4, dxEnd: 2,  phase: 'active', notifies: ['#1单道A(下刺+11°,锚+42,-38,前突+26px,245ms)', '[T1]轻尘(a=0.25)', '[T2]极轻风丝(perspY=0.60,a=0.22)', 'hit:flurry_hit_1(10ms)'] },
    { frame: 'flurry_v32_2', holdMs: 32,  dxStart: 2,  dxEnd: 5,  phase: 'active', notifies: ['短促收肘拉回(活塞回撤)'] },
    { frame: 'flurry_v32_3', holdMs: 48,  dxStart: 5,  dxEnd: 11, phase: 'active', notifies: ['#2单道B(上挑刺-21°,锚+54,-60防遮脸,前突+28px,245ms)', 'hit:flurry_hit_2(10ms)'] },
    { frame: 'flurry_v32_4', holdMs: 32,  dxStart: 11, dxEnd: 14, phase: 'active', notifies: ['高位收肘回拉(活塞回撤)'] },
    { frame: 'flurry_v32_1', holdMs: 46,  dxStart: 14, dxEnd: 19, phase: 'active', notifies: ['#3单道A(中下刺+6°,锚+50,-40,前突+30px,245ms)', 'hit:flurry_hit_3(11ms)'] },
    { frame: 'flurry_v32_2', holdMs: 30,  dxStart: 19, dxEnd: 22, phase: 'active', notifies: ['短促收肘拉回(活塞回撤)'] },
    { frame: 'flurry_v32_3', holdMs: 46,  dxStart: 22, dxEnd: 27, phase: 'active', notifies: ['#4单道B(中高刺-14°,锚+52,-56,前突+24px,245ms)', 'hit:flurry_hit_4(11ms)'] },
    { frame: 'flurry_v32_4', holdMs: 32,  dxStart: 27, dxEnd: 30, phase: 'active', notifies: ['高位收肘回拉(活塞回撤)'] },
    { frame: 'flurry_v32_1', holdMs: 44,  dxStart: 30, dxEnd: 34, phase: 'active', notifies: ['#5单道A(下刺+12°,锚+54,-39,前突+30px,245ms)', 'hit:flurry_hit_5(12ms)'] },
    { frame: 'flurry_v32_4', holdMs: 34,  dxStart: 34, dxEnd: 36, phase: 'active', notifies: ['深度收肘蓄劲(末击前蓄力回撤)'] },
    { frame: 'flurry_v32_5', holdMs: 80,  dxStart: 36, dxEnd: 42, phase: 'active', notifies: ['不深蹲箭步末击#6单道B(-6°,锚+56,-50,1.18x,前突+34px,275ms)', '[T1]轻蹬(a=0.27)', '[T2]极轻风丝(perspY=0.60,a=0.26)', 'hit:flurry_finisher(p=0.35,45ms crit冻于B1,命中炸82px暴击星芒)'] },
    { frame: 'flurry_6',     holdMs: 135, dxStart: 42, dxEnd: 44, phase: 'brake',  notifies: ['不深蹲身前顺向残心(累计+44px,135ms稳吃末尾F2/F3淡散)', '[T1]轻刹(a=0.23,+dir镜像)'] },
    { frame: 'flurry_7',     holdMs: 70,  dxStart: 44, dxEnd: 44, phase: 'brake',  notifies: ['半起身收剑(末道B3于742ms散尽，早于flurry_8 752ms)'] },
    { frame: 'flurry_8',     holdMs: 65,  dxStart: 44, dxEnd: 44, phase: 'brake',  notifies: ['直立回正(817ms平滑衔接idle_calm_0,零残留)'] },
  ];

  function buildS04V2Schedule(feel) {
    const f = feel || DEFAULT_SKILL_FEEL.sword_rain_flurry;
    const windupMs = Math.max(0, Math.round(f.windupMs));
    const activeScale = Math.max(0.25, f.activeMs / 472);
    const trailScale = clamp(f.vfxTrailMs / 135, 0.35, 2.0);
    const dashScale = Math.max(0, f.dashDist) / 42;
    const brakeSlide = Math.max(0, f.brakeSlide);
    const hitstopScale = Math.max(0, f.atkHitstopMs) / 45;

    const holds = [
      windupMs,                                    // beat 0:  flurry_v32_0 (75ms)
      Math.max(18, Math.round(48 * activeScale)),  // beat 1:  #1 flurry_v32_1 (48ms)
      Math.max(14, Math.round(32 * activeScale)),  // beat 2:  flurry_v32_2 retract (32ms)
      Math.max(18, Math.round(48 * activeScale)),  // beat 3:  #2 flurry_v32_3 (48ms)
      Math.max(14, Math.round(32 * activeScale)),  // beat 4:  flurry_v32_4 retract (32ms)
      Math.max(18, Math.round(46 * activeScale)),  // beat 5:  #3 flurry_v32_1 (46ms)
      Math.max(14, Math.round(30 * activeScale)),  // beat 6:  flurry_v32_2 retract (30ms)
      Math.max(18, Math.round(46 * activeScale)),  // beat 7:  #4 flurry_v32_3 (46ms)
      Math.max(14, Math.round(32 * activeScale)),  // beat 8:  flurry_v32_4 retract (32ms)
      Math.max(18, Math.round(44 * activeScale)),  // beat 9:  #5 flurry_v32_1 (44ms)
      Math.max(14, Math.round(34 * activeScale)),  // beat 10: flurry_v32_4 deep retract (34ms)
      Math.max(28, Math.round(80 * activeScale)),  // beat 11: #6 flurry_v32_5 finisher (80ms)
      Math.max(36, Math.round(135 * activeScale)), // beat 12: flurry_6 zanshin (135ms)
      Math.max(24, Math.round(70 * activeScale)),  // beat 13: flurry_7 half-rise (70ms)
      Math.max(20, Math.round(65 * activeScale)),  // beat 14: flurry_8 stand (65ms -> idle_calm_0)
    ];
    const tStart = [0];
    for (let i = 0; i < holds.length; i++) tStart.push(tStart[i] + holds[i]);
    const actionTotalMs = tStart[15]; // 基准 817ms 纯动作

    const regDurMs = Math.round(245 * activeScale); // 连刺单道驻留 245ms，与 80ms 活塞节奏叠出 3-4 道明→暗接力
    const finDurMs = Math.min(tStart[14] - tStart[11] - 10, Math.round(275 * trailScale)); // 末击 275ms -> 742ms 散尽，严格早于 flurry_8 (752ms)!

    // 6 道独立单道推进接力表（Canvas 2D +Y 向下：向下刺正角 +11°/+6°/+12°，向上刺负角 -21°/-14°/-6°，全 6 道面部净空 ≥15.3px）
    const thrustShots = [
      { id: 1, beatIdx: 1,  bankKey: 's04v31_thrust_a', variant: 'A', startMs: tStart[1],  durMs: regDurMs,               rotDeg:  11, xOff: 42, yOff: -38, scale: 1.00, driftPx: 26, isFinisher: false },
      { id: 2, beatIdx: 3,  bankKey: 's04v31_thrust_b', variant: 'B', startMs: tStart[3],  durMs: regDurMs,               rotDeg: -21, xOff: 54, yOff: -60, scale: 1.00, driftPx: 28, isFinisher: false },
      { id: 3, beatIdx: 5,  bankKey: 's04v31_thrust_a', variant: 'A', startMs: tStart[5],  durMs: regDurMs,               rotDeg:   6, xOff: 50, yOff: -40, scale: 1.00, driftPx: 30, isFinisher: false },
      { id: 4, beatIdx: 7,  bankKey: 's04v31_thrust_b', variant: 'B', startMs: tStart[7],  durMs: regDurMs,               rotDeg: -14, xOff: 52, yOff: -56, scale: 1.00, driftPx: 24, isFinisher: false },
      { id: 5, beatIdx: 9,  bankKey: 's04v31_thrust_a', variant: 'A', startMs: tStart[9],  durMs: regDurMs,               rotDeg:  12, xOff: 54, yOff: -39, scale: 1.00, driftPx: 30, isFinisher: false },
      { id: 6, beatIdx: 11, bankKey: 's04v31_thrust_b', variant: 'B', startMs: tStart[11], durMs: Math.max(120, finDurMs), rotDeg:  -6, xOff: 56, yOff: -50, scale: 1.18, driftPx: 34, isFinisher: true },
    ];
    const relayStartMs = thrustShots[0].startMs;
    const relayEndActionMs = thrustShots[5].startMs + thrustShots[5].durMs;

    const hitNotifies = [
      { label: 'flurry_hit_1',    triggerAtMs: tStart[1]  + holds[1]  * 0.45, freezeMs: Math.round(10 * hitstopScale), offsetX: 122, rx: 98,  ry: 46, dmg: 14, kb: 2,  shake: 0.6, isCrit: false, isFinisher: false },
      { label: 'flurry_hit_2',    triggerAtMs: tStart[3]  + holds[3]  * 0.45, freezeMs: Math.round(10 * hitstopScale), offsetX: 122, rx: 98,  ry: 46, dmg: 14, kb: 2,  shake: 0.6, isCrit: false, isFinisher: false },
      { label: 'flurry_hit_3',    triggerAtMs: tStart[5]  + holds[5]  * 0.45, freezeMs: Math.round(11 * hitstopScale), offsetX: 122, rx: 98,  ry: 46, dmg: 15, kb: 3,  shake: 0.7, isCrit: false, isFinisher: false },
      { label: 'flurry_hit_4',    triggerAtMs: tStart[7]  + holds[7]  * 0.45, freezeMs: Math.round(11 * hitstopScale), offsetX: 122, rx: 98,  ry: 46, dmg: 15, kb: 3,  shake: 0.7, isCrit: false, isFinisher: false },
      { label: 'flurry_hit_5',    triggerAtMs: tStart[9]  + holds[9]  * 0.45, freezeMs: Math.round(12 * hitstopScale), offsetX: 122, rx: 98,  ry: 46, dmg: 16, kb: 4,  shake: 0.8, isCrit: false, isFinisher: false },
      { label: 'flurry_finisher', triggerAtMs: tStart[11] + holds[11] * 0.35, freezeMs: Math.round(45 * hitstopScale), offsetX: 126, rx: 106, ry: 48, dmg: 52, kb: 26, kbUseFull: true, shake: 3.2, isCrit: true, isFinisher: true },
    ];
    let totalHitstopMs = 0;
    let preFinisherHitstopMs = 0;
    for (let i = 0; i < hitNotifies.length; i++) {
      totalHitstopMs += hitNotifies[i].freezeMs;
      if (i < 5) preFinisherHitstopMs += hitNotifies[i].freezeMs;
    }

    const maxActionEnd = Math.max(actionTotalMs, relayEndActionMs);
    const totalMs = maxActionEnd + totalHitstopMs + 40;

    return {
      holds, tStart, actionTotalMs, hitNotifies, totalHitstopMs, preFinisherHitstopMs,
      windupMs, activeSpanMs: tStart[12] - tStart[1], brakeMs: tStart[15] - tStart[12],
      dashScale, brakeSlide, trailScale,
      thrustShots, relayStartMs, relayEndActionMs, totalMs,
    };
  }

  function sampleS04V2Pose(actionMs, dir, clampCb, sched) {
    const t = sched.tStart;
    const h = sched.holds;
    const ds = sched.dashScale;
    let rawDx = 0;
    let frameKey = 'flurry_v32_0';
    let phase = 'windup';
    let phaseProgress = 0;

    if (actionMs < t[1]) {
      const p = h[0] > 0 ? clamp(actionMs / h[0], 0, 1) : 1;
      rawDx = -4 * easeOutQuad(p) * ds;
      frameKey = 'flurry_v32_0';
      phase = 'windup';
      phaseProgress = p;
    } else if (actionMs < t[2]) {
      const p = clamp((actionMs - t[1]) / Math.max(1, h[1]), 0, 1);
      rawDx = (-4 + 6 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_1';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[3]) {
      const p = clamp((actionMs - t[2]) / Math.max(1, h[2]), 0, 1);
      rawDx = (2 + 3 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_2';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[4]) {
      const p = clamp((actionMs - t[3]) / Math.max(1, h[3]), 0, 1);
      rawDx = (5 + 6 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_3';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[5]) {
      const p = clamp((actionMs - t[4]) / Math.max(1, h[4]), 0, 1);
      rawDx = (11 + 3 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_4';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[6]) {
      const p = clamp((actionMs - t[5]) / Math.max(1, h[5]), 0, 1);
      rawDx = (14 + 5 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_1';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[7]) {
      const p = clamp((actionMs - t[6]) / Math.max(1, h[6]), 0, 1);
      rawDx = (19 + 3 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_2';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[8]) {
      const p = clamp((actionMs - t[7]) / Math.max(1, h[7]), 0, 1);
      rawDx = (22 + 5 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_3';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[9]) {
      const p = clamp((actionMs - t[8]) / Math.max(1, h[8]), 0, 1);
      rawDx = (27 + 3 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_4';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[10]) {
      const p = clamp((actionMs - t[9]) / Math.max(1, h[9]), 0, 1);
      rawDx = (30 + 4 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_1';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[11]) {
      const p = clamp((actionMs - t[10]) / Math.max(1, h[10]), 0, 1);
      rawDx = (34 + 2 * easeOutQuad(p)) * ds;
      frameKey = 'flurry_v32_4';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[12]) {
      const p = clamp((actionMs - t[11]) / Math.max(1, h[11]), 0, 1);
      rawDx = (36 + 6 * easeOutCubic(p)) * ds;
      frameKey = 'flurry_v32_5';
      phase = 'active';
      phaseProgress = p;
    } else if (actionMs < t[13]) {
      const p = clamp((actionMs - t[12]) / Math.max(1, h[12]), 0, 1);
      rawDx = 42 * ds + sched.brakeSlide * easeOutCubic(p);
      frameKey = 'flurry_6';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[14]) {
      const p = clamp((actionMs - t[13]) / Math.max(1, h[13]), 0, 1);
      rawDx = 42 * ds + sched.brakeSlide;
      frameKey = 'flurry_7';
      phase = 'brake';
      phaseProgress = p;
    } else if (actionMs < t[15]) {
      const p = clamp((actionMs - t[14]) / Math.max(1, h[14]), 0, 1);
      rawDx = 42 * ds + sched.brakeSlide;
      frameKey = 'flurry_8';
      phase = 'brake';
      phaseProgress = p;
    } else {
      // 817ms 纯动作收招完毕后平滑承接 idle_calm_0（净前压严格 +44px）
      rawDx = 42 * ds + sched.brakeSlide;
      frameKey = 'idle_calm_0';
      phase = 'recover';
      phaseProgress = 1;
    }

    let signedDx = dir * rawDx;
    let outDy = 0;
    if (clampCb) {
      const cl = clampCb(signedDx, outDy);
      if (cl && typeof cl === 'object') {
        if (typeof cl.dx === 'number' && Number.isFinite(cl.dx)) signedDx = cl.dx;
        else if (typeof cl.x === 'number' && Number.isFinite(cl.x)) signedDx = cl.x;
        if (typeof cl.dy === 'number' && Number.isFinite(cl.dy)) outDy = cl.dy;
        else if (typeof cl.y === 'number' && Number.isFinite(cl.y)) outDy = cl.y;
      }
    }
    return { dx: signedDx, dy: outDy, rawDx, zLift: 0, shadowScale: 1.0, frameKey, phase, phaseProgress, afterimages: [] };
  }

  function evalS04V2State(wallMs, dir, originX, originY, clampCb, feel) {
    const sched = buildS04V2Schedule(feel);
    const timeMap = mapWallToActionS05V2(wallMs, sched.hitNotifies);
    const actMs = timeMap.actionTimeMs;
    const pose = sampleS04V2Pose(actMs, dir, clampCb, sched);
    const ox = typeof originX === 'number' ? originX : 0;
    const oy = typeof originY === 'number' ? originY : 0;
    const t = sched.tStart;

    const pTakeoff = sampleS04V2Pose(t[1], dir, clampCb, sched);
    const pFinStart = sampleS04V2Pose(t[11], dir, clampCb, sched);
    const pBrake6 = sampleS04V2Pose(t[12], dir, clampCb, sched);

    const subVfxs = [];
    const activeSubVfxNames = [];
    const activeSubVfxKeys = [];
    const thrustSeries = [];
    const seenBankKeys = {};

    // SOP v3.5 S04 v3.2：按旧→新叠绘活跃单道（6 道活塞推进，world 空间沿剑身前突 +24..+34px easeOutCubic），F0(u<0.09) 0.96 -> F1(u<0.38) 0.88 -> F2(u<0.68) 0.52 -> F3 0.24->0.00，末击 #6 严冻于 B1 (1.18x)
    const shots = sched.thrustShots;
    for (let i = 0; i < shots.length; i++) {
      const sh = shots[i];
      if (actMs < sh.startMs || actMs >= sh.startMs + sh.durMs) continue;
      const u = clamp((actMs - sh.startMs) / Math.max(1, sh.durMs), 0, 0.9999);
      let frameIdx = 0;
      let alpha = 0.96;
      if (u < 0.09) {
        frameIdx = 0;
        alpha = 0.96;
      } else if (u < 0.38) {
        frameIdx = 1;
        alpha = 0.88;
      } else if (u < 0.68) {
        frameIdx = 2;
        alpha = 0.52;
      } else {
        frameIdx = 3;
        alpha = Math.max(0.04, 0.24 * (1 - (u - 0.68) / 0.32));
      }

      const pSpawn = sampleS04V2Pose(sh.startMs, dir, clampCb, sched);
      const drift = sh.driftPx * easeOutCubic(u);
      const rad = (sh.rotDeg * Math.PI) / 180;
      const wx = ox + pSpawn.dx + dir * (sh.xOff + Math.cos(rad) * drift);
      const wy = oy + pSpawn.dy + sh.yOff + Math.sin(rad) * drift;

      subVfxs.push({
        key: `s04v32_shot_${sh.id}`,
        bankKey: sh.bankKey,
        frameIdx,
        x: wx,
        y: wy,
        baseW: 172,
        baseH: 52,
        overshoot: sh.scale,
        alpha,
        rotDeg: sh.rotDeg,
        screenBoostCap: 0.22,
      });
      thrustSeries.push({
        id: sh.id,
        variant: sh.variant,
        frameIdx,
        alpha: Number(alpha.toFixed(2)),
        scale: sh.scale,
        isFinisher: sh.isFinisher,
      });
      if (!seenBankKeys[sh.bankKey]) {
        seenBankKeys[sh.bankKey] = true;
        activeSubVfxKeys.push(sh.bankKey);
      }
    }
    if (thrustSeries.length > 0) {
      const newest = thrustSeries[thrustSeries.length - 1];
      activeSubVfxNames.push(newest.isFinisher
        ? `末击单道${newest.variant}(1.18x · 同屏${thrustSeries.length}道)`
        : `单道接力${newest.variant}(同屏${thrustSeries.length}道)`);
    }

    // 仅留轻度 T1 脚尘 (alpha 0.22-0.27) 与极轻无生态通用 T2 细风丝 (perspY=0.60)，严禁 T3 大尘环与旧绿叶！
    const dustSpecs = [
      { id: 's04_crouch',   bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 轻脚尘', startMs: t[0] + sched.holds[0] * 0.50, durMs: 165, x: ox - dir * 8,                y: oy + 2,                scale: 0.38, baseAlpha: 0.22, startFrame: 1, flipX: false, perspY: 1.0 },
      { id: 's04_takeoff',  bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 轻脚尘', startMs: t[1],                         durMs: 195, x: ox + pTakeoff.dx - dir * 6,  y: oy + pTakeoff.dy + 2,  scale: 0.45, baseAlpha: 0.25, startFrame: 0, flipX: false, perspY: 1.0 },
      { id: 's04_wind_1',   bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 细风丝', startMs: t[1],                         durMs: 210, x: ox + pTakeoff.dx + dir * 24, y: oy + pTakeoff.dy - 2,  scale: 0.60, baseAlpha: 0.22, startFrame: 0, flipX: false, perspY: 0.60 },
      { id: 's04_fin_kick', bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 轻脚尘', startMs: t[11],                        durMs: 205, x: ox + pFinStart.dx - dir * 6, y: oy + pFinStart.dy + 2, scale: 0.50, baseAlpha: 0.27, startFrame: 0, flipX: false, perspY: 1.0 },
      { id: 's04_wind_2',   bankKey: 'aux_cel_wind', tier: 'T2', label: 'T2 细风丝', startMs: t[11],                        durMs: 220, x: ox + pFinStart.dx + dir * 32, y: oy + pFinStart.dy - 2, scale: 0.66, baseAlpha: 0.26, startFrame: 0, flipX: false, perspY: 0.60 },
      { id: 's04_brake6',   bankKey: 'aux_cel_kick', tier: 'T1', label: 'T1 轻刹尘', startMs: t[12],                        durMs: 185, x: ox + pBrake6.dx + dir * 10,  y: oy + pBrake6.dy + 2,   scale: 0.42, baseAlpha: 0.23, startFrame: 1, flipX: true,  perspY: 1.0 },
    ];
    const celDusts = [];
    const seenLabels = {};
    for (let i = 0; i < dustSpecs.length; i++) {
      const ds = dustSpecs[i];
      if (actMs >= ds.startMs && actMs < ds.startMs + ds.durMs) {
        const bankSpec = SOP_V2_ASSET_SPECS[ds.bankKey];
        const totalFrames = bankSpec ? bankSpec.frames : 4;
        const u = clamp((actMs - ds.startMs) / Math.max(1, ds.durMs), 0, 0.9999);
        const frameSpan = Math.max(1, totalFrames - ds.startFrame);
        const frameIdx = ds.startFrame + Math.min(frameSpan - 1, Math.floor(u * frameSpan));
        const endFade = u > 0.82 ? Math.max(0, 1 - (u - 0.82) / 0.18) : 1.0;
        const driftX = ds.tier === 'T2' ? (dir * 10 * u) : 0;
        celDusts.push({
          id: ds.id, bankKey: ds.bankKey, tier: ds.tier, label: ds.label,
          frameIdx, x: ds.x + driftX, y: ds.y, scale: ds.scale, alpha: ds.baseAlpha * endFade, flipX: ds.flipX,
          perspY: typeof ds.perspY === 'number' ? ds.perspY : 1.0,
        });
        if (!seenLabels[ds.label]) {
          seenLabels[ds.label] = true;
          activeSubVfxKeys.push(ds.bankKey);
          activeSubVfxNames.push(ds.label);
        }
      }
    }

    return {
      sched,
      actionTimeMs: actMs,
      inSharedHitstop: timeMap.inSharedHitstop,
      hitstopLabel: timeMap.hitstopLabel,
      hitstopRemainingMs: timeMap.hitstopRemainingMs,
      dx: pose.dx, dy: pose.dy, rawDx: pose.rawDx, zLift: 0, shadowScale: 1.0,
      frameKey: pose.frameKey, phase: pose.phase, phaseProgress: pose.phaseProgress,
      afterimages: [],
      surgePx: 0,
      spiralShadow: null,
      activeThrustCount: thrustSeries.length,
      thrustSeries,
      subVfxs, celDusts, activeSubVfxNames, activeSubVfxKeys,
    };
  }

  /**
   * 10 招统一同源运动与动作帧求解器（SOP v1.1 + SOP v2.2–v3.2 `S01 / S02 / S03 / S04 / S05` AnimNotify 同步顿帧）：
   * evalSkillFeelMotion(skillKey, elapsedMs, facing, clampFn, feelOverride?)
   */
  function evalSkillFeelMotion(skillKey, elapsedMs, facing, clampFn, feelOverride) {
    const sk = resolveNormSkillKey(skillKey);
    const base = DEFAULT_SKILL_FEEL[sk];
    // 兼容旧调用 (sk, tSec, feelObj) 若第 3 参为对象
    let dir = 1;
    let feelIn = feelOverride;
    let clampCb = typeof clampFn === 'function' ? clampFn : null;
    if (typeof facing === 'number' && facing !== 0) {
      dir = facing < 0 ? -1 : 1;
    } else if (facing && typeof facing === 'object') {
      feelIn = facing;
    }
    const f = feelIn ? Object.assign({}, base, feelIn) : base;
    const tMs = Math.max(0, typeof elapsedMs === 'number' && Number.isFinite(elapsedMs) ? elapsedMs : 0);

    // SOP v3.1 分支 1：`S01 十字迅斩` v3.1（7 帧 cross_0..6 上挑 ↗ → 8 字折返 ↖ → 重劈 ↘ → 130ms 身前低位残心 + 2 套原向子特效 P1<P2 + 剑气微前突 + 2 处同步顿帧）
    if (sk === 'cross_slash' && getSkillVersionModeGlobal('cross_slash') === 'v2') {
      const v2 = evalS01V2State(tMs, dir, 0, 0, clampCb, f);
      const s = v2.sched;
      const vfxStartWall = s.tStart[1];
      const vfxCoreEndWall = s.tStart[5] + s.totalHitstopMs;
      const vfxEndWall = s.p2EndActionMs + s.totalHitstopMs;
      const climaxWall = s.tStart[3] + 20 + s.hitNotifies[0].freezeMs;
      return {
        skillKey: sk,
        skillVersionMode: 'v2',
        aetherMode: getAetherModeGlobal(),
        elapsedMs: tMs,
        actionTimeMs: v2.actionTimeMs,
        inSharedHitstop: v2.inSharedHitstop,
        hitstopLabel: v2.hitstopLabel,
        hitstopRemainingMs: v2.hitstopRemainingMs,
        hitstopScope: v2.inSharedHitstop ? 'hero_and_vfx' : '',
        combatTimeScale: v2.inSharedHitstop ? 0 : 1,
        projTimeScale: v2.inSharedHitstop ? 0 : 1,
        surgePx: v2.surgePx,
        activeSubVfxNames: v2.activeSubVfxNames,
        activeSubVfxKeys: v2.activeSubVfxKeys,
        totalMs: s.totalMs,
        totalDur: s.totalMs / 1000,
        dx: v2.dx,
        dy: v2.dy,
        rawDx: v2.rawDx,
        netDist: Math.round(68 * s.dashScale + s.brakeSlide),
        zLift: 0,
        shadowScale: 1.0,
        frameKey: v2.frameKey,
        phase: v2.phase,
        phaseProgress: v2.phaseProgress,
        climaxProgress: clamp(climaxWall / Math.max(1, s.totalMs), 0.12, 0.90),
        afterimages: [],
        windupMs: s.windupMs,
        activeMs: s.activeSpanMs,
        trailMs: Math.max(0, vfxEndWall - vfxCoreEndWall),
        brakeMs: s.brakeMs,
        vfxStartMs: vfxStartWall,
        vfxCoreEndMs: vfxCoreEndWall,
        vfxEndMs: vfxEndWall,
        windupS: s.windupMs / 1000,
        activeS: s.activeSpanMs / 1000,
        trailS: Math.max(0, vfxEndWall - vfxCoreEndWall) / 1000,
        vfxStart: vfxStartWall / 1000,
        vfxCoreEnd: vfxCoreEndWall / 1000,
        vfxEnd: vfxEndWall / 1000,
      };
    }

    // SOP v3.0 分支 2：`S02 真空裂风波` v3.0（顺手 7 帧外挥 hero_v2_wave_0..6 + 130ms 残心定势 + 同向 scaleY=+1 P1-H + P2-H 38°斜横单弯月 + 分级顿帧）
    if (sk === 'sonic_blade_wave' && getSkillVersionModeGlobal('sonic_blade_wave') === 'v2') {
      const v2 = evalS02V2State(tMs, dir, 0, 0, clampCb, f);
      const s = v2.sched;
      const vfxStartWall = s.p1StartMs;
      const vfxCoreEndWall = s.p2StartMs + s.p2CruiseDurMs + s.totalProjHitstopMs;
      const vfxEndWall = s.p2EndActionMs + s.totalProjHitstopMs;
      const climaxWall = s.p2StartMs + Math.round(s.p2DurMs * 0.42) + s.hitNotifies[0].freezeMs;
      return {
        skillKey: sk,
        skillVersionMode: 'v2',
        aetherMode: getAetherModeGlobal(),
        elapsedMs: tMs,
        actionTimeMs: v2.actionTimeMs,
        projActionTimeMs: v2.projActionTimeMs,
        inSharedHitstop: v2.inSharedHitstop,
        hitstopLabel: v2.hitstopLabel,
        hitstopRemainingMs: v2.hitstopRemainingMs,
        hitstopScope: v2.hitstopScope,
        combatTimeScale: v2.combatTimeScale,
        projTimeScale: v2.projTimeScale,
        surgePx: v2.surgePx,
        activeSubVfxNames: v2.activeSubVfxNames,
        activeSubVfxKeys: v2.activeSubVfxKeys,
        totalMs: s.totalMs,
        totalDur: s.totalMs / 1000,
        dx: v2.dx,
        dy: v2.dy,
        rawDx: v2.rawDx,
        netDist: Math.round(74 * s.dashScale + s.brakeSlide),
        zLift: 0,
        shadowScale: 1.0,
        frameKey: v2.frameKey,
        phase: v2.phase,
        phaseProgress: v2.phaseProgress,
        climaxProgress: clamp(climaxWall / Math.max(1, s.totalMs), 0.12, 0.90),
        afterimages: [],
        windupMs: s.windupMs,
        activeMs: s.activeSpanMs,
        trailMs: Math.max(0, vfxEndWall - vfxCoreEndWall),
        brakeMs: s.brakeMs,
        vfxStartMs: vfxStartWall,
        vfxCoreEndMs: vfxCoreEndWall,
        vfxEndMs: vfxEndWall,
        windupS: s.windupMs / 1000,
        activeS: s.activeSpanMs / 1000,
        trailS: Math.max(0, vfxEndWall - vfxCoreEndWall) / 1000,
        vfxStart: vfxStartWall / 1000,
        vfxCoreEnd: vfxCoreEndWall / 1000,
        vfxEnd: vfxEndWall / 1000,
      };
    }

    // SOP v2.10 分支 3：`S03 苍风旋进斩` v2.2（微流 → 背身向内聚拢 P1-Gather → 错拍双环外炸 P2+P3 → 145ms 残心定势）
    if (sk === 'cyclone_advance' && getSkillVersionModeGlobal('cyclone_advance') === 'v2') {
      const v2 = evalS03V2State(tMs, dir, 0, 0, clampCb, f);
      const s = v2.sched;
      const vfxStartWall = s.p1StartMs;
      const vfxCoreEndWall = s.tStart[6] + s.totalHitstopMs;
      const vfxEndWall = s.p3EndActionMs + s.totalHitstopMs;
      const climaxWall = s.tStart[5] + 20 + s.preClimaxHitstopMs;
      return {
        skillKey: sk,
        skillVersionMode: 'v2',
        aetherMode: getAetherModeGlobal(),
        elapsedMs: tMs,
        actionTimeMs: v2.actionTimeMs,
        inSharedHitstop: v2.inSharedHitstop,
        hitstopLabel: v2.hitstopLabel,
        hitstopRemainingMs: v2.hitstopRemainingMs,
        hitstopScope: v2.inSharedHitstop ? 'hero_and_vfx' : '',
        combatTimeScale: v2.inSharedHitstop ? 0 : 1,
        projTimeScale: v2.inSharedHitstop ? 0 : 1,
        surgePx: 0,
        activeSubVfxNames: v2.activeSubVfxNames,
        activeSubVfxKeys: v2.activeSubVfxKeys,
        totalMs: s.totalMs,
        totalDur: s.totalMs / 1000,
        dx: v2.dx,
        dy: v2.dy,
        rawDx: v2.rawDx,
        netDist: Math.round(68 * s.dashScale + s.brakeSlide),
        zLift: 0,
        shadowScale: 1.0,
        frameKey: v2.frameKey,
        phase: v2.phase,
        phaseProgress: v2.phaseProgress,
        climaxProgress: clamp(climaxWall / Math.max(1, s.totalMs), 0.12, 0.90),
        afterimages: [],
        windupMs: s.windupMs,
        activeMs: s.activeSpanMs,
        trailMs: Math.max(0, vfxEndWall - vfxCoreEndWall),
        brakeMs: s.brakeMs,
        vfxStartMs: vfxStartWall,
        vfxCoreEndMs: vfxCoreEndWall,
        vfxEndMs: vfxEndWall,
        windupS: s.windupMs / 1000,
        activeS: s.activeSpanMs / 1000,
        trailS: Math.max(0, vfxEndWall - vfxCoreEndWall) / 1000,
        vfxStart: vfxStartWall / 1000,
        vfxCoreEnd: vfxCoreEndWall / 1000,
        vfxEnd: vfxEndWall / 1000,
      };
    }

    // SOP v3.5 分支 4：`S04 秋沙连刺雨` v3.2（15 拍推进活塞 flurry_v32_0..5 + flurry_6/7/8 + +44px 受控前压 + 6 道薄锐单道前突接力 + 末击 B1 1.18x/45ms 同顿 + 精炼独立受击星芒）
    if (sk === 'sword_rain_flurry' && getSkillVersionModeGlobal('sword_rain_flurry') === 'v2') {
      const v2 = evalS04V2State(tMs, dir, 0, 0, clampCb, f);
      const s = v2.sched;
      const vfxStartWall = s.relayStartMs;
      const vfxCoreEndWall = s.tStart[12] + s.totalHitstopMs;
      const vfxEndWall = s.relayEndActionMs + s.totalHitstopMs;
      const climaxWall = s.tStart[11] + Math.round(s.holds[11] * 0.35) + 12 + s.preFinisherHitstopMs;
      return {
        skillKey: sk,
        skillVersionMode: 'v2',
        aetherMode: getAetherModeGlobal(),
        elapsedMs: tMs,
        actionTimeMs: v2.actionTimeMs,
        inSharedHitstop: v2.inSharedHitstop,
        hitstopLabel: v2.hitstopLabel,
        hitstopRemainingMs: v2.hitstopRemainingMs,
        hitstopScope: v2.inSharedHitstop ? 'hero_and_vfx' : '',
        combatTimeScale: v2.inSharedHitstop ? 0 : 1,
        projTimeScale: v2.inSharedHitstop ? 0 : 1,
        surgePx: 0,
        activeSubVfxNames: v2.activeSubVfxNames,
        activeSubVfxKeys: v2.activeSubVfxKeys,
        activeThrustCount: v2.activeThrustCount,
        thrustSeries: v2.thrustSeries,
        totalMs: s.totalMs,
        totalDur: s.totalMs / 1000,
        dx: v2.dx,
        dy: v2.dy,
        rawDx: v2.rawDx,
        netDist: Math.round(42 * s.dashScale + s.brakeSlide),
        zLift: 0,
        shadowScale: 1.0,
        frameKey: v2.frameKey,
        phase: v2.phase,
        phaseProgress: v2.phaseProgress,
        climaxProgress: clamp(climaxWall / Math.max(1, s.totalMs), 0.12, 0.90),
        afterimages: [],
        windupMs: s.windupMs,
        activeMs: s.activeSpanMs,
        trailMs: Math.max(0, vfxEndWall - vfxCoreEndWall),
        brakeMs: s.brakeMs,
        vfxStartMs: vfxStartWall,
        vfxCoreEndMs: vfxCoreEndWall,
        vfxEndMs: vfxEndWall,
        windupS: s.windupMs / 1000,
        activeS: s.activeSpanMs / 1000,
        trailS: Math.max(0, vfxEndWall - vfxCoreEndWall) / 1000,
        vfxStart: vfxStartWall / 1000,
        vfxCoreEnd: vfxCoreEndWall / 1000,
        vfxEnd: vfxEndWall / 1000,
      };
    }

    // SOP v3.0 分支 5：`S05 天翔连环破` v3.0（9 帧 aether_0..8 + aether_5 俯冲触零砸地 + aether_6 145ms 残心定势 + 同步顿帧）
    if (sk === 'aether_knight_waltz' && getAetherModeGlobal() === 'v2') {
      const v2 = evalS05V2State(tMs, dir, 0, 0, clampCb, f);
      const s = v2.sched;
      const vfxStartWall = s.tStart[1];
      const vfxCoreEndWall = s.tStart[7] + s.totalHitstopMs;
      const vfxEndWall = s.p3EndActionMs + s.totalHitstopMs;
      const climaxWall = s.p3ImpactStartMs + 10 + (s.hitNotifies[0].freezeMs + s.hitNotifies[1].freezeMs + s.hitNotifies[2].freezeMs);
      return {
        skillKey: sk,
        skillVersionMode: 'v2',
        aetherMode: 'v2',
        elapsedMs: tMs,
        actionTimeMs: v2.actionTimeMs,
        inSharedHitstop: v2.inSharedHitstop,
        hitstopLabel: v2.hitstopLabel,
        hitstopRemainingMs: v2.hitstopRemainingMs,
        hitstopScope: v2.inSharedHitstop ? 'hero_and_vfx' : '',
        combatTimeScale: v2.inSharedHitstop ? 0 : 1,
        projTimeScale: v2.inSharedHitstop ? 0 : 1,
        surgePx: 0,
        activeSubVfxNames: v2.activeSubVfxNames,
        activeSubVfxKeys: v2.activeSubVfxKeys,
        totalMs: s.totalMs,
        totalDur: s.totalMs / 1000,
        dx: v2.dx,
        dy: v2.dy,
        rawDx: v2.rawDx,
        netDist: Math.round(152 * s.dashScale + s.brakeSlide),
        zLift: v2.zLift,
        shadowScale: v2.shadowScale,
        frameKey: v2.frameKey,
        phase: v2.phase,
        phaseProgress: v2.phaseProgress,
        climaxProgress: clamp(climaxWall / Math.max(1, s.totalMs), 0.12, 0.90),
        afterimages: v2.afterimages,
        windupMs: s.windupMs,
        activeMs: s.activeSpanMs,
        trailMs: Math.max(0, vfxEndWall - vfxCoreEndWall),
        brakeMs: s.brakeMs,
        vfxStartMs: vfxStartWall,
        vfxCoreEndMs: vfxCoreEndWall,
        vfxEndMs: vfxEndWall,
        windupS: s.windupMs / 1000,
        activeS: s.activeSpanMs / 1000,
        trailS: Math.max(0, vfxEndWall - vfxCoreEndWall) / 1000,
        vfxStart: vfxStartWall / 1000,
        vfxCoreEnd: vfxCoreEndWall / 1000,
        vfxEnd: vfxEndWall / 1000,
      };
    }

    const windupMs = Math.max(0, f.windupMs);
    const activeMs = Math.max(160, f.activeMs);
    const trailMs = Math.max(0, f.vfxTrailMs);
    const brakeMs = Math.max(90, Math.min(220, trailMs > 0 ? Math.round(trailMs * 0.65) : 110));
    const vfxStartMs = Math.max(0, windupMs + (f.vfxDelayMs || 0));
    const vfxCoreEndMs = vfxStartMs + activeMs;
    const vfxEndMs = vfxCoreEndMs + trailMs;
    const totalMs = Math.max(windupMs + activeMs + brakeMs, vfxEndMs) + 35;

    const dashDist = Math.max(0, f.dashDist);
    const brakeSlide = Math.max(0, f.brakeSlide);

    let rawDx = 0;
    let dy = 0;
    let zLift = 0;
    let phase = 'windup';
    let phaseProgress = 0;
    let frameKey = 'idle_calm_0';
    const afterimages = [];

    const activeEndMs = windupMs + activeMs;
    const brakeEndMs = activeEndMs + brakeMs;

    if (tMs <= windupMs) {
      phase = 'windup';
      phaseProgress = windupMs > 1 ? clamp(tMs / windupMs, 0, 1) : 1;
      rawDx = 0;
      dy = 0;
      zLift = 0;
      if (sk === 'cross_slash') frameKey = 'cross_0';
      else if (sk === 'sonic_blade_wave') frameKey = 'combo_2';
      else if (sk === 'cyclone_advance') frameKey = 'whirlwind_0';
      else if (sk === 'sword_rain_flurry') frameKey = 'thrust_0';
      else if (sk === 'aether_knight_waltz') frameKey = 'aether_0';
      else if (sk === 'fan_blade_volley') frameKey = 'combo_0';
      else if (sk === 'vanguard_wedge_charge') frameKey = 'thrust_0';
      else if (sk === 'zigzag_phantom_blitz') frameKey = 'thrust_0';
      else if (sk === 'hover_whirl_disc') frameKey = 'whirlwind_0';
      else if (sk === 'radial_starburst_pulse') frameKey = 'pulse_0';
    } else if (tMs <= activeEndMs) {
      phase = 'active';
      const ap = clamp((tMs - windupMs) / activeMs, 0, 1);
      phaseProgress = ap;

      if (sk === 'cross_slash') {
        rawDx = dashDist * easeOutQuad(ap);
        if (ap < 0.24) frameKey = 'cross_1';
        else if (ap < 0.48) frameKey = 'cross_2';
        else if (ap < 0.74) frameKey = 'cross_3';
        else frameKey = 'cross_4';
      } else if (sk === 'sonic_blade_wave') {
        rawDx = dashDist * easeOutCubic(ap);
        frameKey = ap < 0.50 ? 'sweep_0' : 'sweep_1';
      } else if (sk === 'cyclone_advance') {
        rawDx = dashDist * easeOutQuad(ap);
        const wi = 1 + Math.min(5, Math.floor(ap * 6));
        frameKey = 'whirlwind_' + wi;
      } else if (sk === 'sword_rain_flurry') {
        if (ap < 0.68) {
          const sub = ap / 0.68;
          rawDx = dashDist * 0.72 * easeOutQuad(sub);
          const ti = 1 + (Math.floor(sub * 5) % 3); // 高频快切 thrust_1..3
          frameKey = 'thrust_' + ti;
          // 2 尊钢青高频残影紧随身后
          afterimages.push({ dx: dir * Math.max(0, rawDx - 16), dy: 0, zLift: 0, frameKey: 'thrust_1', alpha: 0.34, tint: '#79b2dc' });
          afterimages.push({ dx: dir * Math.max(0, rawDx - 32), dy: 0, zLift: 0, frameKey: 'thrust_2', alpha: 0.18, tint: '#5a8fb8' });
        } else {
          const sub = (ap - 0.68) / 0.32;
          rawDx = dashDist * (0.72 + 0.28 * easeOutCubic(sub));
          // 螺旋锥主爆发期 (520–680ms) 全程保持 thrust_2 (+12.9°) 贯刺，末端才收至 thrust_4
          frameKey = sub < 0.90 ? 'thrust_2' : 'thrust_4';
        }
      } else if (sk === 'aether_knight_waltz') {
        // 真实三维腾跃：挑跃 (+65, Z↑42) → 90° 竖轮空翻 (+42, Z 42→32) → 俯冲着地 (+48, Z↓0)
        if (ap < 0.30) {
          const s = ap / 0.30;
          rawDx = dashDist * 0.42 * easeOutQuad(s);
          zLift = 42 * easeOutQuad(s);
          frameKey = s < 0.50 ? 'aether_1' : 'aether_2';
        } else if (ap < 0.66) {
          const s = (ap - 0.30) / 0.36;
          rawDx = dashDist * (0.42 + 0.27 * s);
          zLift = 42 - 10 * s + Math.sin(s * Math.PI) * 4;
          frameKey = s < 0.50 ? 'aether_3' : 'aether_4';
          afterimages.push({ dx: dir * Math.max(0, rawDx - 18), dy: 0, zLift: zLift + 4, frameKey: 'aether_3', alpha: 0.30, tint: '#7fb5de' });
        } else {
          const s = (ap - 0.66) / 0.34;
          rawDx = dashDist * (0.69 + 0.31 * easeInCubic(s));
          zLift = 32 * (1 - easeInCubic(s));
          frameKey = s < 0.55 ? 'aether_5' : 'aether_6';
          afterimages.push({ dx: dir * Math.max(0, rawDx - 16), dy: 0, zLift: zLift + 10, frameKey: 'aether_5', alpha: 0.28, tint: '#7fb5de' });
        }
      } else if (sk === 'fan_blade_volley') {
        rawDx = dashDist * easeOutQuad(ap);
        frameKey = 'sweep_2';
      } else if (sk === 'vanguard_wedge_charge') {
        rawDx = dashDist * easeOutQuad(ap);
        const ci = Math.min(2, Math.floor(ap * 3));
        frameKey = 'charge_' + ci;
        afterimages.push({ dx: dir * Math.max(0, rawDx - 20), dy: 0, zLift: 0, frameKey: 'charge_1', alpha: 0.30, tint: '#79b2dc' });
        afterimages.push({ dx: dir * Math.max(0, rawDx - 40), dy: 0, zLift: 0, frameKey: 'charge_0', alpha: 0.16, tint: '#5a8fb8' });
      } else if (sk === 'zigzag_phantom_blitz') {
        // 真实三段锐角二维折线位移：(+68,-26) → (+62,+46) → (+56,-20)，按 dashDist/186 等比缩放
        const ratio = dashDist / 186;
        const c1x = 68 * ratio, c1y = -26 * ratio;
        const c2x = 130 * ratio, c2y = 20 * ratio;
        const c3x = 186 * ratio, c3y = 0;
        if (ap < 1 / 3) {
          const s = ap * 3;
          rawDx = c1x * easeOutQuad(s);
          dy = c1y * easeOutQuad(s);
          frameKey = 'charge_1';
          afterimages.push({ dx: 0, dy: 0, zLift: 0, frameKey: 'thrust_0', alpha: 0.42, tint: '#79b2dc' });
        } else if (ap < 2 / 3) {
          const s = (ap - 1 / 3) * 3;
          rawDx = lerp(c1x, c2x, easeOutQuad(s));
          dy = lerp(c1y, c2y, easeOutQuad(s));
          frameKey = 'cross_3';
          afterimages.push({ dx: 0, dy: 0, zLift: 0, frameKey: 'thrust_0', alpha: 0.26, tint: '#5a8fb8' });
          afterimages.push({ dx: dir * c1x, dy: c1y, zLift: 0, frameKey: 'charge_1', alpha: 0.46, tint: '#86bee6' });
        } else {
          const s = (ap - 2 / 3) * 3;
          rawDx = lerp(c2x, c3x, easeOutQuad(s));
          dy = lerp(c2y, c3y, easeOutQuad(s));
          frameKey = 'cross_1';
          afterimages.push({ dx: 0, dy: 0, zLift: 0, frameKey: 'thrust_0', alpha: 0.18, tint: '#5a8fb8' });
          afterimages.push({ dx: dir * c1x, dy: c1y, zLift: 0, frameKey: 'charge_1', alpha: 0.30, tint: '#79b2dc' });
          afterimages.push({ dx: dir * c2x, dy: c2y, zLift: 0, frameKey: 'cross_3', alpha: 0.48, tint: '#86bee6' });
        }
      } else if (sk === 'hover_whirl_disc') {
        // 前 205ms 旋腕斜甩 +34px，之后主角提前自由回正 combo_4，飞轮独立在远处悬停绞杀！
        const flingP = clamp((tMs - windupMs) / Math.min(205, activeMs * 0.45), 0, 1);
        rawDx = dashDist * easeOutQuad(flingP);
        frameKey = flingP < 0.92 ? 'sweep_3' : 'combo_4';
      } else if (sk === 'radial_starburst_pulse') {
        rawDx = dashDist * easeOutQuad(ap);
        frameKey = ap < 0.35 ? 'pulse_1' : 'pulse_2';
      }
    } else if (tMs <= brakeEndMs) {
      phase = 'brake';
      const bp = clamp((tMs - activeEndMs) / brakeMs, 0, 1);
      phaseProgress = bp;
      rawDx = dashDist + brakeSlide * easeOutCubic(bp);
      dy = 0;
      zLift = 0;
      if (sk === 'cross_slash') frameKey = 'cross_5';
      else if (sk === 'sonic_blade_wave') frameKey = 'combo_4';
      else if (sk === 'cyclone_advance') frameKey = 'whirlwind_7';
      else if (sk === 'sword_rain_flurry') frameKey = bp < 0.5 ? 'thrust_5' : 'thrust_6';
      else if (sk === 'aether_knight_waltz') frameKey = 'aether_7';
      else if (sk === 'fan_blade_volley') frameKey = 'combo_4';
      else if (sk === 'vanguard_wedge_charge') frameKey = 'charge_3';
      else if (sk === 'zigzag_phantom_blitz') {
        frameKey = 'cross_5';
        const fade = Math.max(0, 1 - bp);
        const ratio = dashDist / 186;
        afterimages.push({ dx: dir * 68 * ratio, dy: -26 * ratio, zLift: 0, frameKey: 'charge_1', alpha: 0.24 * fade, tint: '#79b2dc' });
        afterimages.push({ dx: dir * 130 * ratio, dy: 20 * ratio, zLift: 0, frameKey: 'cross_3', alpha: 0.34 * fade, tint: '#86bee6' });
      }
      else if (sk === 'hover_whirl_disc') frameKey = 'combo_4';
      else if (sk === 'radial_starburst_pulse') frameKey = 'pulse_3';
    } else {
      phase = 'recover';
      phaseProgress = clamp((tMs - brakeEndMs) / Math.max(1, totalMs - brakeEndMs), 0, 1);
      rawDx = dashDist + brakeSlide;
      dy = 0;
      zLift = 0;
      if (sk === 'cross_slash') frameKey = 'cross_5';
      else if (sk === 'sonic_blade_wave') frameKey = 'combo_4';
      else if (sk === 'cyclone_advance') frameKey = 'whirlwind_7';
      else if (sk === 'sword_rain_flurry') frameKey = 'thrust_7';
      else if (sk === 'aether_knight_waltz') frameKey = 'aether_7';
      else if (sk === 'fan_blade_volley') frameKey = 'combo_4';
      else if (sk === 'vanguard_wedge_charge') frameKey = 'charge_3';
      else if (sk === 'zigzag_phantom_blitz') frameKey = 'cross_5';
      else if (sk === 'hover_whirl_disc') frameKey = 'combo_4';
      else if (sk === 'radial_starburst_pulse') frameKey = 'pulse_3';
    }

    let signedDx = dir * rawDx;
    let outDy = dy;
    if (clampCb) {
      const clamped = clampCb(signedDx, outDy);
      if (clamped && typeof clamped === 'object') {
        if (typeof clamped.dx === 'number' && Number.isFinite(clamped.dx)) signedDx = clamped.dx;
        else if (typeof clamped.x === 'number' && Number.isFinite(clamped.x)) signedDx = clamped.x;
        if (typeof clamped.dy === 'number' && Number.isFinite(clamped.dy)) outDy = clamped.dy;
        else if (typeof clamped.y === 'number' && Number.isFinite(clamped.y)) outDy = clamped.y;
      }
      for (let i = 0; i < afterimages.length; i++) {
        const ai = afterimages[i];
        const ac = clampCb(ai.dx, ai.dy);
        if (ac && typeof ac === 'object') {
          if (typeof ac.dx === 'number' && Number.isFinite(ac.dx)) ai.dx = ac.dx;
          else if (typeof ac.x === 'number' && Number.isFinite(ac.x)) ai.dx = ac.x;
          if (typeof ac.dy === 'number' && Number.isFinite(ac.dy)) ai.dy = ac.dy;
          else if (typeof ac.y === 'number' && Number.isFinite(ac.y)) ai.dy = ac.y;
        }
      }
    }

    // 脚影留地随离地高度 Z 同步缩淡：1.0 → 0.68 → 1.0
    const shadowScale = Number((1 - 0.32 * clamp(zLift / 42, 0, 1)).toFixed(3));

    // 各招最佳高潮展示进度（供实验室「高潮帧」与巡演亮点使用）
    const climaxFracMap = {
      cross_slash: 0.56,
      sonic_blade_wave: 0.52,
      cyclone_advance: 0.48,
      sword_rain_flurry: 0.74,
      aether_knight_waltz: 0.50,
      fan_blade_volley: 0.54,
      vanguard_wedge_charge: 0.48,
      zigzag_phantom_blitz: 0.68,
      hover_whirl_disc: 0.52,
      radial_starburst_pulse: 0.32,
    };
    const climaxMs = vfxStartMs + activeMs * (climaxFracMap[sk] || 0.45);

    return {
      skillKey: sk,
      skillVersionMode: getSkillVersionModeGlobal(sk),
      aetherMode: getAetherModeGlobal(),
      elapsedMs: tMs,
      actionTimeMs: tMs,
      inSharedHitstop: false,
      hitstopLabel: '',
      hitstopRemainingMs: 0,
      hitstopScope: '',
      combatTimeScale: 1,
      projTimeScale: 1,
      surgePx: 0,
      activeSubVfxNames: [],
      activeSubVfxKeys: [],
      totalMs,
      totalDur: totalMs / 1000,
      dx: signedDx,
      dy: outDy,
      rawDx,
      netDist: dashDist + brakeSlide,
      zLift,
      shadowScale,
      frameKey,
      phase,
      phaseProgress,
      climaxProgress: clamp(climaxMs / Math.max(1, totalMs), 0.08, 0.92),
      afterimages,
      windupMs,
      activeMs,
      trailMs,
      brakeMs,
      vfxStartMs,
      vfxCoreEndMs,
      vfxEndMs,
      windupS: windupMs / 1000,
      activeS: activeMs / 1000,
      trailS: trailMs / 1000,
      vfxStart: vfxStartMs / 1000,
      vfxCoreEnd: vfxCoreEndMs / 1000,
      vfxEnd: vfxEndMs / 1000,
    };
  }

  const SWORD_SKILL_TIMELINES = {};
  for (let i = 0; i < SWORD_10_SKILLS.length; i++) {
    const s = SWORD_10_SKILLS[i];
    const m = evalSkillFeelMotion(s.id, 0, 1, null, DEFAULT_SKILL_FEEL[s.id]);
    SWORD_SKILL_TIMELINES[s.id] = {
      code: s.code,
      totalMs: m.totalMs,
      totalDur: m.totalDur,
      windupMs: m.windupMs,
      activeMs: m.activeMs,
      trailMs: m.trailMs,
      vfxStartMs: m.vfxStartMs,
      vfxEndMs: m.vfxEndMs,
      peakProgress: m.climaxProgress,
    };
  }

  function formatFeelBody(f) {
    return (
      `#F1前摇=${Math.round(f.windupMs)}ms ` +
      `#F2前冲=${Math.round(f.dashDist)}px ` +
      `#F3挥招=${Math.round(f.activeMs)}ms ` +
      `#F4滑步=${Math.round(f.brakeSlide)}px ` +
      `#F5起播偏移=${Math.round(f.vfxDelayMs)}ms ` +
      `#F6水平偏移=${Math.round(f.vfxOffsetX)}px ` +
      `#F7垂直偏移=${Math.round(f.vfxOffsetY)}px ` +
      `#F8尾帧淡出=${Math.round(f.vfxTrailMs)}ms ` +
      `#F9攻方顿帧=${Math.round(f.atkHitstopMs)}ms ` +
      `#F10受击顿帧=${Math.round(f.tgtHitstopMs)}ms ` +
      `#F11击退=${Math.round(f.knockback)} ` +
      `#F12爆点距=${Math.round(f.blastDist)}px` +
      (typeof f.surgeDist === 'number' && f.surgeDist > 0 ? ` #F13微前突=${Math.round(f.surgeDist)}px` : '')
    );
  }

  function formatSkillFeelString(skillKey, feel) {
    const k = resolveNormSkillKey(skillKey);
    const f = Object.assign({}, DEFAULT_SKILL_FEEL[k], feel || {});
    return `SkillFeel[${k}]: ${formatFeelBody(f)}`;
  }

  function formatTuningBody(cfg) {
    return (
      `#1尺寸=${Number(cfg.scale).toFixed(2)} ` +
      `#2混合=${cfg.blendMode} ` +
      `#3透明=${Number(cfg.alpha).toFixed(2)} ` +
      `#4明度=${Number(cfg.brightness).toFixed(2)} ` +
      `#5对比=${Number(cfg.contrast).toFixed(2)} ` +
      `#6饱和=${Number(cfg.saturate).toFixed(2)} ` +
      `#7色相=${Math.round(cfg.hueShift)}° ` +
      `#8色温=${Math.round(cfg.warmth)} ` +
      `#9暗边=${Number(cfg.darkEdgeTrim).toFixed(2)} ` +
      `#10压扁=${Number(cfg.perspY).toFixed(2)} ` +
      `#11错切=${Number(cfg.skewX).toFixed(2)} ` +
      `倾角=${Math.round(cfg.rotDeg)}° ` +
      `高度=${Math.round(cfg.yOffset)}px ` +
      `地光=${Number(cfg.groundGlow).toFixed(2)}`
    );
  }

  function formatSkillTuningString(skillKey, t) {
    const k = resolveNormSkillKey(skillKey);
    const cfg = Object.assign({}, DEFAULT_SKILL_TUNING[k], t || {});
    return `VFXTuning[${k}]: ${formatTuningBody(cfg)}`;
  }

  function formatAllTuningString(allMap) {
    const lines = [];
    for (let i = 0; i < SWORD_10_SKILLS.length; i++) {
      const k = SWORD_10_SKILLS[i].id;
      lines.push(formatSkillTuningString(k, allMap && allMap[k]));
    }
    return lines.join('\n');
  }

  function formatFullSkillTuning(skillKey, feel, visual) {
    const k = resolveNormSkillKey(skillKey);
    const f = Object.assign({}, DEFAULT_SKILL_FEEL[k], feel || {});
    const v = Object.assign({}, DEFAULT_SKILL_TUNING[k], visual || {});
    return `SkillTuning[${k}]: ${formatFeelBody(f)} | ${formatTuningBody(v)}`;
  }

  function formatAllFullTuning(allFeel, allVisual) {
    const lines = [];
    for (let i = 0; i < SWORD_10_SKILLS.length; i++) {
      const k = SWORD_10_SKILLS[i].id;
      lines.push(formatFullSkillTuning(k, allFeel && allFeel[k], allVisual && allVisual[k]));
    }
    return lines.join('\n');
  }

  function formatTuningString(t) {
    const cfg = Object.assign({}, DEFAULT_VFX_TUNING, t || {});
    return `VFXTuning: ${formatTuningBody(cfg)}`;
  }

  const exported = {
    createVFXManager,
    SWORD_10_SKILLS,
    SKILL_CLASSES,
    SWORD_SKILL_TIMELINES,
    SWORD_FLIPBOOK_SPECS,
    SOP_V2_ASSET_SPECS,
    SOP_V2_UPGRADED_SKILLS,
    S05_V2_ASSET_SPECS,
    S01_V2_ANIM_NOTIFY_TABLE,
    S02_V2_ANIM_NOTIFY_TABLE,
    S03_V2_ANIM_NOTIFY_TABLE,
    S04_V2_ANIM_NOTIFY_TABLE,
    S05_V2_ANIM_NOTIFY_TABLE,
    SKILL_FEEL_LIMITS,
    DEFAULT_SKILL_FEEL,
    DEFAULT_SKILL_TUNING,
    DEFAULT_VFX_TUNING,
    VFX_BLEND_MODES,
    setSkillVersionMode: setSkillVersionModeGlobal,
    getSkillVersionMode: getSkillVersionModeGlobal,
    getAllSkillVersionModes: getAllSkillVersionModesGlobal,
    setAetherMode: setAetherModeGlobal,
    getAetherMode: getAetherModeGlobal,
    evalSkillFeelMotion,
    formatSkillFeelString,
    formatFullSkillTuning,
    formatAllFullTuning,
    formatSkillTuningString,
    formatAllTuningString,
    formatTuningString,
    gradeImageDataPixels,
    isFlipbookReady,
    setFlipbookBankForTest,
  };

  if (typeof globalScope !== 'undefined') {
    globalScope.HeroDemoVFX = exported;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
