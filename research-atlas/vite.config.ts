import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { productionPolicy } from './scripts/production-policy';
import { version } from './package.json';

// Defer evaluation of route-only tools. The worker still installs a complete offline
// workspace, including shared chunks and CSS, without preloading editors or PDF workers.
function offlineRoutes():Plugin {
  const routes = new Set(['ResearchPlanner','ConferencePlanner','PublishHub','MissionPlayer','EvidenceDesk','FocusToolbar','ReferenceManager','ResearchBudget']);
  return {
    name:'atlas-offline-routes',
    transformIndexHtml:{order:'post',handler(_,ctx){
      const bundle=ctx.bundle;
      if(!bundle)return;
      const assets=new Set<string>();
      function collect(file:string){
        if(assets.has(file))return;
        const chunk=bundle?.[file];
        if(chunk?.type!=='chunk')return;
        assets.add(file);
        chunk.imports.forEach(collect);
        chunk.viteMetadata?.importedCss.forEach(css=>assets.add(css));
      }
      for(const chunk of Object.values(bundle)){
        if(chunk.type==='chunk' && chunk.isDynamicEntry && routes.has(chunk.name))collect(chunk.fileName);
      }
      return [...assets].sort().map(file=>({tag:'meta',attrs:{name:'atlas-offline',content:'./'+file},injectTo:'head' as const}));
    }},
  };
}

function publicMetadataPlugin(publicUrl: string): Plugin {
  const canonical = new URL(publicUrl);
  if (canonical.protocol !== 'https:' || canonical.username || canonical.password || canonical.search || canonical.hash || !canonical.pathname.endsWith('/')) {
    throw new Error('ATLAS_PUBLIC_SITE_URL must be an HTTPS site root ending in a slash.');
  }
  const image = new URL('social-preview.jpg', canonical).href;
  const imageAlt = 'Research Atlas Home showing ways to start and organize academic research';
  return {
    name: 'atlas-public-metadata',
    transformIndexHtml(html) {
      const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
      const description = /<meta name="description" content="([^"]+)"/.exec(html)?.[1];
      if (!title || !description) throw new Error('The public title and description are required.');
      const openGraph = {
        type: 'website', title, description, url: canonical.href, image,
        'image:width': '1200', 'image:height': '630', 'image:alt': imageAlt,
      };
      const twitter = { card: 'summary_large_image', title, description, image, 'image:alt': imageAlt };
      const schema = {
        '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Research Atlas', description,
        applicationCategory: 'EducationalApplication', operatingSystem: 'Any modern web browser',
        url: canonical.href, isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
      };
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: canonical.href }, injectTo: 'head' as const },
        ...Object.entries(openGraph).map(([key, content]) => ({ tag: 'meta', attrs: { property: 'og:' + key, content }, injectTo: 'head' as const })),
        ...Object.entries(twitter).map(([key, content]) => ({ tag: 'meta', attrs: { name: 'twitter:' + key, content }, injectTo: 'head' as const })),
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(schema).replace(/</g, '\\u003c'), injectTo: 'head' as const },
      ];
    },
  };
}

function securityPolicyPlugin(gateway: string | undefined, accounts: boolean): Plugin {
  const policy = productionPolicy(gateway, accounts);
  const commit = process.env.GITHUB_SHA;
  if (commit && !/^[0-9a-f]{40}$/.test(commit)) throw new Error('GITHUB_SHA must be a full Git commit SHA.');
  return {
    name: 'atlas-production-policy',
    transformIndexHtml: {
      order: 'pre',
      handler: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy.csp }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: policy.referrerPolicy }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'atlas-build-version', content: version }, injectTo: 'head-prepend' },
        ...(commit ? [{ tag: 'meta', attrs: { name: 'atlas-build-commit', content: commit }, injectTo: 'head-prepend' as const }] : []),
      ],
    },
    generateBundle(_options, bundle) {
      for (const entry of Object.values(bundle)) {
        if (entry.type === 'chunk' && Object.keys(entry.modules).some(id => /(?:^|\/)node_modules\/picomatch\//.test(id.replace(/\\/g, '/')))) {
          this.error('picomatch is allowed only in development tooling and must stay outside the browser build.');
        }
      }
      const headers = Object.entries(policy.headers).map(([name, value]) => `  ${name}: ${value}`);
      this.emitFile({ type: 'asset', fileName: '_headers', source: ['/*', ...headers, ''].join('\n') });
    },
  };
}

export default defineConfig(({ command, mode }) => ({
  base: './',
  plugins: [react(), offlineRoutes(), ...(command === 'build' && process.env.ATLAS_PUBLIC_SITE_URL ? [publicMetadataPlugin(process.env.ATLAS_PUBLIC_SITE_URL)] : []), ...(command === 'build' ? [securityPolicyPlugin(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL, loadEnv(mode, process.cwd(), 'VITE_').VITE_ACCOUNT_FEATURES_ENABLED === 'true')] : [])],
  server: {proxy:{'/api/v1':{target:'http://127.0.0.1:3000'}}},
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'out',
    rollupOptions: { output: {
      // Pages and the preview serve the vendored module worker with a JavaScript MIME type.
      assetFileNames: asset => asset.names.includes('pdf.worker.min.mjs')
        ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]',
    } },
  },
}));
