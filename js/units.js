/* Armazón — sistemas de unidades.
   Internamente todo se guarda en kN, m (E en kN/m², A en m², I en m⁴; esfuerzos en kPa).
   Cada magnitud puede cambiarse a mano (p. ej. E de GPa a kPa): la elección se guarda por sistema
   (SI o inglés) y se aplica encima de las unidades por defecto. */
(function (ARM) {
  'use strict';

  /* Almacenamiento propio de la calculadora estructural (claves feystruc.est.*), separado de la versión con Suelos,
     que en feystruc.github.io comparte el mismo dominio y usa las claves armazon.*. Fuera de ese dominio (local,
     claude.ai), si la clave nueva no existe se toma una vez la antigua, para no perder lo guardado antes. */
  const SHARED_HOST = /(^|\.)feystruc\.github\.io$/i.test(location.hostname);
  ARM.store = {
    get(key, oldKey) {
      try {
        let v = localStorage.getItem(key);
        if (v == null && oldKey && !SHARED_HOST) v = localStorage.getItem(oldKey);
        return v;
      } catch (e) { return null; }
    },
    set(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* almacenamiento no disponible */ } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) { /* */ } },
  };

  const KIP = 4.4482216152605, FT = 0.3048, IN = 0.0254, KGF = 9.80665e-3, LB = KIP / 1000;
  const STORE = 'feystruc.est.units', OLD_STORE = 'armazon.units.custom';

  // [símbolo, factor a SI interno]
  const SYSTEMS = {
    SI: {
      id: 'SI', name: 'SI · kN, m',
      force: ['kN', 1], length: ['m', 1], moment: ['kN·m', 1], dist: ['kN/m', 1],
      E: ['GPa', 1e6], A: ['cm²', 1e-4], I: ['cm⁴', 1e-8],
      disp: ['mm', 1e-3], rot: ['rad', 1], grid: 0.5,
      EI: ['kN·m²', 1], AE: ['kN', 1],
      press: ['kPa', 1], gamma: ['kN/m³', 1],
    },
    US: {
      id: 'US', name: 'Inglés · k, ft',
      force: ['k', KIP], length: ['ft', FT], moment: ['k·ft', KIP * FT], dist: ['k/ft', KIP / FT],
      E: ['ksi', KIP / (IN * IN)], A: ['in²', IN * IN], I: ['in⁴', IN ** 4],
      disp: ['in', IN], rot: ['rad', 1], grid: FT,
      EI: ['k·ft²', KIP * FT * FT], AE: ['k', KIP],
      // esfuerzo (lo usa js/member.js, sin cargar) y peso unitario: no aparecen en la ventana Unidades
      press: ['lb/ft²', LB / (FT * FT)], gamma: ['lb/ft³', LB / (FT * FT * FT)],
    },
  };

  /* Unidades que se pueden elegir para cada magnitud (de ambos sistemas). */
  const CATALOG = {
    force: { name: 'Fuerza', list: [['kN', 1], ['N', 1e-3], ['MN', 1e3], ['kgf', KGF], ['tf', 1000 * KGF], ['k', KIP], ['lb', LB]] },
    length: { name: 'Longitud', list: [['m', 1], ['cm', 0.01], ['mm', 1e-3], ['ft', FT], ['in', IN]] },
    moment: { name: 'Momento', list: [['kN·m', 1], ['N·m', 1e-3], ['kN·cm', 0.01], ['kgf·m', KGF], ['kgf·cm', KGF * 0.01], ['tf·m', 1000 * KGF], ['k·ft', KIP * FT], ['k·in', KIP * IN], ['lb·ft', LB * FT], ['lb·in', LB * IN]] },
    dist: { name: 'Carga distribuida', list: [['kN/m', 1], ['N/m', 1e-3], ['kgf/m', KGF], ['tf/m', 1000 * KGF], ['k/ft', KIP / FT], ['lb/ft', LB / FT], ['k/in', KIP / IN], ['lb/in', LB / IN]] },
    E: { name: 'Módulo de elasticidad E', list: [['GPa', 1e6], ['MPa', 1e3], ['kPa', 1], ['Pa', 1e-3], ['kgf/cm²', KGF / 1e-4], ['tf/m²', 1000 * KGF], ['ksi', KIP / (IN * IN)], ['psi', LB / (IN * IN)], ['ksf', KIP / (FT * FT)]] },
    A: { name: 'Área de la sección', list: [['cm²', 1e-4], ['m²', 1], ['mm²', 1e-6], ['in²', IN * IN], ['ft²', FT * FT]] },
    I: { name: 'Inercia', list: [['cm⁴', 1e-8], ['m⁴', 1], ['mm⁴', 1e-12], ['in⁴', IN ** 4], ['ft⁴', FT ** 4]] },
    disp: { name: 'Desplazamiento', list: [['mm', 1e-3], ['cm', 0.01], ['m', 1], ['in', IN], ['ft', FT]] },
    EI: { name: 'Rigidez a flexión EI', list: [['kN·m²', 1], ['kN·cm²', 1e-4], ['N·mm²', 1e-9], ['kgf·cm²', KGF * 1e-4], ['tf·m²', 1000 * KGF], ['k·ft²', KIP * FT * FT], ['k·in²', KIP * IN * IN], ['lb·in²', LB * IN * IN]] },
    AE: { name: 'Rigidez axial AE', list: [['kN', 1], ['N', 1e-3], ['MN', 1e3], ['kgf', KGF], ['tf', 1000 * KGF], ['k', KIP], ['lb', LB]] },
    press: { name: 'Esfuerzo', list: [['kPa', 1], ['Pa', 1e-3], ['MPa', 1e3], ['kN/m²', 1], ['kgf/cm²', KGF / 1e-4], ['tf/m²', 1000 * KGF], ['lb/ft²', LB / (FT * FT)], ['ksf', KIP / (FT * FT)], ['psi', LB / (IN * IN)], ['ksi', KIP / (IN * IN)]] },
    gamma: { name: 'Peso unitario', list: [['kN/m³', 1], ['N/m³', 1e-3], ['kgf/m³', KGF], ['tf/m³', 1000 * KGF], ['lb/ft³', LB / (FT * FT * FT)], ['k/ft³', KIP / (FT * FT * FT)], ['lb/in³', LB / (IN * IN * IN)]] },
  };

  let overrides = {};
  try { overrides = JSON.parse(ARM.store.get(STORE, OLD_STORE) || '{}') || {}; } catch (e) { overrides = {}; }
  let curId = 'SI', cur = SYSTEMS.SI;

  /* ---------- unidades coherentes: todo derivado de la fuerza y la longitud ---------- */
  const SUP = { 2: '²', 3: '³', 4: '⁴' };
  const DERIVED = ['moment', 'dist', 'E', 'A', 'I', 'EI', 'AE', 'disp'];
  function coherentFrom(f, l) {
    const [fs, ff] = f, [ls, lf] = l;
    return {
      moment: [fs + '·' + ls, ff * lf], dist: [fs + '/' + ls, ff / lf],
      E: [fs + '/' + ls + SUP[2], ff / (lf * lf)], press: [fs + '/' + ls + SUP[2], ff / (lf * lf)],
      gamma: [fs + '/' + ls + SUP[3], ff / (lf * lf * lf)],
      A: [ls + SUP[2], lf * lf], I: [ls + SUP[4], lf ** 4], EI: [fs + '·' + ls + SUP[2], ff * lf * lf], AE: [fs, ff], disp: [ls, lf],
    };
  }
  /** magnitudes cuya unidad actual no es la coherente con la fuerza y la longitud elegidas */
  function incoherent(set) {
    const s = set || cur, coh = coherentFrom(s.force, s.length);
    return DERIVED.filter(k => Math.abs(s[k][1] / coh[k][1] - 1) > 1e-9).map(k => ({ kind: k, unit: s[k][0], coherent: coh[k][0], factor: coh[k][1] / s[k][1] }));
  }

  function build() {
    const base = SYSTEMS[curId], o = overrides[curId] || {};
    cur = Object.assign({}, base);
    Object.keys(o).forEach(k => {
      const c = CATALOG[k], it = c && c.list.find(x => x[0] === o[k]);
      if (it && (o.mode !== 'coherent' || k === 'force' || k === 'length')) cur[k] = it.slice();
    });
    if (o.mode === 'coherent') {
      Object.assign(cur, coherentFrom(cur.force, cur.length));
      cur.name = base.name + ` (unidades coherentes en ${cur.force[0]} y ${cur.length[0]})`;
    } else {
      const ks = Object.keys(o).filter(k => CATALOG[k]);
      if (ks.length) cur.name = base.name + ' (con unidades personalizadas: ' + ks.map(k => o[k]).join(', ') + ')';
    }
  }
  function saveOverrides() { ARM.store.set(STORE, JSON.stringify(overrides)); }

  /* ---------- formato de números ----------
     Regla de la calculadora: hasta 5 decimales (2 en dibujos y diagramas), redondeando el último (5 o más sube), sin
     rellenar con ceros; coma decimal. Valores menores que 1 conservan al menos 5 cifras significativas (3 en dibujos)
     para no perder datos como I = 0,0021333. Giros y desplazamientos: notación científica (−1,5837 × 10⁻³).
     El parámetro dec de las funciones antiguas solo distingue «dibujo» (dec ≤ 2) de «texto» (dec ≥ 3). */
  let SEP = ',';
  const PREC = dec => (dec != null && dec <= 2 ? 2 : 5);
  const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sep = s => (SEP === '.' ? s : s.replace('.', SEP));
  /** redondeo decimal exacto (1,005 → 1,01) a d decimales, sin ceros finales, con punto */
  function plain(v, d) {
    const a = Math.abs(v), ip = a >= 1 ? Math.floor(Math.log10(a)) + 1 : 1;
    d = Math.max(0, Math.min(d, 15 - ip));
    const r = Math.round(Number((a * Math.pow(10, d)).toPrecision(15)));
    let s = (r / Math.pow(10, d)).toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return (v < 0 && Number(s) !== 0 ? '-' : '') + s;
  }
  /** decimales para |v|: p si |v| ≥ 1; si es menor, los necesarios para sus cifras significativas */
  function decFor(a, p) {
    if (a >= 1 || a === 0) return p;
    return Math.min(12, Math.max(p, Math.ceil(-Math.log10(a)) + (p <= 2 ? 2 : 4)));
  }
  /** notación científica con n cifras significativas: −1,5837 × 10⁻³ (sin × 10⁰) */
  function sci(v, n = 5) {
    if (!isFinite(v)) return '—';
    const a = Math.abs(v);
    if (a === 0) return '0';
    let e = Math.floor(Math.log10(a)), m = plain(a / Math.pow(10, e), n - 1);
    if (Number(m) >= 10) { e++; m = plain(a / Math.pow(10, e), n - 1); }
    const sg = v < 0 ? '-' : '';
    return sep(sg + m) + (e === 0 ? '' : ' × 10' + String(e).replace('-', '⁻').replace(/\d/g, d => SUPS[d]));
  }
  /** número con la regla general */
  function trim(v, dec) {
    if (!isFinite(v)) return '—';
    const p = PREC(dec), a = Math.abs(v);
    if (a < 1e-9) return '0';
    if (a >= 1e12 || a < 1e-5) return sci(v, p <= 2 ? 3 : 5);
    return sep(plain(v, decFor(a, p)));
  }
  const fix = trim;
  /** giro o desplazamiento: notación científica si |v| < 1 (5 cifras significativas; 3 en dibujos) */
  function sciq(v, dec) {
    if (!isFinite(v)) return '—';
    const a = Math.abs(v), p = PREC(dec);
    if (a < 1e-15) return '0';
    return a < 1 ? sci(v, p <= 2 ? 3 : 5) : trim(v, dec);
  }
  /** notación tipo Excel para campos de entrada: 2,1E+08, 3,5E-05 */
  function expo(v, digits = 4) {
    const [m, e] = v.toExponential(Math.max(1, Math.min(digits, 8))).split('e');
    const mm = m.indexOf('.') >= 0 ? m.replace(/0+$/, '').replace(/\.$/, '') : m;
    const n = Math.abs(+e);
    return sep(mm) + 'E' + (+e < 0 ? '-' : '+') + (n < 10 ? '0' : '') + n;
  }
  /** Valor para un campo de entrada: sin perder cifras (6,75E-4 m⁴ no debe volverse 0). */
  function inp(v) {
    if (!isFinite(v)) return '';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e9 || a < 1e-4) return expo(v, 6);
    return sep(String(Number(v.toPrecision(10))));
  }
  /** compatibilidad: ya no hace falta pedir más decimales para valores pequeños */
  function sdec(v, dec) { return dec; }
  const isQ = kind => kind === 'rot' || kind === 'disp';

  ARM.units = {
    systems: SYSTEMS, CATALOG,
    get sys() { return cur; },
    set(id) { curId = SYSTEMS[id] ? id : 'SI'; build(); },
    /** unidad elegida a mano para una magnitud en el sistema actual (null = la del sistema) */
    custom(kind) { return (overrides[curId] || {})[kind] || null; },
    setCustom(kind, sym) {
      overrides[curId] = overrides[curId] || {};
      if (!sym || sym === SYSTEMS[curId][kind][0]) delete overrides[curId][kind];
      else overrides[curId][kind] = sym;
      saveOverrides(); build();
    },
    resetCustom() { delete overrides[curId]; saveOverrides(); build(); },
    hasCustom() { return !!overrides[curId] && Object.keys(overrides[curId]).length > 0; },
    /** 'coherent' (todo se deriva de fuerza y longitud) o 'free' (cada magnitud por separado) */
    get mode() { return (overrides[curId] || {}).mode === 'coherent' ? 'coherent' : 'free'; },
    setMode(m) {
      overrides[curId] = overrides[curId] || {};
      if (m === 'coherent') overrides[curId].mode = 'coherent'; else delete overrides[curId].mode;
      if (m === 'coherent') { overrides[curId].force = cur.force[0]; overrides[curId].length = cur.length[0]; }
      saveOverrides(); build();
    },
    /** en el paso a paso, escribir las operaciones en unidades coherentes cuando las elegidas no lo son */
    get repCoherent() { return (overrides[curId] || {}).repCoherent !== false; },
    setRepCoherent(v) { overrides[curId] = overrides[curId] || {}; if (v) delete overrides[curId].repCoherent; else overrides[curId].repCoherent = false; saveOverrides(); },
    coherentFrom, incoherent,
    /** Ejecuta fn con las unidades coherentes derivadas de la fuerza y la longitud actuales; devuelve { value, conv } */
    withCoherent(fn) {
      const saved = cur, conv = incoherent();
      cur = Object.assign({}, cur, coherentFrom(cur.force, cur.length));
      cur.name = saved.name;
      try { return { value: fn(), conv }; } finally { cur = saved; }
    },
    expo,
    u(kind) { return cur[kind][0]; },
    toSI(kind, v) { return v * cur[kind][1]; },
    fromSI(kind, v) { return v / cur[kind][1]; },
    fix, trim, sdec, inp, sci, sciq,
    get sep() { return SEP; },
    /** valor SI → texto en unidades actuales (giros y desplazamientos en notación científica) */
    show(kind, v, dec = 2, withUnit = true) {
      const x = v / cur[kind][1], t = isQ(kind) ? sciq(x, dec) : trim(x, dec);
      return withUnit ? t + ' ' + cur[kind][0] : t;
    },
    showTrim(kind, v, dec = 3, withUnit = true) { return this.show(kind, v, dec, withUnit); },
  };
})(window.ARM = window.ARM || {});
