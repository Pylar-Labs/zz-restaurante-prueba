// Ejecuta el script YA CONSTRUIDO del aviso de cookies con un DOM falso y sin red (odd/tasks/seo-y-analitica.md: S8, S9, S11).
// Ejecutar tras `npm run build`, con el mismo SITE_DATA:  node --test scripts/consent-dom.test.mjs
// Sin `analytics` en los datos no hay script que probar y los casos se omiten. Carpeta construida: DIST_DIR o `dist`.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = process.env.DIST_DIR ? resolve(process.env.DIST_DIR) : join(root, "dist");
const dataPath = process.env.SITE_DATA ? resolve(process.env.SITE_DATA) : join(root, "src/content/site.data.json");
const { ga4Id, metaPixelId } = JSON.parse(readFileSync(dataPath, "utf8")).analytics ?? {};
const skip = !(ga4Id || metaPixelId) && "los datos no llevan analytics";

const SOURCES = [
  ...(ga4Id ? [`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`] : []),
  ...(metaPixelId ? ["https://connect.facebook.net/en_US/fbevents.js"] : []),
];

function builtScript() {
  const html = readFileSync(join(dist, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script type="module"(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)]
    .map(([, src, inline]) => (src ? readFileSync(join(dist, src), "utf8") : inline))
    .filter((code) => code.includes("cookie-consent"));
  assert.equal(scripts.length, 1, "se esperaba un único script del aviso en index.html");
  return scripts[0];
}

// Una página recién abierta. `store` se comparte entre "pestañas"; `broken` hace lanzar a localStorage.
function open({ store = new Map(), broken = false } = {}) {
  const page = { store, scripts: [], reloads: 0, cookies: [], focused: null };
  const element = (name, extra = {}) => {
    const listeners = [];
    return Object.assign(
      {
        dataset: {},
        style: {},
        hidden: false,
        addEventListener: (type, fn) => type === "click" && listeners.push(fn),
        click: () => listeners.forEach((fn) => fn({})),
        focus: (options) => (page.focused = { name, options }),
      },
      extra,
    );
  };
  const choice = (value) => element(value, { dataset: { consent: value, choice: value, cookieChoice: value } });
  const accept = choice("accepted");
  const reject = choice("rejected");
  const banner = element("banner", {
    dataset: { ga4: ga4Id, pixel: metaPixelId },
    hidden: true,
    offsetHeight: 120,
    getBoundingClientRect: () => ({ top: 600 }),
    querySelectorAll: () => [accept, reject],
    querySelector: () => accept,
  });
  const prefs = element("footer");
  const main = element("main");
  const body = element("body");
  const events = {};
  const context = {
    innerHeight: 800,
    location: { hostname: "www.ejemplo.com", reload: () => page.reloads++ },
    addEventListener: (type, fn) => (events[type] ??= []).push(fn),
    document: {
      body,
      head: { append: (...nodes) => page.scripts.push(...nodes.map((n) => n.src)) },
      createElement: () => ({}),
      getElementById: (id) => (id === "cookie-consent" ? banner : null),
      querySelector: (selector) => (selector.includes("cookie-consent") ? banner : selector === "main" ? main : null),
      querySelectorAll: (selector) => (selector.includes("data-cookie-preferences") ? [prefs] : []),
      get cookie() {
        return "_ga=1; _fbp=2; sesion=3";
      },
      set cookie(value) {
        page.cookies.push(value);
      },
    },
  };
  context.window = context;
  Object.defineProperty(context, "localStorage", {
    get() {
      if (broken) throw new Error("SecurityError");
      return {
        getItem: (key) => store.get(key) ?? null,
        setItem: (key, value) => void store.set(key, value),
        removeItem: (key) => void store.delete(key),
      };
    },
  });
  vm.runInNewContext(builtScript(), context);
  const fire = (type, event) => (events[type] ?? []).forEach((fn) => fn(event));
  return Object.assign(page, {
    win: context,
    banner,
    body,
    main,
    prefs,
    accept: () => accept.click(),
    reject: () => reject.click(),
    otherTab: (value, key = "cookie-consent") => {
      if (value === null) store.clear();
      else store.set("cookie-consent", value);
      fire("storage", { key });
    },
    back: (persisted = true) => fire("pageshow", { persisted }),
  });
}

const nothingLoaded = (page) => {
  assert.deepEqual(page.scripts, []);
  assert.equal(page.win.dataLayer, undefined);
  assert.equal(page.win.fbq, undefined);
};
const assertCut = (page) => {
  assert.equal(page.reloads, 1);
  if (ga4Id) assert.equal(page.win[`ga-disable-${ga4Id}`], true);
  if (metaPixelId) assert.deepEqual(Array.from(page.win.fbq.queue.at(-1)), ["consent", "revoke"]);
  assert.ok(page.cookies.some((c) => c.startsWith("_ga=")));
  assert.ok(page.cookies.some((c) => c.startsWith("_fbp=")));
  assert.ok(!page.cookies.some((c) => c.startsWith("sesion=")));
};

describe("script construido del aviso de cookies", { skip }, () => {
  it("antes de aceptar no carga nada y deja hueco al final para el aviso", () => {
    const page = open();
    nothingLoaded(page);
    assert.equal(page.banner.hidden, false);
    assert.equal(page.body.style.paddingBottom, "200px");
  });

  it("al aceptar carga una sola vez, en orden, cierra el hueco y enfoca el contenido sin desplazar", () => {
    const page = open();
    page.accept();
    assert.deepEqual(page.scripts, SOURCES);
    if (ga4Id) {
      assert.deepEqual(Array.from(page.win.dataLayer, (entry) => entry[0]), ["js", "config"]);
      assert.equal(page.win.dataLayer[1][1], ga4Id);
    }
    if (metaPixelId) {
      assert.deepEqual(Array.from(page.win.fbq.queue, (entry) => entry[0]), ["set", "init", "track"]);
      assert.equal(page.win.fbq.queue[2][1], "PageView");
    }
    assert.equal(page.banner.hidden, true);
    assert.equal(page.body.style.paddingBottom, "");
    assert.equal(page.main.tabIndex, -1);
    assert.equal(page.focused.name, "main");
    assert.equal(page.focused.options.preventScroll, true);
    page.prefs.click();
    page.accept();
    assert.deepEqual(page.scripts, SOURCES);
    assert.equal(page.focused.name, "footer");
    assert.equal(page.focused.options.preventScroll, true);
  });

  it("al rechazar no carga nada ni recarga", () => {
    const page = open();
    page.reject();
    nothingLoaded(page);
    assert.equal(page.banner.hidden, true);
    assert.equal(page.body.style.paddingBottom, "");
    assert.equal(page.store.get("cookie-consent"), "rejected");
    assert.equal(page.reloads, 0);
  });

  it("con la elección guardada no pregunta: carga solo si aceptó", () => {
    const accepted = open({ store: new Map([["cookie-consent", "accepted"]]) });
    assert.deepEqual(accepted.scripts, SOURCES);
    assert.equal(accepted.banner.hidden, true);
    const rejected = open({ store: new Map([["cookie-consent", "rejected"]]) });
    nothingLoaded(rejected);
    assert.equal(rejected.banner.hidden, true);
  });

  it("rechazar desde el pie después de aceptar corta, borra las cookies y recarga", () => {
    const page = open();
    page.accept();
    page.prefs.click();
    assert.equal(page.banner.hidden, false);
    page.reject();
    assertCut(page);
  });

  it("si otra pestaña rechaza o borra todo, corta y recarga", () => {
    for (const [value, key] of [["rejected", "cookie-consent"], [null, null]]) {
      const page = open();
      page.accept();
      page.otherTab("accepted", "otra-clave");
      assert.equal(page.reloads, 0);
      page.otherTab(value, key);
      assertCut(page);
    }
  });

  it("al volver con «atrás» a una página con analítica ya rechazada, corta y recarga", () => {
    const page = open();
    page.accept();
    page.back();
    assert.equal(page.reloads, 0);
    page.store.set("cookie-consent", "rejected");
    page.back(false);
    assert.equal(page.reloads, 0);
    page.back();
    assertCut(page);
  });

  it("sin nada cargado, sincroniza el aviso con la otra pestaña y carga una sola vez", () => {
    for (const sync of [(p, v) => p.otherTab(v), (p, v) => (v === null ? p.store.clear() : p.store.set("cookie-consent", v), p.back())]) {
      const page = open();
      sync(page, "rejected");
      assert.equal(page.banner.hidden, true);
      assert.equal(page.body.style.paddingBottom, "");
      nothingLoaded(page);
      sync(page, null);
      assert.equal(page.banner.hidden, false);
      sync(page, "accepted");
      sync(page, "accepted");
      assert.equal(page.banner.hidden, true);
      assert.deepEqual(page.scripts, SOURCES);
      assert.equal(page.reloads, 0);
    }
  });

  it("con localStorage que falla no hay errores ni bucle de recarga", () => {
    const page = open({ broken: true });
    page.back();
    nothingLoaded(page);
    assert.equal(page.banner.hidden, false);
    assert.equal(page.reloads, 0);
    page.accept();
    assert.deepEqual(page.scripts, SOURCES);
    page.back();
    assert.equal(page.reloads, 1);
    // La página recargada empieza sin nada cargado: no vuelve a recargar.
    const reloaded = open({ broken: true });
    reloaded.back();
    assert.equal(reloaded.reloads, 0);
  });
});
