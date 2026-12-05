import { pickLang, getLang, t } from './i18n.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Resolve a URL that may be either a plain string or a localized object
 * { en, id, nia }, falling back to nia or any non-empty URL if missing.
 */
export function resolveLocalizedUrl(urlOrMap, lang) {
  if (!urlOrMap) return '';
  if (typeof urlOrMap === 'string') return urlOrMap;
  return (
    urlOrMap[lang] ||
    urlOrMap.nia ||
    urlOrMap.en ||
    urlOrMap.id ||
    Object.values(urlOrMap).find(Boolean) ||
    ''
  );
}

export class HistoryTimeline {
  constructor({ onSelectEvent, onToggle }) {
    this.onSelectEvent = onSelectEvent;
    this.onToggle = onToggle;
    this.data = null;
    this.activeEventId = null;
    this.isOpen = window.innerWidth > 900;

    this.appEl = document.getElementById('app');
    this.barEl = document.getElementById('timeline-bar');
    this.trackEl = document.getElementById('timeline-track');
    this.wikiHeaderEl = document.getElementById('timeline-wiki-link');
    this.toggleBtnEl = document.getElementById('btn-timeline');
    this.collapseBtnEl = document.getElementById('btn-collapse-timeline');
    this.prevBtnEl = document.getElementById('btn-timeline-prev');
    this.nextBtnEl = document.getElementById('btn-timeline-next');

    this._bindControls();
    this._syncOpenState();
  }

  _bindControls() {
    this.toggleBtnEl?.addEventListener('click', () => {
      this.setOpen(!this.isOpen);
    });

    this.collapseBtnEl?.addEventListener('click', () => {
      this.setOpen(false);
    });

    this.prevBtnEl?.addEventListener('click', () => {
      this.trackEl?.scrollBy({ left: -260, behavior: 'smooth' });
    });

    this.nextBtnEl?.addEventListener('click', () => {
      this.trackEl?.scrollBy({ left: 260, behavior: 'smooth' });
    });

    // Convert vertical mouse wheel to smooth horizontal scrolling inside the track
    this.trackEl?.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          this.trackEl.scrollLeft += e.deltaY;
        }
      },
      { passive: false }
    );
  }

  setData(timelineData) {
    this.data = timelineData;
    this.render();
  }

  setOpen(open) {
    this.isOpen = Boolean(open);
    this._syncOpenState();
    if (this.isOpen && this.activeEventId) {
      // Wait for bar visibility before centering
      requestAnimationFrame(() => this._centerNode(this.activeEventId, 'smooth'));
    }
    if (this.onToggle) this.onToggle(this.isOpen);
  }

  _syncOpenState() {
    this.appEl?.classList.toggle('timeline-open', this.isOpen);
    this.barEl?.classList.toggle('collapsed', !this.isOpen);
    this.barEl?.setAttribute('aria-hidden', String(!this.isOpen));
    this.toggleBtnEl?.classList.toggle('active', this.isOpen);
    this.toggleBtnEl?.setAttribute('aria-expanded', String(this.isOpen));
  }

  render() {
    if (!this.data || !this.trackEl) return;
    const lang = getLang();

    if (this.wikiHeaderEl) {
      const headerUrl = resolveLocalizedUrl(this.data.source_url, lang);
      const headerLabel = pickLang(this.data.source_title, lang) || t('timelineSourceShort');
      if (headerUrl) this.wikiHeaderEl.href = headerUrl;
      this.wikiHeaderEl.title = headerLabel;
      const labelEl = this.wikiHeaderEl.querySelector('.timeline-wiki-label');
      if (labelEl) labelEl.textContent = headerLabel;
    }

    this.trackEl.innerHTML = this.data.events
      .map((ev) => {
        const isActive = ev.id === this.activeEventId;
        const hasMapLink = Boolean(ev.itinerary_id || ev.place_id);
        const title = pickLang(ev.title, lang);
        const eventWikiUrl = resolveLocalizedUrl(ev.wiki_url, lang);

        return `
          <div class="timeline-node ${isActive ? 'active' : ''}" data-event-id="${escapeHtml(ev.id)}">
            <button
              type="button"
              class="timeline-node-main"
              data-select-event="${escapeHtml(ev.id)}"
              title="${escapeHtml(title)}"
            >
              <span class="timeline-node-top">
                <span class="timeline-node-dot" style="background:${escapeHtml(ev.color || '#B45309')}"></span>
                <span class="timeline-node-year">${escapeHtml(ev.year_label || String(ev.year))}</span>
                ${hasMapLink ? `<span class="timeline-map-badge" title="${escapeHtml(t('timelineLinkedToMap'))}">●</span>` : ''}
              </span>
              <span class="timeline-node-title">${escapeHtml(title)}</span>
            </button>
            ${
              eventWikiUrl
                ? `<a
                    class="timeline-node-wiki"
                    href="${escapeHtml(eventWikiUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="${escapeHtml(t('timelineOpenWiki'))}"
                    aria-label="${escapeHtml(t('timelineOpenWiki'))}: ${escapeHtml(title)}"
                  >↗</a>`
                : ''
            }
          </div>
        `;
      })
      .join('');

    this.trackEl.querySelectorAll('button[data-select-event]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = this.data.events.find((item) => item.id === btn.dataset.selectEvent);
        if (!ev) return;
        this.focusEvent({ id: ev.id });
        if (this.onSelectEvent) this.onSelectEvent(ev);
      });
    });

    if (this.activeEventId) {
      requestAnimationFrame(() => this._centerNode(this.activeEventId, 'auto'));
    }
  }

  /**
   * Highlight and smoothly center the timeline on a matching event by `id` or `year`.
   */
  focusEvent({ id = null, year = null } = {}) {
    if (!this.data?.events?.length) return null;

    let match = null;
    if (id) {
      match = this.data.events.find((e) => e.id === id) || null;
    }

    if (!match && year !== null && year !== undefined) {
      const numericYear = Number(String(year).match(/-?\d+/)?.[0]);
      if (!Number.isNaN(numericYear)) {
        match = this.data.events.find((e) => Number(e.year) === numericYear) || null;
        if (!match) {
          // Fall back to the chronologically closest timeline item
          let bestDiff = Infinity;
          for (const ev of this.data.events) {
            const diff = Math.abs(Number(ev.year) - numericYear);
            if (diff < bestDiff) {
              bestDiff = diff;
              match = ev;
            }
          }
        }
      }
    }

    if (!match) return null;

    this.activeEventId = match.id;
    this.trackEl?.querySelectorAll('.timeline-node').forEach((node) => {
      node.classList.toggle('active', node.dataset.eventId === match.id);
    });

    this._centerNode(match.id, 'smooth');
    return match;
  }

  _centerNode(eventId, behavior = 'smooth') {
    if (!this.trackEl || !eventId) return;
    const node = this.trackEl.querySelector(`.timeline-node[data-event-id="${CSS.escape(eventId)}"]`);
    if (!node) return;

    const trackRect = this.trackEl.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    const currentScroll = this.trackEl.scrollLeft;
    const nodeCenterInTrack = (nodeRect.left - trackRect.left) + currentScroll + nodeRect.width / 2;
    const targetScrollLeft = Math.max(0, nodeCenterInTrack - trackRect.width / 2);

    this.trackEl.scrollTo({
      left: targetScrollLeft,
      behavior,
    });
  }
}
