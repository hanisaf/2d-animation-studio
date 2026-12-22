// studio/studio.js: Safadi Animation Studio.
//
// Reads every asset manifest in registry.js, then offers three browsers (an asset's code loads when it is first shown):
//   Scenes      play / scrub / step, shot timeline, audio preview, export the scene or the whole movie to MP4
//   Docs        every asset's README (description, script, API) beside it, cross-linked; project docs in the sidebar
//   Characters  any registered pose big (on paper or standing in a location at true scale), or the full model sheet
//   Locations   fly a free perspective camera through the set (presets, sliders, mouse, keys), copy the camera as code,
//               drop a character on the stage mark for scale
// With ?render the page only exposes the API the Node renderer uses (renderAt, renderSheet, setScene, sceneInfo).

(async () => {
  const $ = s => document.querySelector(s);
  await loadManifests();                                             // every series.js and asset.js; code loads on demand

  const canvas = $('#out'), compareCanvas = $('#out-compare'), stageEl = $('.stage');
  X = canvas.getContext('2d');
  await Promise.race([Promise.all([
    document.fonts.load('500 50px Fredoka'), document.fonts.load('600 50px Fredoka'), document.fonts.load('700 50px Fredoka'),
    document.fonts.load('50px "Luckiest Guy"'), document.fonts.load('500 50px "Fira Mono"'),
  ]), new Promise(r => setTimeout(r, 6000))]);

  // ---------- comic image cache & resolver (shared by interactive studio and ?render) ----------
  const _comicImgCache = new Map();
  function loadComicImg(src, { bust = false } = {}) {
    if (!src) return Promise.resolve(null);
    const key = bust ? `${src}${src.includes('?') ? '&' : '?'}t=${Date.now()}` : src;
    if (!bust && _comicImgCache.has(src)) return _comicImgCache.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = key;
    });
    _comicImgCache.set(src, p);
    return p;
  }
  async function resolveComicPageImages(comicDef, pageIndex, takeId = 'approved') {
    const layout = computePageLayout(comicDef, pageIndex);
    const manifest = COMIC_ILLUSTRATIONS[comicDef.id];
    const pageData = manifest?.pages?.[layout.pageId] || null;
    const takes = pageData?.takes || [];
    let pageSrc = null;
    if (pageData) {
      if (takeId && takeId !== 'approved') {
        pageSrc = takes.find(t => t.id === takeId)?.image || pageData.image || null;
      } else {
        pageSrc = pageData.image || null;
      }
    }
    const pageImg = pageSrc ? await loadComicImg(pageSrc) : null;
    const panels = {};
    let panelCount = 0;
    for (const [pid, pdata] of Object.entries(pageData?.panels || {})) {
      const psrc = (takeId && takeId !== 'approved' ? pdata.takes?.find(t => t.id === takeId)?.image : null) || pdata.image;
      const pimg = psrc ? await loadComicImg(psrc) : null;
      if (pimg) { panels[pid] = pimg; panelCount++; }
    }
    const mode = manifest?.mode || (panelCount > 0 ? 'panel' : 'page');
    return { page: pageImg, panels, mode, hasIllustrated: Boolean(pageImg || panelCount > 0), takes, pageData };
  }

  // ---------- renderer API (used by render.mjs & scripts/build_comic.mjs) ----------
  const q = new URLSearchParams(location.search);
  const parseBool = v => !(v === '0' || v === 'false' || v === 'off');
  const parseIntroParam = v => {
    if (v == null) return undefined;
    const s = String(v).toLowerCase();
    if (s === '0' || s === 'false' || s === 'off') return false;
    if (s === 'title') return { showTitle: true };
    if (s === 'storybook') return { style: 'storybook' };
    if (s === 'storybook-title' || s === 'storybook_title') return { style: 'storybook', showTitle: true };
    return true;
  };
  let introQuery = q.has('intro') ? parseIntroParam(q.get('intro')) : undefined;
  let introTitleQuery = q.has('title') ? q.get('title') : undefined;
  let introSubtitleQuery = q.has('subtitle') ? q.get('subtitle') : undefined;
  let introTuneQuery = q.has('introTune') ? q.get('introTune') : (q.has('tune') ? q.get('tune') : undefined);
  let introDurQuery = q.has('introDur') && Number.isFinite(+q.get('introDur')) ? +q.get('introDur') : undefined;
  let transQuery = q.has('transition') ? q.get('transition') : undefined;
  let transDurQuery = q.has('transitionDur') && Number.isFinite(+q.get('transitionDur')) ? +q.get('transitionDur') : undefined;
  let transDirQuery = q.has('transitionDir') ? q.get('transitionDir') : undefined;
  let transGridQuery = q.has('transitionGrid') ? q.get('transitionGrid') : undefined;
  const applyTransitionOverride = sc => {
    if (!sc || typeof applySceneTransition !== 'function') return sc;
    if (transQuery !== undefined) {
      const s = String(transQuery).toLowerCase().trim();
      if (!s || s === '0' || s === 'false' || s === 'off' || s === 'none' || s === 'cut') return applySceneTransition(sc, false);
      const base = sc.transitionConfig ? { ...sc.transitionConfig } : {};
      const next = { ...base, type: s };
      if (transDurQuery !== undefined) next.dur = transDurQuery;
      else if (base.type && base.type !== s) delete next.dur;
      if (transDirQuery !== undefined) next.direction = transDirQuery;
      if (transGridQuery !== undefined) next.grid = transGridQuery;
      return applySceneTransition(sc, next);
    }
    if (transDurQuery !== undefined || transDirQuery !== undefined || transGridQuery !== undefined) {
      const base = sc.transitionConfig ? { ...sc.transitionConfig } : { type: transGridQuery ? 'comic' : 'storybook' };
      if (transDurQuery !== undefined) base.dur = transDurQuery;
      if (transDirQuery !== undefined) base.direction = transDirQuery;
      if (transGridQuery !== undefined) base.grid = transGridQuery;
      return applySceneTransition(sc, base);
    }
    return sc;
  };
  const applyIntroOverride = sc => {
    if (!sc) return sc;
    if (sc.isIntroScene) {
      if ((introTitleQuery !== undefined || introSubtitleQuery !== undefined || introTuneQuery !== undefined || introDurQuery !== undefined) && typeof configureStandaloneIntro === 'function') {
        const patch = {};
        if (introTitleQuery !== undefined) patch.title = introTitleQuery;
        if (introSubtitleQuery !== undefined) patch.subtitle = introSubtitleQuery;
        if (introTitleQuery !== undefined || introSubtitleQuery !== undefined) {
          patch.showTitle = Boolean((introTitleQuery || '').trim() || (introSubtitleQuery || '').trim());
        }
        if (introTuneQuery !== undefined) patch.tune = introTuneQuery;
        if (introDurQuery !== undefined) patch.dur = introDurQuery;
        configureStandaloneIntro(sc, patch);
      }
      return sc;
    }
    if (typeof applySceneIntro !== 'function') return sc;
    if (introQuery !== undefined) {
      if (!introQuery) return applySceneIntro(sc, false);
      const o = typeof introQuery === 'object' ? { ...introQuery } : {};
      if (introTitleQuery !== undefined) o.title = introTitleQuery;
      if (introSubtitleQuery !== undefined) o.subtitle = introSubtitleQuery;
      if ((introTitleQuery && introTitleQuery.trim()) || (introSubtitleQuery && introSubtitleQuery.trim())) o.showTitle = true;
      if (introTuneQuery !== undefined) o.tune = introTuneQuery;
      if (introDurQuery !== undefined) o.dur = introDurQuery;
      return applySceneIntro(sc, o);
    }
    if (introTitleQuery !== undefined || introSubtitleQuery !== undefined || introTuneQuery !== undefined || introDurQuery !== undefined) {
      const o = sc.introConfig ? { ...sc.introConfig } : { showTitle: Boolean(introTitleQuery || introSubtitleQuery) };
      if (introTitleQuery !== undefined) o.title = introTitleQuery;
      if (introSubtitleQuery !== undefined) o.subtitle = introSubtitleQuery;
      if ((introTitleQuery && introTitleQuery.trim()) || (introSubtitleQuery && introSubtitleQuery.trim())) o.showTitle = true;
      if (introTuneQuery !== undefined) o.tune = introTuneQuery;
      if (introDurQuery !== undefined) o.dur = introDurQuery;
      return applySceneIntro(sc, o);
    }
    return sc;
  };
  const fxQuery = {};
  if (q.has('style')) fxQuery.style = _normStyle(q.get('style'));
  else if (q.has('clay')) fxQuery.style = parseBool(q.get('clay')) ? 'clay' : 'hand-drawn';
  else if (q.has('storybook')) fxQuery.style = parseBool(q.get('storybook')) ? 'storybook' : 'hand-drawn';
  if (q.has('lighting')) fxQuery.lighting = parseBool(q.get('lighting'));
  if (q.has('shadows')) fxQuery.shadows = parseBool(q.get('shadows'));
  if (!q.has('lighting') && !q.has('shadows') && q.has('m3')) {
    const v = parseBool(q.get('m3'));
    fxQuery.lighting = v; fxQuery.shadows = v;
  }
  if (q.has('motion')) fxQuery.motion = parseBool(q.get('motion'));
  else if (q.has('m2')) fxQuery.motion = parseBool(q.get('m2'));
  const applyFxOverrides = sc => {
    if (sc && Object.keys(fxQuery).length) sc._fxOverride = { ...(sc._fxOverride || {}), ...fxQuery };
    return sc;
  };
  if (Object.keys(fxQuery).length && typeof setFx === 'function') setFx(fxQuery);
  const first = ASSETS.scene[q.get('scene')] ? q.get('scene') : REGISTRY.movie[0];
  let ACTIVE_COMIC = null;
  if (q.has('render')) {
    if (q.has('comic') && ASSETS.comic[q.get('comic')]) {
      ACTIVE_COMIC = await requireComic(q.get('comic'));
    } else {
      await requireScene(first); applyIntroOverride(SCENES[first]); applyTransitionOverride(SCENES[first]); applyFxOverrides(SCENES[first]); useScene(first);
    }
  }
  window.setScene = async id => {
    if (!ASSETS.scene[id]) throw new Error('unknown scene ' + id);
    await requireScene(id); applyIntroOverride(SCENES[id]); applyTransitionOverride(SCENES[id]); applyFxOverrides(SCENES[id]); useScene(id);
    const ch = typeof sceneCanvasHeight === 'function' ? sceneCanvasHeight(SCENE) : H;
    if (canvas.width !== W || canvas.height !== ch) { canvas.width = W; canvas.height = ch; X = canvas.getContext('2d'); if (typeof _trackCtx === 'function') _trackCtx(X); }
    return sceneInfo();
  };
  window.setComic = async id => {
    if (!ASSETS.comic[id]) throw new Error('unknown comic ' + id);
    ACTIVE_COMIC = await requireComic(id);
    return window.comicInfo(id);
  };
  window.comicInfo = (id = ACTIVE_COMIC?.id) => {
    const c = COMICS[id], m = ASSETS.comic[id], b = BOOKS[REGISTRY.comicBook?.[id]];
    if (!c) throw new Error('comic not loaded: ' + id);
    return {
      id: c.id, book: c.book, title: c.title, dir: c.dir,
      width: c.width, height: c.height,
      size: b?.size || { width: c.width, height: c.height, trim: 'Letter', dpi: 200 },
      style: b?.style || { prompt: '', refs: [] },
      illustration: { ...(b?.defaults?.illustration || {}), ...(m?.illustration || {}) },
      video: { ...(b?.defaults?.video || {}), ...(m?.video || {}), ...(c.video || {}) },
      cast: m?.cast ?? b?.defaults?.cast ?? [],
      locations: m?.locations ?? b?.defaults?.locations ?? [],
      refs: m?.refs || [],
      illustrated: COMIC_ILLUSTRATIONS[id] || null,
      pages: c.pages.map((_, i) => ({
        layout: (() => {
          const l = computePageLayout(c, i);
          return { pageId: l.pageId, width: l.width, height: l.height, margin: l.margin, gutter: l.gutter,
            panels: l.panels.map(({ id: pid, index, rowIndex, colIndex, x, y, w, h }) => ({ id: pid, index, rowIndex, colIndex, x, y, w, h })) };
        })(),
        script: extractPageScript(c, i),
      })),
    };
  };
  window.renderComicPageDataUrl = async (pageIndex = 0, opts = {}) => {
    const c = opts.comicId ? COMICS[opts.comicId] : ACTIVE_COMIC;
    if (!c) throw new Error('no active comic loaded');
    const images = opts.edition === 'illustrated' ? await resolveComicPageImages(c, pageIndex, opts.take || 'approved') : {};
    renderComicPage(canvas, c, pageIndex, { ...opts, images });
    return canvas.toDataURL(opts.type || 'image/png', opts.qual ?? 0.95);
  };
  window.renderComicPageTo = async (pageIndex, url, opts = {}) => {
    const c = opts.comicId ? COMICS[opts.comicId] : ACTIVE_COMIC;
    if (!c) throw new Error('no active comic loaded');
    const images = opts.edition === 'illustrated' ? await resolveComicPageImages(c, pageIndex, opts.take || 'approved') : {};
    renderComicPage(canvas, c, pageIndex, { ...opts, images });
    const blob = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob failed')), opts.type || 'image/png', opts.qual ?? 0.95));
    const res = await fetch(url, { method: 'POST', body: blob });
    if (!res.ok) throw new Error('upload failed: HTTP ' + res.status);
  };
  window.setFx = setFx; window.loadAsset = loadAsset; window.requireScene = requireScene; window.requireComic = requireComic; window.loadAll = loadAll;
  window.sceneInfo = () => ({ id: SCENE.id, title: SCENE.title, duration: SCENE.duration, fps: SCENE.fps, audio: SCENE.audio || null, synthesizedAudio: typeof sceneHasSynthesizedAudio === 'function' ? sceneHasSynthesizedAudio(SCENE) : !!(SCENE.music || SCENE.dialogue?.length || SCENE.introMusic) });
  window.renderAt = async (t, type = 'image/png', qual = .92) => { drawFrame(t); return canvas.toDataURL(type, qual); };
  window.probeVideoCodec = probeVideoCodec;
  window.exportVideoRange = exportVideoRange;
  window.uploadVideoRange = async (opts, url) => {
    const buf = await exportVideoRange(opts);
    const res = await fetch(url, { method: 'POST', body: buf });
    if (!res.ok) throw new Error('upload failed: HTTP ' + res.status);
    return buf.byteLength;
  };
  window.renderBlobTo = async (t, url, type = 'image/jpeg', qual = .95) => {
    drawFrame(t);
    const blob = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob failed')), type, qual));
    const res = await fetch(url, { method: 'POST', body: blob });
    if (!res.ok) throw new Error('upload failed: HTTP ' + res.status);
  };
  window.uploadAudioWav = async (id, url) => {
    const buf = await synthesizeSceneAudio(SCENES[id]);
    if (!buf) return false;
    const res = await fetch(url, { method: 'POST', body: sceneWavBlob(buf) });
    if (!res.ok) throw new Error('audio upload failed: HTTP ' + res.status);
    return true;
  };
  window.renderSheet = async (times, cols = 3, w = 640) => {
    const h = Math.round(w * (canvas.height || H) / (canvas.width || W)), rows = Math.ceil(times.length / cols), sc = document.createElement('canvas');
    sc.width = cols * w; sc.height = rows * h; const c = sc.getContext('2d'), ms = [];
    for (let i = 0; i < times.length; i++) {
      const t0 = performance.now(); drawFrame(times[i]); ms.push(Math.round(performance.now() - t0));
      const x = (i % cols) * w, y = Math.floor(i / cols) * h;
      c.drawImage(canvas, x, y, w, h); c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(x, y, 84, 24); c.fillStyle = '#fff'; c.font = '16px sans-serif'; c.fillText(times[i].toFixed(2) + 's', x + 6, y + 17);
    }
    return { url: sc.toDataURL('image/jpeg', .88), ms };
  };
  window.ready = true;
  if (q.has('render')) return;

  // =====================================================================================
  // Interactive studio
  try {
    const savedFx = JSON.parse(localStorage.getItem('studio.fx.v2') || '{}');
    if (fxQuery.style === undefined && typeof savedFx.style === 'string') FX.style = _normStyle(savedFx.style);
    if (fxQuery.lighting === undefined && typeof savedFx.lighting === 'boolean') FX.lighting = savedFx.lighting;
    if (fxQuery.shadows === undefined && typeof savedFx.shadows === 'boolean') FX.shadows = savedFx.shadows;
    if (fxQuery.motion === undefined && typeof savedFx.motion === 'boolean') FX.motion = savedFx.motion;
  } catch {}
  const saveFx = () => { try { localStorage.setItem('studio.fx.v2', JSON.stringify({ style: FX.style, lighting: FX.lighting, shadows: FX.shadows, motion: FX.motion })); } catch {} };
  const activeSceneForFx = () => (S?.mode === 'scene' && S?.id ? SCENES[S.id] : null);
  const activeStyleState = () => {
    const sc = activeSceneForFx();
    return typeof fxStyle === 'function' ? fxStyle(sc) : FX.style;
  };
  const activeFxState = key => {
    const sc = activeSceneForFx();
    return typeof fxEnabled === 'function' ? fxEnabled(key, sc) : !!FX[key];
  };
  const fxTogglesHtml = () => {
    const st = activeStyleState();
    return `<label class="ck" title="Surface material style (Hand-Drawn 2D, Claymation 2.5D, or Storybook gouache &amp; colored pencil)">Style <select id="fx-style"><option value="hand-drawn"${st === 'hand-drawn' ? ' selected' : ''}>Hand-Drawn</option><option value="clay"${st === 'clay' ? ' selected' : ''}>Claymation</option><option value="storybook"${st === 'storybook' ? ' selected' : ''}>Storybook</option></select></label>` +
      `<label class="ck" title="Directional rim lighting, cel/clay shading &amp; floor bounce"><input type="checkbox" id="fx-lighting"${activeFxState('lighting') ? ' checked' : ''}> lighting</label>` +
      `<label class="ck" title="Projected cast floor shadows &amp; reflections"><input type="checkbox" id="fx-shadows"${activeFxState('shadows') ? ' checked' : ''}> shadows</label>` +
      `<label class="ck" title="Tapered calligraphic brush strokes, motion trails, smears &amp; spring overshoot"><input type="checkbox" id="fx-motion"${activeFxState('motion') ? ' checked' : ''}> brush &amp; motion</label>`;
  };
  function bindFxToggles() {
    const sc = activeSceneForFx();
    const invalidate = () => {
      if (typeof clearStaticLayers === 'function') clearStaticLayers();
      if (typeof clearTransitionCache === 'function') clearTransitionCache();
      S.dirty = true;
    };
    const styleEl = $('#fx-style');
    if (styleEl) {
      const hasSceneStyle = !!(sc && typeof fxSceneDefault === 'function' && fxSceneDefault('style', sc) !== undefined);
      styleEl.value = activeStyleState();
      styleEl.onchange = e => {
        const val = _normStyle(e.target.value);
        if (hasSceneStyle) {
          sc._fxOverride = { ...(sc._fxOverride || {}), style: val };
        } else {
          if (sc?._fxOverride) delete sc._fxOverride.style;
          FX.style = val;
          saveFx();
        }
        invalidate();
      };
    }
    for (const key of ['lighting', 'shadows', 'motion']) {
      const el = $(`#fx-${key}`);
      if (!el) continue;
      const hasSceneDef = !!(sc && typeof fxSceneDefault === 'function' && fxSceneDefault(key, sc) !== undefined);
      el.checked = activeFxState(key);
      el.onchange = e => {
        const val = e.target.checked;
        if (hasSceneDef) {
          sc._fxOverride = { ...(sc._fxOverride || {}), [key]: val };
        } else {
          if (sc?._fxOverride) delete sc._fxOverride[key];
          FX[key] = val;
          saveFx();
        }
        invalidate();
      };
    }
  }
  const S = { mode: 'scene', id: null, t: 0, playing: false, speed: 1, loop: false, dirty: true, exporting: false, playMode: q.get('play') === 'true', movieActive: -1,
    char: { pose: null, view: 'pose', backdrop: '', zoom: 1 },
    loc: { cam: null, character: '', pose: '', spot: '', variant: '' },
    comic: { page: 0, panel: null, view: 'studio', lettering: true, fit: 'page', take: 'approved', images: null, refining: false } };
  let localCaps = { local: false, geminiConfigured: false };
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    fetch('/api/capabilities', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(caps => {
        if (!caps || typeof caps !== 'object') return;
        localCaps = { local: !!caps.local, geminiConfigured: !!caps.geminiConfigured };
        if (S.mode === 'comic' && COMICS[S.id]) updateComicRefineBtn();
      })
      .catch(() => {});
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = n => (Math.round(n * 100) / 100).toString();
  const movieClips = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem('studio.movie') || '[]');
      return Array.isArray(saved) ? saved.filter(c => ASSETS.scene[c.id] && Number.isFinite(c.start) && Number.isFinite(c.end) && c.start >= 0 && c.end > c.start) : [];
    } catch { return []; }
  })();
  const movieDuration = () => movieClips.reduce((n, c) => n + c.end - c.start, 0);
  function movieAt(t) {
    let offset = 0;
    for (let i = 0; i < movieClips.length; i++) {
      const clip = movieClips[i], end = offset + clip.end - clip.start;
      if (t < end || i === movieClips.length - 1) return { clip, index: i, local: clip.start + Math.max(0, Math.min(t - offset, clip.end - clip.start - 1e-6)), offset };
      offset = end;
    }
    return null;
  }
  function saveMovie() { try { localStorage.setItem('studio.movie', JSON.stringify(movieClips)); } catch {} }

  // ---------- sidebar ----------
  const META = (kind, id) => ASSETS[kind][id] || { id, title: id, refs: [] };
  const PROJECT_DOCS = [['README.md', 'Project README'], ['SERIES.md', 'Series bible'], ['ANIMATION_GUIDE.md', 'Animation guide'], ['COMIC_GUIDE.md', 'Comic guide'], ['docs/HANDBOOK.md', 'Handbook']];
  // The sidebar is built from the manifests; the counts in each item's subtitle fill in once that asset's code has loaded.
  const sub = (mode, id) => {
    if (mode === 'scene') { const n = REGISTRY.movie.indexOf(id); return [n >= 0 && '#' + (n + 1), SCENES[id] && SCENES[id].duration + 's'].filter(Boolean).join(' · '); }
    if (mode === 'comic') { const c = COMICS[id], ill = ASSETS.comic[id]?.illustrated; return [c && `${c.pages.length}p`, ill && '✨'].filter(Boolean).join(' '); }
    if (mode === 'character') return CHARACTERS[id] ? `${Object.keys(CHARACTERS[id].poses || {}).length} poses` : '';
    if (mode === 'location') return LOCATIONS[id] ? `${Object.keys(LOCATIONS[id].cameras || {}).length} cams` : '';
    return id.split('/').pop();
  };
  const refreshSubs = () => document.querySelectorAll('#side li[data-mode]').forEach(el => { const s = el.querySelector('.sub'); if (s) s.textContent = sub(el.dataset.mode, el.dataset.id); });
  function buildSidebar() {
    const li = (mode, id, ico, title, tip) => `<li data-mode="${mode}" data-id="${esc(id)}" title="${esc(tip || '')}"><span class="ico" aria-hidden="true">${ico}</span>${esc(title)}<span class="sub">${esc(sub(mode, id))}</span></li>`;
    const chars = REGISTRY.characters.filter(id => ASSETS.character[id]);
    const locs = REGISTRY.locations.filter(id => ASSETS.location[id]);
    $('#list-characters').innerHTML = chars.map(id => { const m = META('character', id); return li('character', id, '🎭', m.title, m.logline); }).join('');
    $('#cnt-characters').textContent = chars.length;
    $('#list-locations').innerHTML = locs.map(id => { const m = META('location', id); return li('location', id, '🏰', m.title, m.logline); }).join('');
    $('#cnt-locations').textContent = locs.length;
    // Scenes grouped by category, with each series as a collapsible <details> dropdown.
    const sceneLi = id => { const m = META('scene', id); return li('scene', id, '🎬', m.title, m.logline); };
    const categories = [...new Set(REGISTRY.series.map(sid => SERIES[sid].category))];
    $('#list-scenes').innerHTML = categories.map(cat => `<div class="scene-cat">${esc(cat || 'Uncategorized')}</div>` +
      REGISTRY.series.filter(sid => SERIES[sid].category === cat).map(sid => {
        const scenes = SERIES[sid].scenes.filter(id => ASSETS.scene[id]);
        return `<details class="nav-sub" data-series="${esc(sid)}"><summary><span class="lbl">${esc(SERIES[sid].title)}</span><span class="cnt">${scenes.length}</span></summary><ul>${scenes.map(sceneLi).join('')}</ul></details>`;
      }).join('')).join('');
    // Comics grouped by Book as collapsible <details> dropdowns (mirroring Scenes).
    const comicLi = id => { const m = META('comic', id); return li('comic', id, '📖', m.title, m.logline); };
    const bookIds = (REGISTRY.books || []).filter(bid => BOOKS[bid]);
    const comicsEl = $('#list-comics');
    if (comicsEl) {
      comicsEl.innerHTML = bookIds.map(bid => {
        const comics = BOOKS[bid].comics.filter(id => ASSETS.comic[id]);
        return `<details class="nav-sub" data-book="${esc(bid)}"><summary><span class="lbl">${esc(BOOKS[bid].title)}</span><span class="cnt">${comics.length}</span></summary><ul>${comics.map(comicLi).join('')}</ul></details>`;
      }).join('');
    }
    $('#list-docs').innerHTML = PROJECT_DOCS.map(([f, t]) => li('doc', f, '📄', t, f)).join('');
    $('#cnt-docs').textContent = PROJECT_DOCS.length;
    document.querySelectorAll('#side li[data-mode]').forEach(el => el.addEventListener('click', () => {
      if (mobileMQ.matches) closeDrawer({ restoreFocus: false });
      select(el.dataset.mode, el.dataset.id);
    }));
  }

  // ---------- responsive navigation drawer (acts as sidebar on desktop, swipeable drawer on mobile) ----------
  const mobileMQ = matchMedia('(max-width: 768px), (max-height: 500px) and (pointer: coarse)');
  const drawer = $('#drawer'), drawerScroller = drawer?.querySelector('.Drawer-scroller'), drawerSheet = $('#side');
  const drawerOpenBtn = $('#drawer-open'), drawerCloseBtn = $('#drawer-close');
  const mobileBar = $('#mobile-bar'), mobileTitle = $('#mobile-title'), mobileDocsBtn = $('#mobile-docs'), mainEl = $('main');
  let drawerRestoreFocus = true;

  function setPageInert(flag) {
    if (mainEl) mainEl.inert = flag;
    if (mobileBar) mobileBar.inert = flag;
  }
  function forceCloseDrawer() {
    if (!drawer) return;
    if (drawer.matches(':popover-open')) { try { drawer.hidePopover(); } catch {} }
    setPageInert(false);
    drawer.removeAttribute('aria-modal');
    drawerOpenBtn?.setAttribute('aria-expanded', 'false');
  }
  function syncDrawerMode() {
    if (!drawer) return;
    if (mobileMQ.matches) {
      if (!drawer.hasAttribute('popover')) drawer.setAttribute('popover', 'manual');
      drawer.setAttribute('role', 'dialog');
    } else {
      forceCloseDrawer();
      drawer.removeAttribute('popover');
      drawer.removeAttribute('role');
    }
  }
  async function openDrawer() {
    if (!drawer || !mobileMQ.matches || drawer.hasAttribute('aria-modal')) return;
    drawerRestoreFocus = true;
    drawer.showPopover();
    setPageInert(true);
    drawer.setAttribute('aria-modal', 'true');
    if (!CSS.supports('scroll-initial-target', 'nearest') && drawerScroller) {
      drawerScroller.scrollTo({ left: drawerScroller.offsetWidth, behavior: 'instant' });
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    drawerScroller?.scrollTo({ left: 0, behavior: 'auto' });
  }
  function closeDrawer({ restoreFocus = true } = {}) {
    if (!drawer || !drawer.hasAttribute('aria-modal')) return;
    drawerRestoreFocus = restoreFocus;
    if (!drawerScroller || drawerScroller.offsetWidth === 0) { onDrawerClosed(); return; }
    drawerScroller.scrollTo({ left: drawerScroller.offsetWidth, behavior: 'auto' });
  }
  function onDrawerOpened() {
    if (!drawer?.hasAttribute('aria-modal')) return;
    drawerOpenBtn?.setAttribute('aria-expanded', 'true');
  }
  function onDrawerClosed() {
    if (!drawer?.hasAttribute('aria-modal')) return;
    try { drawer.hidePopover(); } catch {}
    setPageInert(false);
    drawer.removeAttribute('aria-modal');
    drawerOpenBtn?.setAttribute('aria-expanded', 'false');
    if (drawerRestoreFocus) drawerOpenBtn?.focus();
    drawerRestoreFocus = true;
  }
  if (drawer && drawerScroller && drawerSheet) {
    syncDrawerMode();
    mobileMQ.addEventListener('change', syncDrawerMode);
    drawerOpenBtn?.addEventListener('click', openDrawer);
    drawerCloseBtn?.addEventListener('click', () => closeDrawer());
    drawer.addEventListener('click', e => {
      if (mobileMQ.matches && !drawerSheet.contains(e.target)) closeDrawer();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && drawer.hasAttribute('aria-modal')) {
        e.preventDefault(); e.stopImmediatePropagation(); closeDrawer();
      }
    });
    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
    new IntersectionObserver(entries => {
      if (!mobileMQ.matches) return;
      const entry = entries.at(-1);
      if (entry.intersectionRatio < visibleThreshold) onDrawerClosed();
      if (entry.intersectionRatio === 1) onDrawerOpened();
    }, { root: drawer, threshold: [visibleThreshold, 1] }).observe(drawerSheet);
    if (!CSS.supports('animation-timeline: scroll()')) {
      drawerScroller.addEventListener('scroll', () => {
        if (!mobileMQ.matches || !drawerSheet.offsetWidth) return;
        const ratio = clamp(1 - drawerScroller.scrollLeft / drawerSheet.offsetWidth, 0, 1);
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      }, { passive: true });
    }
  }

  // Load what a view needs before showing it: a scene and everything it uses, a comic, a character, a location, or every scene
  // in the movie composer. The previous view stays up (its sidebar item marked) until the new one is ready.
  let selecting = 0;
  const need = (mode, id) => mode === 'scene' ? requireScene(id)
    : mode === 'comic' ? requireComic(id)
    : mode === 'character' ? Promise.all([loadAsset(mode, id), S.char.backdrop && ASSETS.location[S.char.backdrop] && loadAsset('location', S.char.backdrop)])
    : mode === 'location' ? Promise.all([loadAsset(mode, id), S.loc.character && loadAsset('character', S.loc.character)])
    : mode === 'movie' ? Promise.all(movieClips.map(c => requireScene(c.id)))
    : Promise.resolve();
  function syncStageCanvas() {
    if (S.mode === 'comic' && COMICS[S.id]) {
      const c = COMICS[S.id];
      const layout = computePageLayout(c, S.comic.page);
      const slot = S.comic.panel != null ? layout.panels[S.comic.panel] : null;
      const arW = slot ? slot.w : layout.width;
      const arH = slot ? slot.h : layout.height;
      stageEl.style.setProperty('--stage-ar', `${arW} / ${arH}`);
      stageEl.classList.toggle('comic-fit-width', S.comic.fit === 'width');
      stageEl.classList.toggle('comic-split', S.comic.view === 'split');
      canvas.classList.toggle('comic-pick', S.comic.panel == null);
      canvas.classList.add('comic-swipe');
      compareCanvas.classList.add('comic-swipe');
      compareCanvas.hidden = S.comic.view !== 'split';
      return;
    }
    const ch = (S.mode === 'scene' && SCENES[S.id] && typeof sceneCanvasHeight === 'function') ? sceneCanvasHeight(SCENES[S.id]) : H;
    stageEl.style.setProperty('--stage-ar', `${W} / ${ch}`);
    stageEl.classList.remove('comic-fit-width', 'comic-split');
    canvas.classList.remove('comic-pick', 'comic-swipe');
    compareCanvas.classList.remove('comic-swipe');
    compareCanvas.hidden = true;
    if (canvas.width !== W || canvas.height !== ch) {
      canvas.width = W; canvas.height = ch;
      X = canvas.getContext('2d');
      if (typeof _trackCtx === 'function') _trackCtx(X);
    }
  }
  function syncComicUrl() {
    if (S.mode !== 'comic' || !S.id) return;
    const params = new URLSearchParams({ comic: S.id });
    if (S.comic.page > 0) params.set('page', String(S.comic.page + 1));
    if (S.comic.panel != null) params.set('panel', String(S.comic.panel + 1));
    if (S.comic.view !== 'studio') params.set('view', S.comic.view);
    history.replaceState(null, '', `?${params.toString()}`);
  }
  async function loadActiveComicImages() {
    const c = COMICS[S.id];
    if (!c) return;
    const imgs = await resolveComicPageImages(c, S.comic.page, S.comic.take);
    if (S.mode === 'comic' && COMICS[S.id] === c) {
      S.comic.images = imgs;
      S.dirty = true;
    }
    return imgs;
  }
  async function select(mode, id, keepT = false, { reveal = true } = {}) {
    if (S.exporting) return;
    if (rec) await stopRecording();                                          // the take stays with its scene
    const ticket = ++selecting, item = document.querySelector(`#side li[data-mode="${mode}"][data-id="${CSS.escape(id)}"]`);
    item?.classList.add('loading');
    try { await need(mode, id); }
    catch (e) { console.error(e); if (ticket === selecting) $('#panel').innerHTML = `<p class="warn">⚠ ${esc(e.message)}</p>`; return; }
    finally { item?.classList.remove('loading'); refreshSubs(); }
    if (ticket !== selecting || S.exporting) return;
    if (mode === 'movie') movieClips.splice(0, movieClips.length, ...movieClips.filter(c => c.end <= SCENES[c.id].duration));
    if (S.mode !== 'doc' && S.id) S.last = [S.mode, S.id];
    pause(); S.mode = mode; S.id = id; if (!keepT) S.t = 0;
    document.querySelectorAll('#side li').forEach(li => li.classList.toggle('on', li.dataset.mode === mode && li.dataset.id === id));
    if (reveal && item) {
      for (let d = item.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
      if (!mobileMQ.matches) item.scrollIntoView({ block: 'nearest' });
    }
    canvas.classList.toggle('grab', mode === 'location');
    $('#work').hidden = mode === 'doc'; $('#docs').classList.toggle('full', mode === 'doc');
    if (mobileTitle) {
      mobileTitle.textContent = mode === 'movie' ? 'Movie composer'
        : mode === 'doc' ? ((PROJECT_DOCS.find(d => d[0] === id) || [])[1] || id)
        : (META(mode, id).title || id);
    }
    if (mobileDocsBtn) mobileDocsBtn.hidden = mode === 'movie' || mode === 'doc';
    if (mode === 'doc') { showDoc(id, (PROJECT_DOCS.find(d => d[0] === id) || [])[1] || id, true); history.replaceState(null, '', `?doc=${id}`); return; }
    syncStageCanvas();
    if (mode === 'scene' && q.get('scene') === id) for (const k of ['openingSound', 'outroSound']) if (SOUND_LIBRARY[q.get(k)] && SCENES[id][k] === undefined) SCENES[id][k] = q.get(k);
    if (mode === 'scene') { applyIntroOverride(SCENES[id]); applyTransitionOverride(SCENES[id]); applyFxOverrides(SCENES[id]); useScene(id); scenePanel(SCENES[id]); }
    else if (mode !== 'movie') { useScene(null); }
    if (mode === 'comic') {
      const c = COMICS[id];
      ACTIVE_COMIC = c;
      S.comic.page = clamp(S.comic.page, 0, Math.max(0, c.pages.length - 1));
      const pagePanels = computePageLayout(c, S.comic.page).panels;
      if (S.comic.panel != null && (S.comic.panel < 0 || S.comic.panel >= pagePanels.length)) {
        S.comic.panel = null;
      }
      S.comic.take = 'approved';
      S.comic.images = await resolveComicPageImages(c, S.comic.page, S.comic.take);
      if (ticket !== selecting) return;
      comicPanel(c);
      const m = META('comic', id); showDoc(m.docs, m.title, S.docsOpen);
      syncComicUrl();
      S.dirty = true;
      return;
    }
    if (mode === 'movie') { S.movieActive = -1; moviePanel(); $('#docs').hidden = true; history.replaceState(null, '', '?movie=1'); S.dirty = true; return; }
    if (mode === 'character') { const e = CHARACTERS[id]; S.char.pose = Object.keys(e.poses || {})[0] || null; charPanel(e); play(); }
    if (mode === 'location') { const l = LOCATIONS[id]; S.loc.cam = { ...(Object.values(l.cameras || {})[0] || { x: 0, y: 150, z: 0, f: 1000, hy: 540 }) }; locPanel(l); play(); }
    const m = META(mode, id); showDoc(m.docs, m.title, S.docsOpen);
    history.replaceState(null, '', mode === 'scene' ? sceneUrl(id) : `?${mode}=${id}`);
    S.dirty = true;
  }
  function sceneUrl(id) { return `?scene=${id}${S.playMode ? '&play=true' : ''}${S.playMode && S.prompter !== 'off' ? '&script=' + S.prompter : ''}`; }

  // ---------- docs pane: each asset's README (and the project docs), rendered from Markdown ----------
  S.docsOpen = (() => {
    try {
      const saved = localStorage.getItem('studio.docs');
      if (saved !== null) return saved !== '0';
    } catch {}
    return !mobileMQ.matches;
  })();
  if (mobileDocsBtn) mobileDocsBtn.onclick = toggleDocs;
  let docPath = null;
  async function showDoc(path, title, open) {
    const pane = $('#docs'); docPath = path;
    pane.hidden = !open; document.querySelectorAll('.docbtn').forEach(b => b.classList.toggle('on', !!open));
    if (!open) return;
    $('#doctitle').textContent = title || path || 'Docs'; $('#docraw').href = path || '#';
    const art = $('#doc');
    if (!path) { art.innerHTML = '<p class="muted">This asset has no README.md yet.</p>'; return; }
    art.innerHTML = '<p class="muted">Loading…</p>';
    try {
      const res = await fetch(path, { cache: 'no-store' }); if (!res.ok) throw new Error(res.status === 404 ? 'not found' : 'HTTP ' + res.status);
      const md = await res.text(); if (docPath !== path) return;
      art.innerHTML = mdToHtml(md, path.split('/').slice(0, -1).join('/')); art.scrollTop = 0; pane.scrollTop = 0;
    } catch (e) {
      art.innerHTML = location.protocol === 'file:'
        ? `<p>Docs can't be read when the studio is opened from disk (<code>file://</code>).</p><p>Start it with <code>npm run studio</code> (http://localhost:5173), or open <a href="${esc(path)}" target="_blank">${esc(path)}</a> directly.</p>`
        : `<p class="muted">Couldn't load <code>${esc(path)}</code> (${esc(e.message)}).</p>`;
    }
  }
  function toggleDocs() {
    if (S.mode === 'doc') return;
    S.docsOpen = !S.docsOpen; try { localStorage.setItem('studio.docs', S.docsOpen ? '1' : '0'); } catch {}
    const m = META(S.mode, S.id); showDoc(m.docs, m.title, S.docsOpen);
  }
  $('#docclose').onclick = () => { if (S.mode === 'doc') select(...(S.last || ['scene', REGISTRY.movie[0]])); else toggleDocs(); };
  // links inside docs: an asset's README opens that asset, a project doc opens in the reader, anything else a new tab
  $('#doc').addEventListener('click', e => {
    const a = e.target.closest('a[data-href]'); if (!a) return;
    const h = a.dataset.href.split('#')[0];
    const m = /^(characters|locations)\/([\w-]+)\/README\.md$/.exec(h)
      || /^(scenes|comics)\/(?:[\w-]+\/)?([\w-]+)\/README\.md$/.exec(h);
    if (m) { e.preventDefault(); const kind = { characters: 'character', locations: 'location', scenes: 'scene', comics: 'comic' }[m[1]]; if (ASSETS[kind]?.[m[2]]) select(kind, m[2]); return; }
    if (/\.md$/.test(h) && !/^[a-z]+:/i.test(h)) { e.preventDefault(); select('doc', h); return; }
    if (a.getAttribute('href').startsWith('#')) return;
    e.preventDefault(); window.open(a.href, '_blank');
  });
  // cross-links between assets: a scene's / comic's cast + locations, and where a character / location appears
  function linksHtml(kind, id) {
    const icon = k => k === 'character' ? '🎭' : k === 'location' ? '🏰' : k === 'comic' ? '📖' : '🎬';
    const chip = (k, i) => `<button class="chip link" data-go="${k}:${i}">${icon(k)} ${esc(META(k, i).title)}</button>`;
    if (kind === 'scene' || kind === 'comic') {
      const m = META(kind, id);
      return [['Cast', (m.cast || []).map(c => chip('character', c))], ['Location', (m.locations || []).map(l => chip('location', l))]]
        .filter(([, v]) => v.length).map(([k, v]) => `<span class="muted">${k}</span> ${v.join('')}`).join(' ');
    }
    const key = kind === 'character' ? 'cast' : 'locations';
    const sceneList = REGISTRY.scenes.filter(sid => (META('scene', sid)[key] || []).includes(id));
    const comicList = (REGISTRY.comics || []).filter(cid => (META('comic', cid)[key] || []).includes(id));
    const chips = [...sceneList.map(sid => chip('scene', sid)), ...comicList.map(cid => chip('comic', cid))];
    return chips.length ? `<span class="muted">Appears in</span> ${chips.join('')}` : '<span class="muted">Not in any scene or comic yet</span>';
  }
  function bindLinks() { document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.go.split(':'); select(k, i); }); document.querySelectorAll('.docbtn').forEach(b => b.onclick = toggleDocs); }
  const docBtn = () => `<button class="docbtn${S.docsOpen ? ' on' : ''}" title="show / hide this asset's README">📄 Docs</button>`;

  function drawComicPlaceholder(cv, c, pageIndex, panelIndex = null, message) {
    const layout = computePageLayout(c, pageIndex);
    const slot = panelIndex != null ? layout.panels[panelIndex] : null;
    const cw = slot ? slot.w : layout.width;
    const ch = slot ? slot.h : layout.height;
    if (cv.width !== cw) cv.width = cw;
    if (cv.height !== ch) cv.height = ch;
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#231a27';
    ctx.fillRect(0, 0, cv.width, cv.height);
    const pad = Math.min(36, Math.floor(Math.min(cw, ch) * 0.08));
    ctx.strokeStyle = '#3d2f44';
    ctx.lineWidth = Math.max(3, Math.min(6, Math.floor(Math.min(cw, ch) * 0.012)));
    ctx.strokeRect(pad, pad, cv.width - pad * 2, cv.height - pad * 2);
    const hSize = clamp(Math.round(Math.min(cw, ch) * 0.07), 22, 44);
    const sSize = clamp(Math.round(hSize * 0.6), 14, 28);
    ctx.fillStyle = '#e8aa38';
    ctx.font = `700 ${hSize}px "Fredoka", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('No Illustrated Edition Yet', cv.width / 2, cv.height / 2 - hSize * 0.7);
    ctx.fillStyle = '#d8cad6';
    ctx.font = `500 ${sSize}px "Fredoka", system-ui, sans-serif`;
    const locLabel = slot ? `Page ${pageIndex + 1} · Panel ${panelIndex + 1}` : `Page ${pageIndex + 1}`;
    ctx.fillText(message || `${locLabel} · Click "Refine with Gemini" or run npm run comic:illustrate ${c.id}`, cv.width / 2, cv.height / 2 + sSize * 0.9);
  }

  // ---------- rendering ----------
  function render() {
    if (S.mode === 'scene') drawFrame(S.t, SCENES[S.id]);
    else if (S.mode === 'comic') {
      const c = COMICS[S.id];
      if (!c) return;
      syncStageCanvas();
      const imgs = S.comic.images || { page: null, panels: {}, mode: 'page', hasIllustrated: false };
      const pIdx = S.comic.panel;
      if (S.comic.view === 'split') {
        renderComicPage(canvas, c, S.comic.page, { edition: 'studio', lettering: S.comic.lettering, panelIndex: pIdx });
        if (imgs.hasIllustrated) {
          renderComicPage(compareCanvas, c, S.comic.page, { edition: 'illustrated', lettering: S.comic.lettering, panelIndex: pIdx, images: imgs, mode: imgs.mode });
        } else {
          drawComicPlaceholder(compareCanvas, c, S.comic.page, pIdx);
        }
      } else if (S.comic.view === 'illustrated') {
        if (imgs.hasIllustrated) {
          renderComicPage(canvas, c, S.comic.page, { edition: 'illustrated', lettering: S.comic.lettering, panelIndex: pIdx, images: imgs, mode: imgs.mode });
        } else {
          drawComicPlaceholder(canvas, c, S.comic.page, pIdx);
        }
      } else {
        renderComicPage(canvas, c, S.comic.page, { edition: 'studio', lettering: S.comic.lettering, panelIndex: pIdx });
      }
      X = canvas.getContext('2d');
      if (typeof _trackCtx === 'function') _trackCtx(X);
    }
    else if (S.mode === 'movie') {
      const at = movieAt(S.t);
      if (at) {
        const curSc = SCENES[at.clip.id], nextClip = movieClips[at.index + 1];
        if (S.movieActive !== at.index) { S.movieActive = at.index; setupAudio(curSc); if (S.playing) startAudio(at.local); }
        useScene(at.clip.id);
        if (curSc.isIntroScene && nextClip && SCENES[nextClip.id] && typeof withIntroNextClip === 'function') {
          withIntroNextClip(SCENES[nextClip.id], nextClip.start, () => drawFrame(at.local, curSc));
        } else {
          drawFrame(at.local, curSc);
        }
      } else { X.fillStyle = '#100c12'; X.fillRect(0, 0, W, H); }
    }
    else if (S.mode === 'character') { const e = CHARACTERS[S.id]; paintFrame(S.t, t => S.char.view === 'sheet' ? drawModelSheet(e, t, { transparent: S.char.backdrop === 'transparent' }) : drawCharacterView(e, S.char.pose, t, { location: S.char.backdrop, zoom: S.char.zoom }), { transparent: S.char.backdrop === 'transparent' }); }
    else if (S.mode === 'location') paintFrame(S.t, t => drawLocationView(LOCATIONS[S.id], S.loc.cam, t, { character: S.loc.character, pose: S.loc.pose, spot: S.loc.spot, variant: S.loc.variant }));
    paintedFrame = frameKey();
    hud();
  }
  const PREVIEW_FPS = 24;
  function frameKey() {
    if (S.mode === 'scene') return `scene:${S.id}:${Math.floor(S.t * SCENES[S.id].fps)}`;
    if (S.mode === 'comic') return `comic:${S.id}:${S.comic.page}:${S.comic.panel ?? 'all'}:${S.comic.view}:${S.comic.lettering}:${S.comic.take}`;
    if (S.mode === 'movie') { const at = movieAt(S.t); return at ? `movie:${at.index}:${Math.floor(at.local * SCENES[at.clip.id].fps)}` : 'movie:empty'; }
    if (S.mode === 'character') return `char:${S.id}:${Math.floor(S.t * PREVIEW_FPS)}`;
    if (S.mode === 'location') return `loc:${S.id}:${Math.floor(S.t * PREVIEW_FPS)}`;
    return null;
  }
  const advance = (sc, t, dv) => sceneTime(sc, videoTime(sc, t) + dv);         // 1× plays a slowly recorded voice-over at its natural speed
  let last = performance.now(), paintedFrame = null;
  function loop(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!S.exporting) {
      if (S.playing) {
        if (S.mode === 'scene') {
          const d = SCENES[S.id].duration;
          // While recording, the microphone's sample clock sets the time (recTime). Otherwise:
          // Follow the media clock once sound starts; repeated audio seeks cause audible gaps on slow frames.
          if (!rec) S.t = audio && audioOk && !audio.paused ? sceneTime(SCENES[S.id], audio.currentTime) : advance(SCENES[S.id], S.t, dt * S.speed);
          if (!rec && S.t >= d) {
            if (S.loop) { S.t = 0; startAudio(0); }
            else {
              S.t = d - 1e-3; pause();
              if (S.playMode) { const button = $('#sound-unlock'); button.textContent = audioOk ? '▶ Replay with sound' : '▶ Replay scene'; button.hidden = false; }
            }
          }
        } else if (S.mode === 'movie') {
          const at = movieAt(S.t);
          S.t = at && S.movieActive === at.index && audio && audioOk && !audio.paused
            ? at.offset + sceneTime(SCENES[at.clip.id], audio.currentTime) - at.clip.start : at ? S.t + advance(SCENES[at.clip.id], at.local, dt * S.speed) - at.local : S.t;
          const d = movieDuration();
          if (S.t >= d) { if (S.loop && d) { S.t = 0; S.movieActive = -1; } else { S.t = d; pause(); } }
        } else S.t += dt;
        S.dirty ||= frameKey() !== paintedFrame;
      }
      if (S.dirty) { render(); S.dirty = false; }
    }
    requestAnimationFrame(loop);
  }

  // ---------- playback + audio ----------
  let rec = null;                                                             // { recorder, sc } while a voice-over is being recorded
  let audio = null, audioOk = false, audioURL = null, audioGeneration = 0, audioLabel = '';
  let audioScene = null;                                                       // the scene `audio` belongs to
  function setupAudio(sc) {
    audioScene = sc;
    const generation = ++audioGeneration;
    if (audio) { audio.pause(); audio = null; } audioOk = false;
    if (audioURL) { URL.revokeObjectURL(audioURL); audioURL = null; }
    const tag = $('#aud');
    const attach = (src, label) => {
      if (generation !== audioGeneration) return;
      audio = new Audio(src); audio.preload = 'auto'; audioLabel = label;
      audio.oncanplay = () => { if (audioOk) return; audioOk = true; if (tag) tag.textContent = label; if (S.playing) startAudio(S.mode === 'movie' ? movieAt(S.t)?.local ?? 0 : S.t); };
      audio.onerror = () => { audioOk = false; if (tag) tag.textContent = `Could not play ${label}`; };
    };
    if (sceneHasExtras(sc)) {                                                // opening / outro sound, recorded voice
      if (tag) tag.textContent = 'mixing soundtrack…';
      const warnings = [], parts = [sc.openingSound && 'opening sound', sc.voiceTake && 'your voice-over', sc.outroSound && 'outro sound'].filter(Boolean).join(' + ');
      sceneSoundtrack(sc, undefined, warnings).then(buffer => {
        if (generation !== audioGeneration) return;
        audioURL = URL.createObjectURL(sceneWavBlob(buffer));
        attach(audioURL, '♪ ' + parts + (warnings.length ? ' · ⚠ ' + warnings.join(' · ') : ''));
      }).catch(e => { if (tag && generation === audioGeneration) tag.textContent = `soundtrack error: ${e.message}`; console.error(e); });
      return;
    }
    if (typeof sceneHasSynthesizedAudio === 'function' ? sceneHasSynthesizedAudio(sc) : (sc.music || sc.dialogue?.length || sc.introMusic)) {
      if (tag) tag.textContent = 'synthesizing soundtrack…';
      synthesizeSceneAudio(sc).then(buffer => {
        if (generation !== audioGeneration) return;
        audioURL = URL.createObjectURL(sceneWavBlob(buffer));
        const hasBodyMusic = Boolean(sc.music), hasVoice = Boolean(sc.dialogue?.length);
        const lbl = hasBodyMusic && hasVoice ? '♪ music + cartoon voices' : hasVoice ? '♪ cartoon voices' : hasBodyMusic ? '♪ synthesized score' : (sc.introMusic ? '♪ studio fanfare' : '♪ page-turn SFX');
        attach(audioURL, sc.introMusic && (hasBodyMusic || hasVoice) ? `${lbl} + intro` : lbl);
      }).catch(e => { if (tag && generation === audioGeneration) tag.textContent = `soundtrack error: ${e.message}`; console.error(e); });
      return;
    }
    if (!sc.audio) { if (tag) tag.textContent = 'none'; return; }
    if (tag) tag.textContent = 'loading…';
    attach(sc.audio, '♪ ' + sc.audio);
  }
  function startAudio(t) {
    if (!audio || !audioOk || rec) return;                                    // silent while recording, so the microphone hears only the voice
    audio.currentTime = videoTime(audioScene, t); audio.playbackRate = S.speed;
    audio.play().then(() => {
      $('#sound-unlock').hidden = true;
      const button = $('#audio-action'); if (button) button.hidden = true;
      const tag = $('#aud'); if (tag) tag.textContent = audioLabel;
    }).catch(e => {
      const tag = $('#aud');
      if (e.name === 'NotAllowedError') {
        if (S.playMode) { const prompt = $('#sound-unlock'); prompt.textContent = '🔊 Tap for sound'; prompt.hidden = false; }
        const button = $('#audio-action'); if (button) button.hidden = false;
        if (tag) tag.textContent = 'sound needs a click';
      } else if (e.name !== 'AbortError' && tag) tag.textContent = `sound error: ${e.message}`;
    });
  }
  $('#sound-unlock').onclick = () => S.playing ? startAudio(S.t) : toggle();
  function syncAudio() { if (audio && audioOk) audio.playbackRate = S.speed; }
  function play() { if (rec) { resumeRecording(); return; } S.playing = true; if (S.mode === 'scene') startAudio(S.t); else if (S.mode === 'movie') { const at = movieAt(S.t); if (at) { if (S.movieActive !== at.index) { S.movieActive = at.index; setupAudio(SCENES[at.clip.id]); } startAudio(at.local); } } playBtn(); }
  function pause() { S.playing = false; audio?.pause(); rec?.recorder.pause(); playBtn(); }
  function toggle() { if (S.playing) pause(); else { if (S.mode === 'scene' && S.t >= SCENES[S.id].duration - .01) S.t = 0; if (S.mode === 'movie' && S.t >= movieDuration() - .01) S.t = 0; play(); } }
  function seek(t) {
    const d = S.mode === 'scene' ? SCENES[S.id].duration - 1e-3 : S.mode === 'movie' ? movieDuration() : Infinity;
    S.t = clamp(t, 0, d); S.dirty = true; rec?.recorder.seek(videoTime(rec.sc, S.t));
    if (S.mode === 'movie') { audio?.pause(); S.movieActive = -1; }
    else if (audio && audioOk && S.playing) audio.currentTime = videoTime(audioScene, S.t);
  }
  function step(frames) { pause(); const fps = S.mode === 'scene' ? SCENES[S.id].fps : 24; seek(Math.round(S.t * fps + frames) / fps); }
  function playBtn() { const b = $('#play'); if (b) b.textContent = S.playing ? '❚❚ Pause' : rec ? '● Resume' : '▶ Play'; recInfo(); const a = $('#anim'); if (a) a.checked = S.playing; }

  // ---------- voice-over recording (studio/voice-over.js) ----------
  // Record plays the scene and captures the microphone; Pause pauses both. Scrubbing back and resuming records over that
  // part. The playback speed chosen beforehand slows the scene, not the voice: the finished video runs at that speed, and
  // the voice keeps its natural pace. A take has one speed. At the end of the scene the MP4 (with the voice) and the VTT transcript are exported.
  let recBusy = false, micId = (() => { try { return localStorage.getItem('studio.mic') || ''; } catch { return ''; } })();
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const REC_LOCKED = '#speed,#loopck,#scene-intro,#scene-outro,#bumper-tune,#bumper-title,#bumper-subtitle,[id^=scene-transition],#exp-scene,#exp-js-silent,#exp-js-sound,#exp-movie,#exp-vtt,#rec-del';
  const speedName = v => ({ .25: '¼×', .5: '½×', .75: '¾×', .8: '⅘×' })[v] ?? `${v}×`;
  function recInfo() {
    const btn = $('#rec'); if (!btn || S.mode !== 'scene') return;
    const take = SCENES[S.id]?.voiceTake;
    btn.textContent = rec ? '■ Stop recording' : take ? '● Record again from here' : `● Record voice-over${S.speed === 1 ? '' : ' at ' + speedName(S.speed)}`; btn.classList.toggle('on', !!rec);
    btn.title = rec ? 'Stop and keep what you recorded' : take ? 'Record over your voice-over from the current time' : 'Play the scene from the start and record your microphone';
    $('#rec-del').hidden = !take || !!rec; $('#mic-level').hidden = !rec; $('#mic').disabled = !!rec && S.playing;
    const at = take && take.rate !== 1 ? ` · scene at ${speedName(take.rate)}` : '';
    $('#rec-info').textContent = rec ? `${S.playing ? '● REC' : '❚❚ paused'} ${mmss(videoTime(rec.sc, S.t))} / ${mmss(videoDuration(rec.sc))}${at}` : take ? `voice-over up to ${mmss(take.end)}${at}${take.saved ? '' : ' · not exported yet'}` : '';
  }
  async function fillMics() {
    const sel = $('#mic'); if (!sel) return;
    const mics = await listMicrophones().catch(() => []), named = mics.filter(m => m.label);
    if (named.length && micId && !named.some(m => m.id === micId)) micId = '';
    sel.innerHTML = `<option value="">System default</option>${named.map(m => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('')}${named.length ? '' : '<option value="ask">Show my microphones…</option>'}`;
    sel.value = micId;
    if (sel.selectedIndex < 0) sel.value = '';
  }
  navigator.mediaDevices?.addEventListener?.('devicechange', fillMics);
  async function chooseMic(e) {
    if (e.target.value === 'ask') {                                          // names are only available once the microphone is allowed
      e.target.value = micId;
      try { (await openMicrophone('')).stream.getTracks().forEach(t => t.stop()); } catch (err) { status('⚠ ' + err.message, 'warn'); }
      return fillMics();
    }
    micId = e.target.value; try { localStorage.setItem('studio.mic', micId); } catch {}
    e.target.blur();
  }
  function micLevel(peak) {
    const bar = $('#mic-level i'); if (!bar || !rec) return;
    bar.style.width = Math.round(100 * clamp(1 + Math.log10(Math.max(peak, 1e-4)) / 2.5)) + '%';
    if (peak > 1e-5) { if (rec.silent > 400) status(''); rec.silent = 0; }
    else if (++rec.silent === 400) status('⚠ No sound from this microphone. Is it muted?', 'warn');      // about 17 s of pure digital silence
  }
  async function startRecording() {
    if (rec || recBusy || S.exporting || S.mode !== 'scene') return;
    const sc = SCENES[S.id]; pause(); recBusy = true; status('Waiting for the microphone…');
    const fixed = Boolean(sc.audio) && S.speed !== 1;                          // a recorded soundtrack cannot follow another speed
    const fresh = !sc.voiceTake, rate = fresh ? (fixed ? 1 : S.speed) : sc.voiceTake.rate, note = fixed && fresh ? 'This scene has its own soundtrack, so it records at 1×'
      : !fresh && S.speed !== 1 && S.speed !== rate ? `This recording continues at ${speedName(rate)}. Delete it to record at another speed` : '';
    const take = fresh ? { pcm: new Float32Array(Math.ceil(videoDuration({ ...sc, voiceTake: { rate } }) * VOICE_SR)), rate, introOffset: sc.introOffset || 0, end: 0, saved: true } : fitVoiceTake(sc);
    const recorder = new VoiceRecorder({ take, onLevel: micLevel, onEnd: () => stopRecording(true),
      onTime: () => { S.t = Math.min(sceneTime(sc, recorder.time), sc.duration - 1e-3); if (!S.playing) S.dirty = true; },
      onLost: () => { pause(); fillMics(); status('⚠ The microphone was disconnected. Choose another one, then press Resume', 'warn'); } });
    try {
      const { fellBack } = await recorder.open(micId);
      if (S.mode !== 'scene' || S.id !== sc.id || S.exporting) { recorder.release(); return; }
      sc.voiceTake = take; rec = { recorder, sc, silent: 0 };
      S.speed = rate; $('#speed').value = String(rate).replace(/^0/, '');
      document.querySelectorAll(REC_LOCKED).forEach(el => el.disabled = true);
      seek(fresh || S.t >= sc.duration - .05 ? 0 : S.t);
      status(fellBack ? '⚠ The chosen microphone is not connected: recording from the system default' : note, 'warn');
      fillMics(); play();
    } catch (e) { recorder.release(); status('⚠ ' + e.message, 'warn'); }
    finally { recBusy = false; }
  }
  async function resumeRecording() {
    const r = rec; if (r.opening || S.playing) return;
    if (!r.recorder.live || r.recorder.deviceId !== micId) {
      r.opening = true;
      try { await r.recorder.open(micId); status(''); } catch (e) { status('⚠ ' + e.message, 'warn'); return; } finally { r.opening = false; }
      if (rec !== r) { r.recorder.release(); return; }
    }
    S.playing = true; r.recorder.start(); playBtn();
  }
  async function stopRecording(finished = false) {
    if (!rec) return;
    const { sc, recorder } = rec; pause();
    await new Promise(done => setTimeout(done, 60));                         // the last samples are still on their way
    if (!rec || rec.recorder !== recorder) return;
    rec = null; recorder.release(); S.speed = 1;                             // 1× now previews the finished video
    if (!sc.voiceTake.end) sc.voiceTake = null;
    if (S.mode !== 'scene' || S.id !== sc.id) return;
    scenePanel(sc); S.dirty = true;
    if (!sc.voiceTake) return;
    if (!finished) { status('Recording kept. Export scene MP4 includes it; to redo a part, move to it and record again', 'ok'); return; }
    if (await runExport([sc.id], `${sc.id}.mp4`)) { saveVTT(sc); recInfo(); }
  }
  function saveVTT(sc) { const vtt = sceneVTT(sc); if (vtt) downloadBlob(vtt, `${sc.id}.vtt`); }
  addEventListener('beforeunload', e => { if (rec || Object.values(SCENES).some(sc => sc.voiceTake && !sc.voiceTake.saved)) e.preventDefault(); });

  // ---------- opening and outro sounds: options of the intro and outro menus ----------
  const soundOptsHtml = cur => Object.entries(SOUND_LIBRARY).map(([id, s]) => `<option value="sound:${id}"${cur === id ? ' selected' : ''}>Sound · ${esc(s.label)}</option>`).join('') + '<option value="sound:upload">Sound · your audio file…</option>';
  // 'sound:<id>' → id; 'sound:upload' asks for a file (null if the user cancels)
  async function pickSound(value) {
    const id = value.slice(6); if (id !== 'upload') return id;
    const file = await new Promise(done => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*'; i.id = 'sound-file'; i.hidden = true; document.body.appendChild(i);
      i.onchange = () => { done(i.files[0] || null); i.remove(); }; i.oncancel = () => { done(null); i.remove(); }; i.click(); });
    return file ? addSoundFile(file) : null;
  }
  // Apply a choice of either menu to the scene, then redraw the panel. set(id) stores it.
  async function chooseSound(sc, value, set) {
    let id = null, err = null;
    try { id = await pickSound(value); } catch (e) { err = e; }
    if (id) set(id);
    if (S.mode !== 'scene' || S.id !== sc.id || rec || S.exporting) return;
    scenePanel(sc); S.dirty = true; if (err) status('⚠ ' + err.message, 'warn');
  }

  // ---------- panels ----------
  function refsHtml(list) { return list?.length ? `<div class="refs">${list.map(src => `<img src="${src}" alt="reference" title="reference: ${src}">`).join('')}</div>` : ''; }
  function bindRefs() { document.querySelectorAll('.refs img').forEach(img => img.onclick = () => { $('#lightbox img').src = img.src; $('#lightbox').classList.add('on'); }); }
  $('#lightbox').onclick = () => $('#lightbox').classList.remove('on');
  const VIDEO_QUALITY = [[16e6, 'High · 16 Mbps'], [8e6, 'Standard · 8 Mbps'], [4e6, 'Small · 4 Mbps']];
  const VIDEO_SIZES = [[720, 'HD · 1280×720'], [1080, 'Full HD · 1920×1080'], [1440, 'QHD · 2560×1440'], [2160, '4K · 3840×2160']];
  S.quality = 8e6; S.height = 1080;
  function videoOptsHtml() {
    const opts = (list, cur) => list.map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`).join('');
    return `<select id="resolution" title="Video resolution. Frames are drawn at 1920×1080: larger sizes are scaled up">${opts(VIDEO_SIZES, S.height)}</select>
      <select id="quality" title="Video bitrate at Full HD (other resolutions scale it)">${opts(VIDEO_QUALITY, S.quality)}</select>`;
  }
  addEventListener('change', e => { if (e.target.id === 'resolution') S.height = +e.target.value; if (e.target.id === 'quality') S.quality = +e.target.value; });
  const exportRow = (sceneButtons, gif = false) => `
    <div class="row">
      ${sceneButtons ? `<button id="exp-scene" class="accent">⬇ Export scene MP4</button><button id="exp-js-silent">Export JavaScript (without sound)</button><button id="exp-js-sound">Export JavaScript (with sound)</button><button id="share-scene">Copy play link</button><button id="exp-movie">🎞 Movie composer</button>
      ${videoOptsHtml()}` : ''}
      <button id="snap">📷 Snapshot PNG</button>
      ${gif ? `<button id="exp-svg" title="Export the current pose or all model-sheet poses as editable SVG on a transparent background (without backdrop)">⬇ Export SVG</button><button id="exp-gif" title="Export the current character view as a looping animation at the selected resolution at 20 fps">⬇ Export GIF</button>
      <label class="ck">GIF resolution <select id="gif-resolution"><option value="960" selected>960×540 · Standard</option><option value="1920">1920×1080 · Full HD</option></select></label>
      <label class="ck">GIF length <select id="gif-duration"><option value="2">2 s</option><option value="4" selected>4 s</option><option value="6">6 s</option><option value="10">10 s</option></select></label>` : ''}
      <div class="progress" id="progress" hidden><div class="track"><div class="bar"></div></div><button id="cancel">Cancel</button></div>
      <span id="status"></span>
    </div>`;
  function bindSnap(name) { $('#snap').onclick = () => canvas.toBlob(b => { downloadBlob(b, `${name()}.png`); status(`Saved ${name()}.png`, 'ok'); }, 'image/png'); }
  function status(msg, cls = '') { const s = $('#status'); if (s) { s.textContent = msg; s.className = cls; } }

  function scenePanel(sc) {
    const fps = sc.fps, N = Math.ceil(sc.duration * fps - 1e-6), inMovie = REGISTRY.movie.includes(sc.id);
    const introVal = sc.openingSound ? 'sound' : !sc.introConfig ? 'off'
      : (sc.introConfig.style === 'storybook'
        ? (sc.introConfig.showTitle ? 'storybook-title' : 'storybook')
        : (sc.introConfig.showTitle ? 'title' : 'crest'));
    const introTunes = typeof STUDIO_INTRO_TUNES !== 'undefined' ? STUDIO_INTRO_TUNES : [{ id: 'oriental', label: 'Oriental (Hijaz)' }];
    const activeTune = sc.introConfig?.tune || 'oriental';
    const introTuneHtml = (sc.isIntroScene || (introVal !== 'off' && introVal !== 'sound'))
      ? `<label class="ck" title="Choose the musical tune for the studio intro">tune <select id="bumper-tune">${introTunes.map(tn => `<option value="${esc(tn.id)}"${activeTune === tn.id ? ' selected' : ''}>${esc(tn.label)}</option>`).join('')}</select></label>`
      : '';
    const showIntroTextInputs = sc.isIntroScene || Boolean(sc.introConfig?.showTitle);
    const introTextInputsHtml = showIntroTextInputs
      ? `<label class="ck" title="${sc.isIntroScene ? "Optional episode title shown after 'proudly presents'" : 'Episode title shown on the studio bumper card'}">title <input type="text" id="bumper-title" placeholder="${sc.isIntroScene ? 'Optional title…' : 'Episode title…'}" value="${esc(sc.introConfig?.title || '')}" style="width:165px"></label>` +
        `<label class="ck" title="Optional subtitle shown below the title">subtitle <input type="text" id="bumper-subtitle" placeholder="Optional subtitle…" value="${esc(sc.introConfig?.subtitle || '')}" style="width:195px"></label>`
      : '';
    const introToggleHtml = sc.isIntroScene
      ? `${introTuneHtml}${introTextInputsHtml}`
      : `<label class="ck" title="Prepend the Safadi Animation Studio intro to this scene">intro <select id="scene-intro"><option value="off"${introVal === 'off' ? ' selected' : ''}>Off</option>${soundOptsHtml(sc.openingSound)}<option value="crest"${introVal === 'crest' ? ' selected' : ''}>Classic crest</option><option value="title"${introVal === 'title' ? ' selected' : ''}>Classic + title</option><option value="storybook"${introVal === 'storybook' ? ' selected' : ''}>Storybook</option><option value="storybook-title"${introVal === 'storybook-title' ? ' selected' : ''}>Storybook + title</option></select></label>${introTuneHtml}${introTextInputsHtml}`;
    const transOpts = typeof SHOT_TRANSITIONS !== 'undefined' ? SHOT_TRANSITIONS : [{ id: 'cut', label: 'Off (Hard cut)' }];
    const activeTrans = sc.transitionConfig?.type || 'cut';
    const activeTransDur = sc.transitionConfig?.dur ?? 1.10;
    const activeTransDir = sc.transitionConfig?.direction || 'ltr';
    const activeTransGrid = `${sc.transitionConfig?.comicCols || 2}x${sc.transitionConfig?.comicRows || 2}`;
    const hasDirTrans = activeTrans === 'storybook' || activeTrans === 'page-curl' || activeTrans === 'comic';
    const dirLabelLtr = activeTrans === 'comic' ? 'Left → Right' : 'Right → Left';
    const dirLabelRtl = activeTrans === 'comic' ? 'Right → Left' : 'Left → Right';
    const gridPresets = typeof COMIC_GRID_PRESETS !== 'undefined' ? COMIC_GRID_PRESETS : [{ id: '2x2', label: '2×2 (4 panels)' }];
    const transGridHtml = activeTrans === 'comic'
      ? `<label class="ck" title="Comic page panel grid layout">grid <select id="scene-transition-grid">${gridPresets.map(g => `<option value="${esc(g.id)}"${activeTransGrid === g.id ? ' selected' : ''}>${esc(g.label)}</option>`).join('')}</select></label>`
      : '';
    const transSpeedHtml = activeTrans !== 'cut'
      ? `<label class="ck" title="Duration of each shot transition">pace <select id="scene-transition-dur"><option value="0.80"${activeTransDur < 0.95 ? ' selected' : ''}>Brisk · 0.80 s</option><option value="1.10"${activeTransDur >= 0.95 && activeTransDur < 1.20 ? ' selected' : ''}>Storybook · 1.10 s</option><option value="1.30"${activeTransDur >= 1.20 && activeTransDur <= 1.45 ? ' selected' : ''}>Comic · 1.30 s</option><option value="1.60"${activeTransDur > 1.45 ? ' selected' : ''}>Relaxed · 1.60 s</option></select></label>` +
        transGridHtml +
        (hasDirTrans ? `<label class="ck" title="${activeTrans === 'comic' ? 'Comic panel reading direction' : 'Direction pages turn'}">dir <select id="scene-transition-dir"><option value="ltr"${activeTransDir === 'ltr' ? ' selected' : ''}>${dirLabelLtr}</option><option value="rtl"${activeTransDir === 'rtl' ? ' selected' : ''}>${dirLabelRtl}</option></select></label>` : '')
      : '';
    const transToggleHtml = !sc.isIntroScene && sc.shots.length > 1
      ? `<label class="ck" title="Choose the transition between shots (e.g. flip pages like a real storybook)">transitions <select id="scene-transition">${transOpts.map(tr => `<option value="${esc(tr.id)}"${activeTrans === tr.id ? ' selected' : ''}>${esc(tr.label)}</option>`).join('')}</select></label>${transSpeedHtml}`
      : '';
    $('#panel').innerHTML = `
      <div class="head"><div class="txt"><h2>${esc(META('scene', sc.id).title)}</h2><div class="muted">${esc(META('scene', sc.id).logline || '')}</div>
        <div class="muted mono">${sc.dir || sc.id} · ${sc.duration} s · ${fps} fps · ${N} frames · ${sc.shots.length} shots · ${inMovie ? 'movie #' + (REGISTRY.movie.indexOf(sc.id) + 1) : 'not in movie'} · audio: <span id="aud">none</span></div>
        <div class="row links">${linksHtml('scene', sc.id)}</div></div>${docBtn()}</div>
      <div class="timeline"><div class="shots" id="shots">${sc.shots.map(([t0, fn], i) => {
        const t1 = i + 1 < sc.shots.length ? sc.shots[i + 1][0] : sc.duration;
        return `<div class="seg" data-i="${i}" data-t="${t0}" style="left:${t0 / sc.duration * 100}%;width:${(t1 - t0) / sc.duration * 100}%" title="${esc(fn.name || 'shot ' + (i + 1))} · ${fmt(t0)}–${fmt(t1)} s">${esc(fn.name || 'shot ' + (i + 1))}</div>`; }).join('')}</div>
        <input type="range" id="scrub" min="0" max="${sc.duration}" step="${1 / fps}" value="0"></div>
      <div class="row">
        <button id="start" title="Home" aria-label="Jump to start"><span aria-hidden="true">⏮</span></button><button id="prev" title="←" aria-label="Previous frame"><span aria-hidden="true">◀︎</span></button><button id="play" class="primary">▶ Play</button><button id="audio-action" hidden>🔊 Enable sound</button><button id="next" title="→" aria-label="Next frame"><span aria-hidden="true">▶︎</span></button><button id="end" title="End" aria-label="Jump to end"><span aria-hidden="true">⏭</span></button>
        <select id="speed" title="playback speed"><option value=".25">¼×</option><option value=".5">½×</option><option value=".75">¾×</option><option value=".8">⅘×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
        <label class="ck"><input type="checkbox" id="loopck"> loop</label>
        ${hasPrompter(sc) ? `<label class="ck" title="Show the voice-over script over the video, to read while you record (T). It is never in an export.">script <select id="script-pos"><option value="off">Off</option><option value="top">Top of video</option><option value="bottom">Bottom of video</option></select></label>` : ''}
        ${introToggleHtml}
        <label class="ck" title="Fade a sound in over the last ${SOUND_CLIP.len} seconds of the video">outro <select id="scene-outro"><option value="off">Off</option>${soundOptsHtml(sc.outroSound)}</select></label>
        ${transToggleHtml}
        ${fxTogglesHtml()}
        <span class="spacer"></span><span id="tt" class="mono"></span>
      </div>
      <div class="row"><button id="rec" class="rec">● Record voice-over</button>
        <label class="ck" title="Microphone">mic <select id="mic"><option value="">System default</option></select></label>
        <span id="mic-level" title="Microphone level" hidden><i></i></span><span id="rec-info" class="mono"></span>
        <button id="rec-del" hidden>Delete recording</button>
        ${sc.narration?.length ? '<button id="exp-vtt" title="The narration script as a WebVTT transcript, at its cue times">⬇ Export VTT</button>' : ''}</div>
      ${exportRow(true)}`;
    $('#rec').onclick = e => { e.target.blur(); rec ? stopRecording() : startRecording(); };
    $('#rec-del').onclick = () => { if (confirm('Delete this voice-over recording? This cannot be undone.')) { pause(); sc.voiceTake = null; scenePanel(sc); } };
    $('#mic').onchange = chooseMic; fillMics();
    if ($('#exp-vtt')) $('#exp-vtt').onclick = () => { saveVTT(sc); status(`Saved ${sc.id}.vtt`, 'ok'); };
    $('#scene-outro').onchange = e => { pause(); const v = e.target.value; if (v === 'off') { sc.outroSound = null; scenePanel(sc); } else chooseSound(sc, v, id => { sc.outroSound = id; }); };
    $('#scrub').oninput = e => { pause(); seek(+e.target.value); };
    document.querySelectorAll('.seg').forEach(s => s.onclick = () => { seek(+s.dataset.t); });
    $('#start').onclick = () => { pause(); seek(0); }; $('#end').onclick = () => { pause(); seek(sc.duration); };
    $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1); $('#play').onclick = toggle;
    $('#speed').value = String(S.speed).replace(/^0/, ''); $('#speed').onchange = e => { S.speed = +e.target.value; syncAudio(); recInfo(); e.target.blur(); };
    $('#loopck').checked = S.loop; $('#loopck').onchange = e => { S.loop = e.target.checked; };
    const scriptSel = $('#script-pos');
    if (scriptSel) { scriptSel.value = S.prompter; scriptSel.onchange = e => { setPrompter(e.target.value); e.target.blur(); }; }   // blur: Space plays again
    const introSel = $('#scene-intro');
    if (introSel && typeof applySceneIntro === 'function') {
      introSel.onchange = e => {
        pause();
        introQuery = undefined;
        const v = e.target.value;
        if (v.startsWith('sound:')) { chooseSound(sc, v, id => { applySceneIntro(sc, false); sc.openingSound = id; S.t = 0; refreshSubs(); }); return; }
        sc.openingSound = null;
        if (v === 'off') {
          applySceneIntro(sc, false);
        } else {
          const isStory = v === 'storybook' || v === 'storybook-title';
          const wantTitle = v === 'title' || v === 'storybook-title';
          const saved = sc._customIntroText || {};
          const nextOpt = { style: isStory ? 'storybook' : 'classic', showTitle: wantTitle };
          if (sc._customIntroTune !== undefined) nextOpt.tune = sc._customIntroTune;
          else if (sc.introConfig?.tune) nextOpt.tune = sc.introConfig.tune;
          if (wantTitle) {
            if (saved.title !== undefined) nextOpt.title = saved.title;
            if (saved.subtitle !== undefined) nextOpt.subtitle = saved.subtitle;
          }
          applySceneIntro(sc, nextOpt);
        }
        S.t = 0; S.dirty = true;
        refreshSubs();
        scenePanel(sc);
      };
    }
    const bTune = $('#bumper-tune');
    if (bTune) {
      bTune.onchange = e => {
        pause();
        introTuneQuery = undefined;
        const tune = e.target.value;
        if (sc.isIntroScene && typeof configureStandaloneIntro === 'function') {
          configureStandaloneIntro(sc, { ...(sc.introConfig || {}), tune });
          S.dirty = true;
          setupAudio(sc);
        } else if (!sc.isIntroScene && typeof applySceneIntro === 'function' && sc.introConfig) {
          sc._customIntroTune = tune;
          applySceneIntro(sc, { ...sc.introConfig, tune });
          S.dirty = true;
          setupAudio(sc);
        }
      };
    }
    const bTitle = $('#bumper-title'), bSub = $('#bumper-subtitle');
    if (bTitle && bSub) {
      if (sc.isIntroScene && typeof configureStandaloneIntro === 'function') {
        let prevHadTitle = Boolean(sc.introConfig?.showTitle);
        const updateStandalone = refreshAudioNow => {
          introTitleQuery = undefined; introSubtitleQuery = undefined;
          const title = bTitle.value.trim(), subtitle = bSub.value.trim();
          const showTitle = Boolean(title || subtitle);
          configureStandaloneIntro(sc, { title, subtitle, showTitle, tune: sc.introConfig?.tune });
          S.dirty = true;
          if (refreshAudioNow || showTitle !== prevHadTitle) {
            prevHadTitle = showTitle;
            setupAudio(sc);
          }
        };
        bTitle.oninput = () => updateStandalone(false);
        bSub.oninput = () => updateStandalone(false);
        bTitle.onchange = () => updateStandalone(true);
        bSub.onchange = () => updateStandalone(true);
      } else if (!sc.isIntroScene && typeof applySceneIntro === 'function') {
        const updateSceneBumperText = () => {
          introTitleQuery = undefined; introSubtitleQuery = undefined;
          const rawTitle = bTitle.value.trim(), subtitle = bSub.value.trim();
          const fallbackTitle = sc._base?.intro?.title || sc.title || META('scene', sc.id).title || '';
          const title = rawTitle || (subtitle ? '' : fallbackTitle);
          sc._customIntroText = { title: rawTitle || fallbackTitle, subtitle };
          applySceneIntro(sc, { ...(sc.introConfig || {}), title, subtitle, showTitle: true });
          S.dirty = true;
        };
        bTitle.oninput = updateSceneBumperText;
        bSub.oninput = updateSceneBumperText;
        bTitle.onchange = updateSceneBumperText;
        bSub.onchange = updateSceneBumperText;
      }
    }
    const transSel = $('#scene-transition');
    if (transSel && typeof applySceneTransition === 'function') {
      transSel.onchange = e => {
        pause();
        transQuery = undefined;
        const v = e.target.value;
        if (v === 'cut') {
          applySceneTransition(sc, false);
        } else {
          const prev = sc.transitionConfig || (typeof sc._baseTransition === 'object' && sc._baseTransition) || {};
          const next = { ...prev, type: v };
          if (sc._customTransDur === undefined) delete next.dur;
          applySceneTransition(sc, next);
        }
        S.dirty = true;
        scenePanel(sc);
      };
    }
    const transDurSel = $('#scene-transition-dur');
    if (transDurSel && typeof applySceneTransition === 'function' && sc.transitionConfig) {
      transDurSel.onchange = e => {
        pause();
        transDurQuery = undefined;
        sc._customTransDur = +e.target.value;
        applySceneTransition(sc, { ...sc.transitionConfig, dur: +e.target.value });
        S.dirty = true;
        setupAudio(sc);
      };
    }
    const transGridSel = $('#scene-transition-grid');
    if (transGridSel && typeof applySceneTransition === 'function' && sc.transitionConfig) {
      transGridSel.onchange = e => {
        pause();
        transGridQuery = undefined;
        applySceneTransition(sc, { ...sc.transitionConfig, grid: e.target.value });
        S.dirty = true;
      };
    }
    const transDirSel = $('#scene-transition-dir');
    if (transDirSel && typeof applySceneTransition === 'function' && sc.transitionConfig) {
      transDirSel.onchange = e => {
        pause();
        transDirQuery = undefined;
        applySceneTransition(sc, { ...sc.transitionConfig, direction: e.target.value });
        S.dirty = true;
        setupAudio(sc);
      };
    }
    $('#exp-scene').onclick = () => runExport([sc.id], `${sc.id}.mp4`);
    $('#exp-js-silent').onclick = () => runJavaScriptExport(sc.id, false);
    $('#exp-js-sound').onclick = () => runJavaScriptExport(sc.id, true);
    $('#share-scene').onclick = async () => {
      const url = new URL(location.href), params = { scene: sc.id, play: 'true' };
      const stNow = typeof fxStyle === 'function' ? fxStyle(sc) : FX.style;
      const stDef = (typeof fxSceneDefault === 'function' ? fxSceneDefault('style', sc) : undefined) ?? 'hand-drawn';
      if (stNow !== stDef) params.style = stNow;
      for (const k of ['lighting', 'shadows', 'motion']) {
        const now = typeof fxEnabled === 'function' ? fxEnabled(k, sc) : !!FX[k];
        const def = (typeof fxSceneDefault === 'function' ? fxSceneDefault(k, sc) : undefined) ?? false;
        if (now !== def) params[k] = now ? '1' : '0';
      }
      if (sc.isIntroScene && sc.introConfig) {
        if (sc.introConfig.title) params.title = sc.introConfig.title;
        if (sc.introConfig.subtitle) params.subtitle = sc.introConfig.subtitle;
        if (sc.introConfig.tune && sc.introConfig.tune !== 'oriental') params.introTune = sc.introConfig.tune;
      } else if (sc.introConfig) {
        params.intro = sc.introConfig.style === 'storybook'
          ? (sc.introConfig.showTitle ? 'storybook-title' : 'storybook')
          : (sc.introConfig.showTitle ? 'title' : '1');
        if (sc.introConfig.tune && sc.introConfig.tune !== 'oriental') params.introTune = sc.introConfig.tune;
        if (sc.introConfig.showTitle) {
          if (sc.introConfig.title) params.title = sc.introConfig.title;
          if (sc.introConfig.subtitle !== undefined) params.subtitle = sc.introConfig.subtitle;
        }
      }
      if (!sc.isIntroScene) {
        if (sc.transitionConfig) {
          params.transition = sc.transitionConfig.type;
          const defDur = sc.transitionConfig.type === 'comic' ? 1.30 : sc.transitionConfig.type === 'dissolve' ? 0.85 : sc.transitionConfig.type === 'fade' ? 0.95 : 1.10;
          if (Math.abs(sc.transitionConfig.dur - defDur) > 0.02) params.transitionDur = String(sc.transitionConfig.dur);
          if (sc.transitionConfig.direction && sc.transitionConfig.direction !== 'ltr') params.transitionDir = sc.transitionConfig.direction;
          if (sc.transitionConfig.type === 'comic' && (sc.transitionConfig.comicCols !== 2 || sc.transitionConfig.comicRows !== 2)) {
            params.transitionGrid = `${sc.transitionConfig.comicCols}x${sc.transitionConfig.comicRows}`;
          }
        } else if (sc._baseTransition) {
          params.transition = 'cut';
        }
      }
      if (hasPrompter(sc) && S.prompter !== 'off') params.script = S.prompter;
      for (const k of ['openingSound', 'outroSound']) if (sc[k] && !SOUND_LIBRARY[sc[k]].uploaded) params[k] = sc[k];
      url.search = new URLSearchParams(params).toString();
      try { await navigator.clipboard.writeText(url.href); status('Play link copied', 'ok'); }
      catch { const input = document.createElement('input'); input.value = url.href; document.body.appendChild(input); input.select(); document.execCommand('copy'); input.remove(); status('Play link copied', 'ok'); }
    };
    $('#exp-movie').onclick = () => select('movie', 'composer');
    $('#audio-action').onclick = () => S.playing ? startAudio(S.t) : play();
    bindSnap(() => `${sc.id}_f${String(Math.round(S.t * fps)).padStart(5, '0')}`);
    bindFxToggles(); setupAudio(sc); playBtn(); bindLinks();
  }

  function moviePanel() {
    const duration = movieDuration();
    $('#panel').innerHTML = `
      <div class="head"><div class="txt"><h2>Movie composer</h2><div class="muted">Choose scenes, trim each clip, and arrange the movie in playback order. Changes are saved in this browser.</div></div></div>
      <div class="row"><select id="add-scene" aria-label="Scene to add">${REGISTRY.scenes.filter(id => ASSETS.scene[id]).map(id => `<option value="${esc(id)}">${esc(META('scene', id).title)}</option>`).join('')}</select><button id="add-clip" class="accent">Add scene</button><button id="load-movie">Load registry order</button><button id="clear-movie" ${movieClips.length ? '' : 'disabled'}>Clear</button><span class="spacer"></span><span class="muted mono">${movieClips.length} clips · ${fmt(duration)} s</span></div>
      <ol class="movie-clips">${movieClips.map((c, i) => `<li data-clip="${i}"><button class="clip-preview" title="Preview from this clip">▶</button><span class="clip-title">${esc(META('scene', c.id).title)}<small>${esc(c.id)}</small></span><label>In <input class="clip-in" type="number" min="0" max="${SCENES[c.id].duration}" step="0.01" value="${fmt(c.start)}" aria-label="Clip ${i + 1} in point"></label><label>Out <input class="clip-out" type="number" min="0" max="${SCENES[c.id].duration}" step="0.01" value="${fmt(c.end)}" aria-label="Clip ${i + 1} out point"></label><span class="muted mono clip-length">${fmt(c.end - c.start)} s</span><button class="clip-up" title="Move up" ${i ? '' : 'disabled'}>↑</button><button class="clip-down" title="Move down" ${i < movieClips.length - 1 ? '' : 'disabled'}>↓</button><button class="clip-remove" title="Remove clip">✕</button></li>`).join('') || '<li class="muted">Add a scene to start your movie.</li>'}</ol>
      <div class="row"><button id="start" title="Start">⏮</button><button id="play" class="primary" ${movieClips.length ? '' : 'disabled'}>▶ Play</button><button id="audio-action" hidden>🔊 Enable sound</button><label class="ck"><input type="checkbox" id="loopck"> loop</label>${fxTogglesHtml()}<input id="scrub" type="range" min="0" max="${duration}" step="0.01" value="${Math.min(S.t, duration)}" ${movieClips.length ? '' : 'disabled'}><span id="tt" class="mono"></span></div>
      <div class="row"><button id="exp-movie" class="accent" ${movieClips.length ? '' : 'disabled'}>⬇ Export movie MP4</button>${videoOptsHtml()}<div class="progress" id="progress" hidden><div class="track"><div class="bar"></div></div><button id="cancel">Cancel</button></div><span id="status"></span></div>`;
    $('#add-clip').onclick = async () => { const id = $('#add-scene').value; status('Loading…'); await requireScene(id); refreshSubs(); movieClips.push({ id, start: 0, end: SCENES[id].duration }); movieChanged(); };
    $('#load-movie').onclick = async () => { status('Loading every movie scene…'); await Promise.all(REGISTRY.movie.map(requireScene)); refreshSubs(); movieClips.splice(0, movieClips.length, ...REGISTRY.movie.filter(id => SCENES[id]).map(id => ({ id, start: 0, end: SCENES[id].duration }))); movieChanged(); };
    $('#clear-movie').onclick = () => { movieClips.length = 0; movieChanged(); };
    document.querySelectorAll('[data-clip]').forEach(row => {
      const i = +row.dataset.clip;
      row.querySelector('.clip-preview').onclick = () => { pause(); seek(movieClips.slice(0, i).reduce((n, c) => n + c.end - c.start, 0)); };
      row.querySelector('.clip-up').onclick = () => { [movieClips[i - 1], movieClips[i]] = [movieClips[i], movieClips[i - 1]]; movieChanged(); };
      row.querySelector('.clip-down').onclick = () => { [movieClips[i + 1], movieClips[i]] = [movieClips[i], movieClips[i + 1]]; movieChanged(); };
      row.querySelector('.clip-remove').onclick = () => { movieClips.splice(i, 1); movieChanged(); };
      for (const [key, sel] of [['start', '.clip-in'], ['end', '.clip-out']]) row.querySelector(sel).onchange = e => {
        const value = +e.target.value, next = { ...movieClips[i], [key]: value };
        if (!Number.isFinite(value) || next.start < 0 || next.end > SCENES[next.id].duration || next.end <= next.start) { e.target.value = fmt(movieClips[i][key]); return; }
        movieClips[i] = next; movieChanged();
      };
    });
    $('#start').onclick = () => { pause(); seek(0); };
    $('#play').onclick = toggle;
    $('#audio-action').onclick = () => S.playing ? startAudio(movieAt(S.t)?.local ?? 0) : play();
    $('#loopck').checked = S.loop; $('#loopck').onchange = e => { S.loop = e.target.checked; };
    $('#scrub').oninput = e => { pause(); seek(+e.target.value); };
    $('#exp-movie').onclick = () => runExport(movieClips.map(c => ({ ...c })), 'movie.mp4');
    bindFxToggles(); playBtn(); hud();
  }
  function movieChanged() {
    pause(); S.t = 0; S.movieActive = -1; saveMovie(); moviePanel(); S.dirty = true;
  }

  function charPanel(e) {
    const locs = REGISTRY.locations.filter(id => ASSETS.location[id]);
    $('#panel').innerHTML = `
      <div class="head"><div class="txt"><h2>${esc(META('character', S.id).title)}</h2><div class="muted">${esc(META('character', S.id).logline || '')}</div>
        <div class="muted mono">characters/${S.id} · unit ${e.unit} world units · ${Object.keys(e.poses || {}).length} poses</div>
        <div class="row links">${linksHtml('character', S.id)}</div></div>${refsHtml(META('character', S.id).refs)}${docBtn()}</div>
      <div class="row">
        <div class="chips"><button class="chip" data-v="pose">Pose</button><button class="chip" data-v="sheet">Model sheet</button></div>
        <label class="ck">Backdrop <select id="bd"><option value="">Paper</option><option value="transparent">Transparent</option>${locs.map(id => `<option value="${id}">${esc(META('location', id).title)} (true scale)</option>`).join('')}</select></label>
        <label class="ck">Zoom <input type="range" id="zoom" min=".5" max="2.5" step=".05" value="${S.char.zoom}"></label>
        <label class="ck"><input type="checkbox" id="anim" checked> animate</label>
        ${fxTogglesHtml()}
      </div>
      <div class="chips" id="poses">${Object.keys(e.poses || {}).map(p => `<button class="chip" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
      ${exportRow(false, true)}`;
    const mark = () => {
      document.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.char.view));
      document.querySelectorAll('[data-p]').forEach(b => { b.classList.toggle('on', b.dataset.p === S.char.pose); b.disabled = S.char.view === 'sheet'; });
      $('#zoom').disabled = S.char.view === 'sheet';
    };
    document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { S.char.view = b.dataset.v; mark(); S.dirty = true; });
    document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { S.char.pose = b.dataset.p; mark(); S.dirty = true; });
    $('#bd').value = S.char.backdrop; $('#bd').onchange = async ev => {
      const v = ev.target.value; if (ASSETS.location[v]) { status('Loading…'); await loadAsset('location', v); status(''); refreshSubs(); }
      S.char.backdrop = v; S.dirty = true;
    };
    $('#zoom').oninput = ev => { S.char.zoom = +ev.target.value; S.dirty = true; };
    $('#anim').onchange = ev => ev.target.checked ? play() : pause();
    const name = () => `${S.id}_${S.char.view === 'sheet' ? 'sheet' : (S.char.pose || 'pose').replace(/\W+/g, '-')}`;
    $('#exp-svg').onclick = () => {
      if (S.exporting) return;
      try {
        const blob = exportCharacterSvg({ entry: e, ...S.char, time: S.t });
        downloadBlob(blob, `${name()}.svg`);
        status(`Saved ${name()}.svg · editable vectors · transparent background`, 'ok');
      } catch (error) { status('⚠ ' + error.message, 'warn'); console.error(error); }
    };
    bindSnap(name); bindFxToggles(); $('#exp-gif').onclick = () => runGifExport(name()); bindRefs(); bindLinks(); mark();
  }

  const CAM_RANGES = { x: [-900, 900, 1], y: [0, 1300, 1], z: [-800, 2380, 1], f: [300, 3000, 10], hy: [-1000, 3000, 1] };
  const CAM_LABELS = { x: 'x · pan', y: 'y · eye height', z: 'z · dolly', f: 'f · focal', hy: 'hy · tilt' };
  function locPanel(l) {
    const chars = REGISTRY.characters.filter(id => ASSETS.character[id]);
    $('#panel').innerHTML = `
      <div class="head"><div class="txt"><h2>${esc(META('location', S.id).title)}</h2><div class="muted">${esc(META('location', S.id).logline || '')}</div>
        <div class="muted mono">locations/${S.id} · spots: ${Object.entries(l.spots || { 'stage mark': { ...l.MARK, y: 0 } }).map(([n, p]) => `${esc(n)} (${p.x}, ${p.y ?? 0}, ${p.z})`).join(' · ')}</div>
        <div class="row links">${linksHtml('location', S.id)}</div></div>${refsHtml(META('location', S.id).refs)}${docBtn()}</div>
      ${l.variants ? `<div class="chips" id="variants"><span class="muted">Version</span> ${Object.keys(l.variants).map(v => `<button class="chip" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : ''}
      <div class="chips" id="cams">${Object.keys(l.cameras || {}).map(c => `<button class="chip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="sliders">${Object.keys(CAM_RANGES).map(k => `<label>${CAM_LABELS[k]}<input type="range" data-k="${k}" min="${CAM_RANGES[k][0]}" max="${CAM_RANGES[k][1]}" step="${CAM_RANGES[k][2]}"><output data-o="${k}"></output></label>`).join('')}</div>
      <div class="row">
        <input type="text" id="camtxt" readonly size="46" class="mono" title="paste into a scene: persp(<this>)"><button id="copycam">Copy camera</button><button id="revcam" title="turn the camera around: look toward −Z (dir: -1) or +Z">⇄ Reverse</button>
        <label class="ck">Stand-in <select id="who"><option value="">none</option>${chars.map(id => `<option value="${id}">${esc(META('character', id).title)}</option>`).join('')}</select></label>
        <select id="whopose" hidden></select>
        <select id="spot" hidden title="where the stand-in goes">${Object.keys(l.spots || {}).map(p => `<option>${esc(p)}</option>`).join('')}</select>
        <label class="ck"><input type="checkbox" id="anim" checked> animate</label>
        ${fxTogglesHtml()}
      </div>
      ${exportRow(false)}`;
    document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.loc.cam = { ...l.cameras[b.dataset.c] }; camUI(); });
    document.querySelectorAll('[data-k]').forEach(r => r.oninput = () => { S.loc.cam[r.dataset.k] = +r.value; camUI(); });
    $('#revcam').onclick = () => { S.loc.cam.dir = (S.loc.cam.dir ?? 1) < 0 ? 1 : -1; camUI(); };
    const variantUI = () => { document.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.loc.variant)); S.dirty = true; };
    if (!l.variants?.[S.loc.variant]) S.loc.variant = Object.keys(l.variants || {})[0] || '';
    document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { S.loc.variant = b.dataset.v; variantUI(); });
    variantUI();
    $('#copycam').onclick = async () => { const txt = $('#camtxt').value; try { await navigator.clipboard.writeText(txt); } catch { $('#camtxt').select(); document.execCommand('copy'); } status('Camera copied: paste it into persp(…) in a scene', 'ok'); };
    const whoUI = () => {
      const sel = $('#whopose'), e = CHARACTERS[S.loc.character]; sel.hidden = !e; $('#spot').hidden = !e || !l.spots;
      if (e) { sel.innerHTML = Object.keys(e.poses || {}).map(p => `<option>${esc(p)}</option>`).join(''); if (!e.poses[S.loc.pose]) S.loc.pose = Object.keys(e.poses)[0]; sel.value = S.loc.pose; }
      S.dirty = true;
    };
    $('#who').value = S.loc.character; $('#who').onchange = async ev => {
      const v = ev.target.value; if (v) { status('Loading…'); await loadAsset('character', v); status(''); refreshSubs(); }
      S.loc.character = v; whoUI();
    };
    $('#whopose').onchange = ev => { S.loc.pose = ev.target.value; S.dirty = true; };
    if (!l.spots?.[S.loc.spot]) S.loc.spot = Object.keys(l.spots || {})[0] || '';
    $('#spot').value = S.loc.spot; $('#spot').onchange = ev => { S.loc.spot = ev.target.value; S.dirty = true; };
    $('#anim').onchange = ev => ev.target.checked ? play() : pause();
    bindSnap(() => `${S.id}_z${Math.round(S.loc.cam.z)}`); bindFxToggles(); bindRefs(); bindLinks(); whoUI(); camUI();
  }
  function camUI() {
    const c = S.loc.cam;
    for (const k of Object.keys(CAM_RANGES)) { const r = document.querySelector(`[data-k="${k}"]`), o = document.querySelector(`[data-o="${k}"]`); if (r) r.value = c[k]; if (o) o.textContent = Math.round(c[k]); }
    const t = $('#camtxt'); if (t) t.value = `{ x: ${Math.round(c.x)}, y: ${Math.round(c.y)}, z: ${Math.round(c.z)}, f: ${Math.round(c.f)}, hy: ${Math.round(c.hy)}${c.dir < 0 ? ', dir: -1' : ''} }`;
    const l = LOCATIONS[S.id]; document.querySelectorAll('[data-c]').forEach(b => { const p = l.cameras[b.dataset.c]; b.classList.toggle('on', (p.dir ?? 1) === (c.dir ?? 1) && Object.keys(CAM_RANGES).every(k => Math.abs(p[k] - c[k]) < .5)); });
    const rv = $('#revcam'); if (rv) rv.classList.toggle('on', c.dir < 0);
    S.dirty = true;
  }

  function updateComicRefineBtn() {
    const btn = $('#comic-refine');
    if (!btn) return;
    const ready = localCaps.local && localCaps.geminiConfigured;
    btn.disabled = !ready || S.comic.refining;
    btn.textContent = S.comic.refining ? '⏳ Refining…' : '✨ Refine with Gemini';
    btn.title = ready
      ? 'Run scripts/illustrate_comic.mjs locally via Gemini Nano Banana 2.1'
      : (localCaps.local
        ? 'Set GEMINI_API_KEY in your environment or .env and restart npm run studio'
        : 'Run npm run studio with GEMINI_API_KEY to refine locally');
  }
  async function printComic(c) {
    const container = $('#comic-print');
    if (!container) return;
    status('Preparing print pages…');
    container.innerHTML = '';
    const off = document.createElement('canvas');
    const wantIll = S.comic.view === 'illustrated';
    const imgPromises = [];
    for (let i = 0; i < c.pages.length; i++) {
      const imgs = wantIll ? await resolveComicPageImages(c, i, S.comic.take) : { hasIllustrated: false };
      const useIll = wantIll && imgs.hasIllustrated;
      renderComicPage(off, c, i, {
        edition: useIll ? 'illustrated' : 'studio',
        lettering: S.comic.lettering,
        images: imgs,
        mode: imgs.mode,
      });
      const div = document.createElement('div');
      div.className = 'print-page';
      const img = document.createElement('img');
      img.alt = `${c.title || c.id} — Page ${i + 1}`;
      img.src = off.toDataURL('image/png');
      div.appendChild(img);
      container.appendChild(div);
      imgPromises.push(img.decode().catch(() => {}));
    }
    await Promise.all(imgPromises);
    status(`Printing ${c.pages.length} page${c.pages.length === 1 ? '' : 's'}…`, 'ok');
    window.print();
  }
  async function refineComicWithGemini(c) {
    if (S.comic.refining || !localCaps.local || !localCaps.geminiConfigured) return;
    S.comic.refining = true;
    updateComicRefineBtn();
    status(`Refining ${c.id} page ${S.comic.page + 1} with Gemini…`);
    try {
      const m = META('comic', c.id);
      const b = BOOKS[c.book];
      const mode = m.illustration?.mode || b?.defaults?.illustration?.mode || 'page';
      const payload = { comicId: c.id, page: S.comic.page + 1, mode };
      if (mode === 'panel' && S.comic.panel != null) payload.panel = S.comic.panel + 1;
      const res = await fetch('/api/illustrate-comic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      _comicImgCache.clear();
      await reloadComicIllustrations(c.id);
      S.comic.take = 'approved';
      S.comic.images = await resolveComicPageImages(c, S.comic.page, S.comic.take);
      if (S.comic.view === 'studio') S.comic.view = 'illustrated';
      comicPanel(c);
      syncComicUrl();
      refreshSubs();
      S.dirty = true;
      status(`Refined page ${S.comic.page + 1} (${data.cached ? 'cached' : 'generated'})`, 'ok');
    } catch (e) {
      status('⚠ ' + e.message, 'warn');
      console.error(e);
    } finally {
      S.comic.refining = false;
      updateComicRefineBtn();
    }
  }
  function comicPanelLabel(slot) {
    const clean = String(slot.id || '')
      .replace(/^p\d+[_-]?/i, '')
      .replace(/^panel[_-]?\d+[_-]?/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();
    const titled = clean ? clean.replace(/\b\w/g, ch => ch.toUpperCase()) : '';
    return titled ? `${slot.index + 1} · ${titled}` : `Panel ${slot.index + 1}`;
  }
  function setComicPanel(c, nextPanel) {
    const panels = computePageLayout(c, S.comic.page).panels;
    const normalized = nextPanel == null ? null : clamp(nextPanel, 0, Math.max(0, panels.length - 1));
    if (normalized === S.comic.panel) return;
    S.comic.panel = normalized;
    comicPanel(c);
    syncComicUrl();
    S.dirty = true;
  }
  function comicPanel(c) {
    const m = META('comic', c.id), b = BOOKS[c.book];
    const layout = computePageLayout(c, S.comic.page);
    const pagePanels = layout.panels;
    const activeSlot = S.comic.panel != null ? pagePanels[S.comic.panel] : null;
    const totalPages = c.pages.length;
    const totalPanels = c.pages.reduce((n, _, i) => n + computePageLayout(c, i).panels.length, 0);
    const modeLabel = m.illustration?.mode || b?.defaults?.illustration?.mode || 'page';
    const trim = b?.size?.trim ? ` (${b.size.trim})` : '';
    const imgs = S.comic.images || { hasIllustrated: false, takes: [] };
    const takes = imgs.takes || [];
    const hasTakes = takes.length > 0;
    const dimLabel = activeSlot
      ? `panel ${activeSlot.index + 1}/${pagePanels.length} (${activeSlot.w}×${activeSlot.h})`
      : `${layout.width}×${layout.height}${trim}`;
    $('#panel').innerHTML = `
      <div class="head"><div class="txt"><h2>${esc(m.title)}</h2><div class="muted">${esc(m.logline || '')}</div>
        <div class="muted mono">${esc(c.dir || c.id)} · ${esc(b?.title || c.book || 'Book')} · ${esc(dimLabel)} · ${totalPages} page${totalPages === 1 ? '' : 's'} · ${totalPanels} panels · mode: ${esc(modeLabel)}</div>
        <div class="row links">${linksHtml('comic', c.id)}</div></div>${refsHtml(m.refs)}${docBtn()}</div>
      <div class="row">
        <button id="comic-prev" title="Previous page (← or ⇧+← in panel view)" ${S.comic.page <= 0 ? 'disabled' : ''}>◀︎ Prev</button>
        <div class="chips" id="comic-pages">${c.pages.map((p, i) => `<button class="chip${i === S.comic.page ? ' on' : ''}" data-pg="${i}">Page ${i + 1}</button>`).join('')}</div>
        <button id="comic-next" title="Next page (→ or ⇧+→ in panel view)" ${S.comic.page >= totalPages - 1 ? 'disabled' : ''}>Next ▶︎</button>
        <span class="spacer"></span>
        <div class="chips">
          <button class="chip${S.comic.view === 'studio' ? ' on' : ''}" data-cview="studio">Studio (Code)</button>
          <button class="chip${S.comic.view === 'illustrated' ? ' on' : ''}" data-cview="illustrated">Illustrated (Gemini)</button>
          <button class="chip${S.comic.view === 'split' ? ' on' : ''}" data-cview="split">Side by Side</button>
        </div>
        <div class="chips">
          <button class="chip${S.comic.fit === 'page' ? ' on' : ''}" data-cfit="page" title="Fit full view in viewport">Fit page</button>
          <button class="chip${S.comic.fit === 'width' ? ' on' : ''}" data-cfit="width" title="Scrollable full-width reading mode">Fit width</button>
        </div>
        <label class="ck" title="Show speech bubbles, captions, and SFX"><input type="checkbox" id="comic-lettering"${S.comic.lettering ? ' checked' : ''}> lettering</label>
        ${hasTakes ? `<label class="ck">Take <select id="comic-take"><option value="approved"${S.comic.take === 'approved' ? ' selected' : ''}>approved</option>${takes.filter(t => t.id !== 'approved').map(t => `<option value="${esc(t.id)}"${S.comic.take === t.id ? ' selected' : ''}>${esc(t.id)}</option>`).join('')}</select></label>` : ''}
      </div>
      ${pagePanels.length ? `<div class="row">
        <span class="muted">Panels</span>
        <button id="comic-panel-prev" title="Previous panel (← in panel view)" aria-label="Previous panel" ${S.comic.panel == null ? 'disabled' : ''}><span aria-hidden="true">◀︎</span></button>
        <div class="chips" id="comic-panels">
          <button class="chip${S.comic.panel == null ? ' on' : ''}" data-cpanel="all" title="Show the full page (Esc)">Full page</button>
          ${pagePanels.map(slot => `<button class="chip${S.comic.panel === slot.index ? ' on' : ''}" data-cpanel="${slot.index}" title="${esc(`${slot.id} · ${slot.w}×${slot.h}`)}">${esc(comicPanelLabel(slot))}</button>`).join('')}
        </div>
        <button id="comic-panel-next" title="Next panel (→ in panel view)" aria-label="Next panel" ${S.comic.panel != null && S.comic.panel >= pagePanels.length - 1 ? 'disabled' : ''}><span aria-hidden="true">▶︎</span></button>
      </div>` : ''}
      <div class="row">
        <button id="snap">📷 Snapshot PNG</button>
        <button id="comic-print-btn">🖨 Print / Save PDF</button>
        <button id="comic-refine" class="accent">✨ Refine with Gemini</button>
        <span id="status"></span>
      </div>`;

    const goPage = async idx => {
      const next = clamp(idx, 0, Math.max(0, totalPages - 1));
      if (next === S.comic.page) return;
      S.comic.page = next;
      S.comic.panel = null;
      S.comic.take = 'approved';
      await loadActiveComicImages();
      comicPanel(c);
      syncComicUrl();
    };
    $('#comic-prev').onclick = () => goPage(S.comic.page - 1);
    $('#comic-next').onclick = () => goPage(S.comic.page + 1);
    document.querySelectorAll('[data-pg]').forEach(btn => btn.onclick = () => goPage(+btn.dataset.pg));
    const pPrev = $('#comic-panel-prev'), pNext = $('#comic-panel-next');
    if (pPrev) pPrev.onclick = () => setComicPanel(c, S.comic.panel <= 0 ? null : S.comic.panel - 1);
    if (pNext) pNext.onclick = () => setComicPanel(c, S.comic.panel == null ? 0 : S.comic.panel + 1);
    document.querySelectorAll('[data-cpanel]').forEach(btn => btn.onclick = () => {
      setComicPanel(c, btn.dataset.cpanel === 'all' ? null : +btn.dataset.cpanel);
    });
    document.querySelectorAll('[data-cview]').forEach(btn => btn.onclick = () => {
      S.comic.view = btn.dataset.cview;
      document.querySelectorAll('[data-cview]').forEach(x => x.classList.toggle('on', x.dataset.cview === S.comic.view));
      syncComicUrl();
      S.dirty = true;
    });
    document.querySelectorAll('[data-cfit]').forEach(btn => btn.onclick = () => {
      S.comic.fit = btn.dataset.cfit;
      document.querySelectorAll('[data-cfit]').forEach(x => x.classList.toggle('on', x.dataset.cfit === S.comic.fit));
      syncStageCanvas();
    });
    $('#comic-lettering').onchange = e => { S.comic.lettering = e.target.checked; S.dirty = true; };
    const takeSel = $('#comic-take');
    if (takeSel) takeSel.onchange = async e => { S.comic.take = e.target.value; await loadActiveComicImages(); };
    $('#snap').onclick = () => {
      const part = activeSlot ? `_${activeSlot.id}` : '';
      const base = `${c.id}_p${String(S.comic.page + 1).padStart(2, '0')}${part}_${S.comic.view}`;
      if (S.comic.view === 'split') {
        const gap = 24, out = document.createElement('canvas');
        out.width = canvas.width + compareCanvas.width + gap;
        out.height = Math.max(canvas.height, compareCanvas.height);
        const ctx = out.getContext('2d');
        ctx.fillStyle = '#0f0b10'; ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(canvas, 0, 0);
        ctx.drawImage(compareCanvas, canvas.width + gap, 0);
        out.toBlob(b => { downloadBlob(b, `${base}.png`); status(`Saved ${base}.png`, 'ok'); }, 'image/png');
      } else {
        canvas.toBlob(b => { downloadBlob(b, `${base}.png`); status(`Saved ${base}.png`, 'ok'); }, 'image/png');
      }
    };
    $('#comic-print-btn').onclick = () => printComic(c);
    $('#comic-refine').onclick = () => refineComicWithGemini(c);
    updateComicRefineBtn();
    bindRefs();
    bindLinks();
  }

  // ---------- prompter: the voice-over script over the video, for recording the voice while you watch ----------
  // Scenes opt in with `prompter: true` in asset.js; the lines come from scene({ narration: [{ text, at, dur, panel }] }).
  // It is HTML above the canvas, so snapshots and exports never contain it.
  const PROMPTER_POS = ['off', 'bottom', 'top'];
  S.prompter = (() => {
    const asked = q.get('script');
    if (PROMPTER_POS.includes(asked)) return asked;
    if (S.playMode) return 'off';                                      // a shared play link shows the script only if it says so
    try { const saved = localStorage.getItem('studio.prompter'); if (PROMPTER_POS.includes(saved)) return saved; } catch {}
    return 'off';
  })();
  let prompterLast = S.prompter === 'off' ? 'top' : S.prompter, prompterKey = null;
  const hasPrompter = sc => Boolean(sc?.narration?.length && META('scene', sc.id)?.prompter);
  function setPrompter(pos) {
    S.prompter = pos; if (pos !== 'off') prompterLast = pos;
    if (!S.playMode) try { localStorage.setItem('studio.prompter', pos); } catch {}
    const sel = $('#script-pos'); if (sel) sel.value = pos;
    if (S.playMode) history.replaceState(null, '', sceneUrl(S.id));
    drawPrompter();
  }
  function drawPrompter() {
    const el = $('#prompter'), sc = S.mode === 'scene' ? SCENES[S.id] : null;
    const t = S.t - (sc?.introOffset || 0), lines = hasPrompter(sc) ? sc.narration : [];
    const i = S.prompter === 'off' ? -1 : lines.findIndex(l => t < l.at + l.dur);      // the line being read, or the next one up
    el.hidden = i < 0;
    if (i < 0) return;
    el.dataset.pos = S.prompter;
    const l = lines[i], key = `${sc.id}:${i}`, plain = s => s.replace(/[*_`]/g, '');
    if (key !== prompterKey || !el.firstChild) {
      prompterKey = key;
      const at = `${Math.floor(l.at / 60)}:${(l.at % 60).toFixed(1).padStart(4, '0')}`;
      el.innerHTML = `<div class="box"><div class="cue"><span>Panel ${l.panel} · line ${i + 1} of ${lines.length} · cue ${at}</span><b></b></div>
        <div class="line">${plain(l.text).trim().split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' ')}</div>
        <div class="next">${lines[i + 1] ? 'Next: ' + esc(plain(lines[i + 1].text)) : 'Last line'}</div></div>`;
    }
    const lead = l.at - t, off = sc.introOffset || 0;
    const wait = lead > 0 ? (videoTime(sc, off + l.at) - videoTime(sc, S.t)) / (rec ? 1 : S.speed) : 0, words = el.querySelectorAll('.line span'), said = lead > 0 ? 0 : Math.floor((t - l.at) / l.dur * words.length) + 1;
    el.querySelector('.cue b').textContent = lead > 0 ? `starts in ${wait.toFixed(1)} s` : '● read';
    words.forEach((w, n) => w.classList.toggle('said', n < said));
  }

  // ---------- HUD ----------
  function hud() {
    drawPrompter(); if (rec) recInfo();
    if (S.mode === 'movie') {
      const at = movieAt(S.t), tt = $('#tt'), sb = $('#scrub');
      if (tt) tt.textContent = `${fmt(S.t)} / ${fmt(movieDuration())} s${at ? ' · ' + META('scene', at.clip.id).title : ''}`;
      if (sb && document.activeElement !== sb) sb.value = S.t;
      document.querySelectorAll('[data-clip]').forEach(row => row.classList.toggle('on', +row.dataset.clip === at?.index));
      return;
    }
    if (S.mode !== 'scene') return;
    const sc = SCENES[S.id], fps = sc.fps, N = Math.ceil(sc.duration * fps - 1e-6), sh = shotAt(sc, clamp(S.t, 0, sc.duration - 1e-6));
    const tt = $('#tt'); if (tt) tt.textContent = `${S.t.toFixed(2)} s · frame ${Math.min(N - 1, Math.round(S.t * fps))} / ${N - 1} · ${sh.fn.name || 'shot'} +${(S.t - sh.t0).toFixed(2)} s`;
    const sb = $('#scrub'); if (sb && document.activeElement !== sb) sb.value = S.t;
    document.querySelectorAll('.seg').forEach(s => s.classList.toggle('on', +s.dataset.i === sh.index));
  }

  // ---------- export ----------
  let ctrl = null;
  async function runJavaScriptExport(id, sound) {
    if (S.exporting) return;
    pause(); S.exporting = true; ctrl = new AbortController();
    const controls = [...document.querySelectorAll('#panel button, #panel input, #panel select')]
      .filter(el => el.id !== 'cancel').map(el => [el, el.disabled]);
    controls.forEach(([el]) => el.disabled = true);
    const prog = $('#progress'), bar = prog.querySelector('.bar'); prog.hidden = false;
    $('#cancel').onclick = () => ctrl.abort();
    try {
      const blob = await exportSceneJavaScript({ id, sound, signal: ctrl.signal,
        onProgress: (p, msg) => { bar.style.width = (p * 100).toFixed(1) + '%'; status(msg); } });
      const base = id + (sound ? '.with-sound' : '.silent');
      const name = base + '.js', htmlName = base + '.html';
      const htmlBlob = sceneJavaScriptHtmlBlob({ id, scriptName: name, title: META('scene', id).title || id });
      downloadBlob(blob, name);
      setTimeout(() => downloadBlob(htmlBlob, htmlName), 150);
      status('Saved ' + name + ' + ' + htmlName + ' · ' + (blob.size / 1e6).toFixed(1) + ' MB · Open ' + htmlName + ' in a browser to test', 'ok');
    } catch (e) {
      status(e.name === 'AbortError' ? 'Export cancelled' : '⚠ ' + e.message, 'warn');
      if (e.name !== 'AbortError') console.error(e);
    } finally {
      S.exporting = false; prog.hidden = true;
      controls.forEach(([el, disabled]) => el.disabled = disabled); S.dirty = true;
    }
  }
  async function runGifExport(name) {
    if (S.exporting) return;
    const options = { entry: CHARACTERS[S.id], ...S.char, backdrop: S.char.backdrop,
      start: S.t, duration: +$('#gif-duration').value, width: +$('#gif-resolution').value };
    const wasPlaying = S.playing;
    pause(); S.exporting = true; ctrl = new AbortController();
    const controls = [...document.querySelectorAll('#panel button, #panel input, #panel select')]
      .filter(el => el.id !== 'cancel').map(el => [el, el.disabled]);
    controls.forEach(([el]) => el.disabled = true);
    const prog = $('#progress'), bar = prog.querySelector('.bar');
    prog.hidden = false; bar.style.width = '0%'; status('Preparing GIF…');
    $('#cancel').onclick = () => ctrl.abort();
    try {
      const blob = await exportCharacterGif({ ...options, signal: ctrl.signal,
        onProgress: (p, msg) => { bar.style.width = (p * 100).toFixed(1) + '%'; status(msg); } });
      downloadBlob(blob, `${name}.gif`);
      status(`Saved ${name}.gif · ${blob.width}×${blob.height} · ${options.duration} s · ${blob.frames} frames · ${(blob.size / 1e6).toFixed(1)} MB`, 'ok');
    } catch (e) {
      status(e.name === 'AbortError' ? 'Export cancelled' : '⚠ ' + e.message, 'warn');
      if (e.name !== 'AbortError') console.error(e);
    } finally {
      S.exporting = false; prog.hidden = true;
      controls.forEach(([el, disabled]) => el.disabled = disabled);
      S.dirty = true; if (wasPlaying) play();
    }
  }
  async function runExport(ids, name) {
    if (S.exporting || rec) return false;
    let saved = false;
    pause(); S.exporting = true; ctrl = new AbortController();
    const prog = $('#progress'), bar = prog.querySelector('.bar');
    prog.hidden = false; bar.style.width = '0%'; document.querySelectorAll('#exp-scene,#exp-movie,#exp-js-silent,#exp-js-sound,#snap').forEach(b => b.disabled = true);
    $('#cancel').onclick = () => ctrl.abort();
    try {
      const blob = await exportVideo({ scenes: ids, bitrate: S.quality, height: S.height, signal: ctrl.signal, onProgress: (p, msg) => { bar.style.width = (p * 100).toFixed(1) + '%'; status(msg); } });
      downloadBlob(blob, name);
      for (const clip of ids) { const take = SCENES[clip.id ?? clip].voiceTake; if (take) take.saved = true; }
      saved = true;
      status(`Saved ${name}: ${blob.width}×${blob.height}, ${blob.frames} frames, ${(blob.size / 1e6).toFixed(1)} MB, encoded in ${blob.seconds.toFixed(1)} s` + (blob.warnings.length ? ` · ⚠ ${blob.warnings.join(' · ')}` : ''), blob.warnings.length ? 'warn' : 'ok');
    } catch (e) {
      status(e.name === 'AbortError' ? 'Export cancelled' : '⚠ ' + e.message, 'warn'); if (e.name !== 'AbortError') console.error(e);
    } finally {
      S.exporting = false; prog.hidden = true; document.querySelectorAll('#exp-scene,#exp-movie,#exp-js-silent,#exp-js-sound,#snap').forEach(b => b.disabled = false);
      if (S.mode === 'scene') useScene(S.id);
      else if (S.mode === 'movie') S.movieActive = -1;
      S.dirty = true;
    }
    return saved;
  }

  // ---------- canvas mouse, touch + keyboard ----------
  let drag = null, pinch = null, comicSwipe = null, suppressComicClickUntil = 0;
  const activePointers = new Map();
  async function stepComicSwipe(dir) {
    const c = COMICS[S.id];
    if (!c) return;
    const goPage = async (idx, initialPanel = null) => {
      const next = clamp(idx, 0, Math.max(0, c.pages.length - 1));
      if (next === S.comic.page) return;
      S.comic.page = next; S.comic.panel = initialPanel; S.comic.take = 'approved';
      await loadActiveComicImages(); comicPanel(c); syncComicUrl();
    };
    if (S.comic.panel != null) {
      const count = computePageLayout(c, S.comic.page).panels.length;
      if (dir > 0) {
        if (S.comic.panel < count - 1) setComicPanel(c, S.comic.panel + 1);
        else if (S.comic.page < c.pages.length - 1) await goPage(S.comic.page + 1, 0);
      } else {
        if (S.comic.panel > 0) setComicPanel(c, S.comic.panel - 1);
        else if (S.comic.page > 0) {
          const prevCount = computePageLayout(c, S.comic.page - 1).panels.length;
          await goPage(S.comic.page - 1, Math.max(0, prevCount - 1));
        } else setComicPanel(c, null);
      }
      return;
    }
    await goPage(S.comic.page + dir, null);
  }
  function bindComicSwipe(el) {
    if (!el) return;
    el.addEventListener('pointerdown', e => {
      if (S.mode !== 'comic' || e.pointerType === 'mouse' || !e.isPrimary) return;
      comicSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    });
    el.addEventListener('pointerup', e => {
      if (!comicSwipe || comicSwipe.id !== e.pointerId) return;
      const dx = e.clientX - comicSwipe.x, dy = e.clientY - comicSwipe.y, dt = performance.now() - comicSwipe.t;
      comicSwipe = null;
      if (S.mode !== 'comic' || dt > 650) return;
      if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        suppressComicClickUntil = performance.now() + 350;
        stepComicSwipe(dx < 0 ? 1 : -1);
      }
    });
    el.addEventListener('pointercancel', e => { if (comicSwipe?.id === e.pointerId) comicSwipe = null; });
  }
  bindComicSwipe(canvas);
  bindComicSwipe(compareCanvas);

  canvas.addEventListener('pointerdown', e => {
    if (S.mode !== 'location') return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (activePointers.size === 1) {
      drag = { x: e.clientX, y: e.clientY, cam: { ...S.loc.cam } };
      pinch = null;
    } else if (activePointers.size === 2) {
      const [a, b] = [...activePointers.values()];
      pinch = { dist: Math.hypot(b.x - a.x, b.y - a.y) || 1, z: S.loc.cam.z, dir: S.loc.cam.dir < 0 ? -1 : 1 };
      drag = null;
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (S.mode !== 'location' || !activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && activePointers.size >= 2) {
      const [a, b] = [...activePointers.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      S.loc.cam.z = clamp(pinch.z + (dist - pinch.dist) * 3.5 * pinch.dir, -800, 2380);
      camUI();
      return;
    }
    if (!drag) return;
    const k = W / canvas.clientWidth, dir = drag.cam.dir < 0 ? -1 : 1, dz = Math.max(200, (1200 - drag.cam.z) * dir);
    S.loc.cam.x = clamp(drag.cam.x - (e.clientX - drag.x) * k * dz / drag.cam.f * dir, -900, 900);
    S.loc.cam.hy = clamp(drag.cam.hy + (e.clientY - drag.y) * k, -1000, 3000); camUI();
  });
  const endLocPointer = e => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinch = null;
    if (activePointers.size === 1 && S.mode === 'location') {
      const [p] = activePointers.values();
      drag = { x: p.x, y: p.y, cam: { ...S.loc.cam } };
    } else if (activePointers.size === 0) {
      drag = null;
    }
  };
  canvas.addEventListener('pointerup', endLocPointer);
  canvas.addEventListener('pointercancel', endLocPointer);
  canvas.addEventListener('wheel', e => {
    if (S.mode !== 'location') return; e.preventDefault(); const c = S.loc.cam;
    if (e.shiftKey || e.altKey) c.f = clamp(c.f * Math.exp(-(e.deltaY || e.deltaX) * .0015), 300, 3000); else c.z = clamp(c.z - e.deltaY * 1.2 * (c.dir < 0 ? -1 : 1), -800, 2380);
    camUI();
  }, { passive: false });
  canvas.addEventListener('click', e => {
    if (performance.now() < suppressComicClickUntil) return;
    if (S.mode !== 'comic' || S.comic.panel != null || !COMICS[S.id]) return;
    const c = COMICS[S.id], rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) * (canvas.width / rect.width);
    const py = (e.clientY - rect.top) * (canvas.height / rect.height);
    const hit = computePageLayout(c, S.comic.page).panels.find(p => px >= p.x && px <= p.x + p.w && py >= p.y && py <= p.y + p.h);
    if (hit) setComicPanel(c, hit.index);
  });
  addEventListener('keydown', e => {
    if (S.exporting) return;
    if (e.target.matches('input, select') || S.mode === 'doc') return;
    if (S.mode === 'comic') {
      const c = COMICS[S.id];
      if (!c) return;
      const goPage = async idx => {
        const next = clamp(idx, 0, Math.max(0, c.pages.length - 1));
        if (next === S.comic.page) return;
        S.comic.page = next; S.comic.panel = null; S.comic.take = 'approved';
        await loadActiveComicImages(); comicPanel(c); syncComicUrl();
      };
      if (e.code === 'Escape' && S.comic.panel != null) { e.preventDefault(); setComicPanel(c, null); return; }
      if (S.comic.panel != null && !e.shiftKey) {
        const count = computePageLayout(c, S.comic.page).panels.length;
        if (e.code === 'ArrowLeft') { e.preventDefault(); setComicPanel(c, S.comic.panel <= 0 ? null : S.comic.panel - 1); return; }
        if (e.code === 'ArrowRight') { e.preventDefault(); if (S.comic.panel < count - 1) setComicPanel(c, S.comic.panel + 1); return; }
        if (e.code === 'Home') { e.preventDefault(); setComicPanel(c, 0); return; }
        if (e.code === 'End') { e.preventDefault(); setComicPanel(c, count - 1); return; }
        return;
      }
      if (e.code === 'ArrowLeft') { e.preventDefault(); goPage(S.comic.page - 1); }
      if (e.code === 'ArrowRight') { e.preventDefault(); goPage(S.comic.page + 1); }
      if (e.code === 'Home') { e.preventDefault(); goPage(0); }
      if (e.code === 'End') { e.preventDefault(); goPage(c.pages.length - 1); }
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); toggle(); return; }
    if (S.mode === 'location') {
      const c = S.loc.cam, m = e.shiftKey ? 4 : 1, keys = { KeyW: ['z', 30], KeyS: ['z', -30], KeyA: ['x', -20], KeyD: ['x', 20], KeyQ: ['y', 15], KeyE: ['y', -15], KeyR: ['hy', 20], KeyF: ['hy', -20] };
      if (keys[e.code]) { const [k, d] = keys[e.code], dir = (k === 'x' || k === 'z') && c.dir < 0 ? -1 : 1; c[k] = clamp(c[k] + d * m * dir, CAM_RANGES[k][0], CAM_RANGES[k][1]); camUI(); }
      return;
    }
    if (S.mode === 'movie') {
      if (e.code === 'ArrowLeft') { e.preventDefault(); seek(S.t - (e.shiftKey ? 1 : 1 / 24)); }
      if (e.code === 'ArrowRight') { e.preventDefault(); seek(S.t + (e.shiftKey ? 1 : 1 / 24)); }
      if (e.code === 'Home') seek(0);
      if (e.code === 'End') seek(movieDuration());
      return;
    }
    if (S.mode !== 'scene') return;
    if (e.code === 'KeyT' && !e.ctrlKey && !e.metaKey && !e.altKey && hasPrompter(SCENES[S.id])) setPrompter(S.prompter === 'off' ? prompterLast : 'off');
    if (e.code === 'ArrowLeft') { e.preventDefault(); e.shiftKey ? seek(S.t - 1) : step(-1); }
    if (e.code === 'ArrowRight') { e.preventDefault(); e.shiftKey ? seek(S.t + 1) : step(1); }
    if (e.code === 'Home') seek(0);
    if (e.code === 'End') seek(SCENES[S.id].duration);
  });

  // ---------- start ----------
  buildSidebar();
  if (S.playMode) {
    document.body.classList.add('play-mode');
    await select('scene', first);
    if (q.has('t')) seek(+q.get('t'));
    play();
  }
  else if (q.has('movie')) await select('movie', 'composer');
  else if (q.has('doc')) { await select('scene', REGISTRY.movie[0]); await select('doc', q.get('doc')); }
  else if (q.has('comic')) {
    const cid = q.get('comic');
    if (q.has('page')) S.comic.page = Math.max(0, (+q.get('page') || 1) - 1);
    if (q.has('panel')) {
      const pn = +q.get('panel');
      if (Number.isInteger(pn) && pn >= 1) S.comic.panel = pn - 1;
    }
    const v = q.get('view');
    if (v === 'studio' || v === 'illustrated' || v === 'split') S.comic.view = v;
    const ok = ASSETS.comic[cid];
    await select(ok ? 'comic' : 'scene', ok ? cid : REGISTRY.movie[0], false, { reveal: true });
  }
  else {
    const hasQuery = q.has('character') || q.has('location') || q.has('scene');
    const [mode, id] = q.has('character') ? ['character', q.get('character')] : q.has('location') ? ['location', q.get('location')] : ['scene', q.get('scene') || REGISTRY.movie[0]];
    const ok = ASSETS[mode][id];
    await select(ok ? mode : 'scene', ok ? id : REGISTRY.movie[0], false, { reveal: hasQuery });
  }
  if (q.has('t') && !S.playMode && S.mode !== 'comic') seek(+q.get('t'));
  window.studio = { S, select, seek, runExport };
  requestAnimationFrame(loop);
})().catch(e => { document.body.insertAdjacentHTML('afterbegin', `<pre id="err">${e.stack || e}</pre>`); console.error(e); });
