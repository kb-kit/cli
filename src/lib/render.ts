import { createHash } from 'node:crypto';
import { Marked } from 'marked';
import { type ApiClient, ApiError, kbPath } from './api.js';
import type { Page } from './project.js';
import { headingSlug } from './slug.js';

export type RenderMode = 'remote' | 'local';

export interface RenderedPage {
  html: string;
  mode: RenderMode;
}

/**
 * Offline fallback renderer. Standard markdown renders normally; KBKit
 * components render as labelled boxes because their real HTML only exists
 * in KBKit's PHP renderer.
 */
export function renderLocally(markdown: string): string {
  const seen = new Map<string, number>();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const plain = text.replace(/<[^>]+>/g, '');
        const base = headingSlug(plain);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count}`;
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      },
    },
  });

  const lines: string[] = [];
  let fence: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      fence = fence === null ? fenceMatch[1]!.charAt(0) : fence === fenceMatch[1]!.charAt(0) ? null : fence;
      lines.push(line);
      continue;
    }
    if (fence !== null) {
      lines.push(line);
      continue;
    }
    const open = /^\s*:{3,}([a-zA-Z][\w-]*)(\{[^}]*\})?\s*(.*)$/.exec(line);
    if (open) {
      const label = [open[1], open[3]].filter(Boolean).join(' · ');
      lines.push(
        '',
        `<div class="kbkit-component" data-component="${open[1]}"><div class="kbkit-component-label">${escapeHtml(label)}</div>`,
        '',
      );
      continue;
    }
    if (/^\s*:{3,}\s*$/.test(line)) {
      lines.push('', '</div>', '');
      continue;
    }
    const child = /^\s*::([a-zA-Z][\w-]*)\{([^}]*)\}\s*$/.exec(line);
    if (child) {
      const title = /title="([^"]*)"/.exec(child[2] ?? '')?.[1];
      lines.push('', `<div class="kbkit-child">${escapeHtml(title ?? child[1]!)}</div>`, '');
      continue;
    }
    lines.push(
      line
        .replace(/::badge\{[^}]*text="([^"]*)"[^}]*\}/g, '<span class="kbkit-badge">$1</span>')
        .replace(/::image\{([^}]*)\}/g, (_match, props: string) => {
          const src = /src="([^"]*)"/.exec(props)?.[1] ?? '';
          const alt = (/alt="([^"]*)"/.exec(props) ?? /caption="([^"]*)"/.exec(props))?.[1] ?? '';
          return `<img src="${src}" alt="${alt}">`;
        }),
    );
  }
  return marked.parse(lines.join('\n')) as string;
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"]/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]!,
  );
}

/**
 * Renders pages through KBKit's preview endpoint when the project is linked and
 * the user is logged in; otherwise (or after a failure) falls back to the local renderer.
 */
export class PageRenderer {
  private readonly cache = new Map<string, string>();
  private remoteDisabledReason: string | null;

  constructor(
    private readonly api: ApiClient | null,
    private readonly target: { organization: string; knowledgeBase: string } | null,
    offline: boolean,
  ) {
    this.remoteDisabledReason = offline
      ? 'offline mode (--offline)'
      : !target
        ? 'this folder is not linked to a knowledge base (run `kbkit link`)'
        : !api?.hasToken
          ? 'you are not logged in (run `kbkit login`)'
          : null;
  }

  get mode(): RenderMode {
    return this.remoteDisabledReason === null ? 'remote' : 'local';
  }

  get fallbackReason(): string | null {
    return this.remoteDisabledReason;
  }

  async render(page: Page): Promise<RenderedPage> {
    if (this.remoteDisabledReason === null && this.api && this.target) {
      const key = createHash('sha1').update(page.path).update('\0').update(page.content).digest('hex');
      const cached = this.cache.get(key);
      if (cached !== undefined) {
        return { html: cached, mode: 'remote' };
      }
      try {
        const response = await this.api.post<{ data: { html: string } }>(
          kbPath(this.target.organization, this.target.knowledgeBase, '/preview'),
          { markdown: page.content, path: page.path },
        );
        this.cache.set(key, response.data.html);
        return { html: response.data.html, mode: 'remote' };
      } catch (error) {
        this.remoteDisabledReason =
          error instanceof ApiError
            ? `the preview API answered: ${error.message}`
            : `the preview API is unreachable (${(error as Error).message})`;
      }
    }
    return { html: renderLocally(page.frontmatter.body), mode: 'local' };
  }
}
