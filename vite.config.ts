import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const OG_LOCALES: Record<string, { htmlLang: string; title: string; description: string }> = {
  eu: {
    htmlLang: 'eu',
    title: 'Ezetu · Ezagutu mundua, den bezalakoa',
    description: 'Ezagutu, baloratu eta partekatu planeta osoko benetako paisaiak, herri xarmagarriak eta naturguneak. Iragazkirik eta AArik gabe.',
  },
  es: {
    htmlLang: 'es',
    title: 'Ezetu · Conoce el mundo tal como es',
    description: 'Descubre, valora y comparte paisajes reales, pueblos con encanto y zonas naturales de todo el planeta. Sin filtros ni IA.',
  },
  en: {
    htmlLang: 'en',
    title: 'Ezetu · Discover the world as it really is',
    description: 'Discover, rate and share real landscapes, charming villages and natural areas across the planet. No filters, no AI.',
  },
  fr: {
    htmlLang: 'fr',
    title: "Ezetu · Découvrez le monde tel qu'il est",
    description: 'Découvrez, évaluez et partagez de vrais paysages, des villages de charme et des zones naturelles de toute la planète. Sans filtres ni IA.',
  },
  pt: {
    htmlLang: 'pt',
    title: 'Ezetu · Conhece o mundo tal como ele é',
    description: 'Descobre, avalia e partilha paisagens reais, aldeias com encanto e zonas naturais de todo o planeta. Sem filtros nem IA.',
  },
  de: {
    htmlLang: 'de',
    title: 'Ezetu · Entdecke die Welt, wie sie wirklich ist',
    description: 'Entdecke, bewerte und teile echte Landschaften, charmante Dörfer und Naturgebiete auf dem ganzen Planeten. Ohne Filter, ohne KI.',
  },
  it: {
    htmlLang: 'it',
    title: "Ezetu · Scopri il mondo così com'è",
    description: 'Scopri, valuta e condividi paesaggi reali, borghi incantevoli e aree naturali di tutto il pianeta. Senza filtri né IA.',
  },
};

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMeta(html: string, attr: 'name' | 'property', key: string, content: string): string {
  const re = new RegExp(`(<meta\\s+${attr}=["']${key}["'][^>]*\\scontent=)(["'])[^"']*\\2`, 'i');
  return html.replace(re, `$1$2${escapeAttr(content)}$2`);
}

function localizedOgPagesPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'ezetu-localized-og-pages',
    configResolved(cfg) {
      outDir = path.resolve(cfg.root, cfg.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;
      const baseHtml = fs.readFileSync(indexPath, 'utf8');
      const ogUrlMatch = baseHtml.match(/<meta\s+property=["']og:url["'][^>]*\scontent=(["'])([^"']+)\1/i);
      const baseUrl = (ogUrlMatch?.[2] ?? 'https://ezetu-web-aza24-azken.vercel.app/').replace(/\/+$/, '');

      for (const [slug, meta] of Object.entries(OG_LOCALES)) {
        let html = baseHtml
          .replace(/(<html\b[^>]*\blang=)(["'])[^"']*\2/i, `$1$2${meta.htmlLang}$2`)
          .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(meta.title)}</title>`);

        html = replaceMeta(html, 'name', 'description', meta.description);
        html = replaceMeta(html, 'property', 'og:url', `${baseUrl}/${slug}`);
        html = replaceMeta(html, 'property', 'og:title', meta.title);
        html = replaceMeta(html, 'property', 'og:description', meta.description);
        html = replaceMeta(html, 'name', 'twitter:title', meta.title);
        html = replaceMeta(html, 'name', 'twitter:description', meta.description);

        fs.writeFileSync(path.join(outDir, `${slug}.html`), html, 'utf8');
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), localizedOgPagesPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react', '@electric-sql/pglite'],
    include: ['leaflet'],
  },
});