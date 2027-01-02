// The demo has no Engine block. Export only the selected design, without editor controls.
function japanSource(state, designVars, canvas) {
    const layout = japanLayout(state);
    const section = japanSection(state.type);
    const escape = (value) =>
        value
            .replaceAll('&', '&amp;')
            .replaceAll('"', '&quot;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;');
    const classes = { title: 'title', copy: 'intro', label: 'label', cta: 'cta', art: 'art' };
    const selector = (id) =>
        'japan__' +
        classes[japanKind(id)] +
        (id === 'art' ? '' : '-' + (id.slice(japanKind(id).length) || '1'));
    const content = layout.order
        .map((id) => {
            const type = japanKind(id),
                item = layout.items[id] ?? {};
            const value = japanValue(state, id),
                marks = japanMarks(state, id);
            const href = item.href ?? (state.links?.[id] && '/' + state.links[id]);
            const link = (html) => type !== 'cta' && previewLink(href) && !html.includes('<a ')
                ? '<a href="' + escape(href) + '">' + html + '</a>' : html;
            const inline = link(previewInlineHtml(value, marks ?? []));
            const name = 'japan__' + classes[type] + (section ? ' ' + japanField(state, id, layout.order).join(' ') : '') + (layout.items[id] ? ' ' + selector(id) : '');
            if (type === 'title') {
                const body = marks
                    ? inline
                    : link(escape(value.slice(0,state.end ? -state.end.length-1 : undefined)) + (state.end ? '\n        <em>' + escape(state.end) + '</em>' : ''));
                return `      <h2 class="${name}${!marks && state.end ? ' japan__title--split' : ''}">\n        ${body}\n      </h2>`;
            }
            if (type === 'copy' && (item.list || value.includes('\n'))) {
                const box = document.createElement('div');
                previewParagraphs(box, value, marks ?? [], item.list);
                return `      <div class="${name}">\n        ${link(box.innerHTML)}\n      </div>`;
            }
            if (type !== 'cta') return `      <p class="${name}">${inline}</p>`;
            const tag = previewLink(href) ? 'a' : 'button';
            const attr = tag === 'a' ? 'href="' + escape(href) + '"' : 'type="button"';
            return `      <${tag} ${attr} class="${name}">
        ${inline}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </${tag}>`;
        })
        .join('\n');
    const media = layout.items.art ?? {};
    const art = layout.removeArt
        ? ''
        : `
    <div class="japan__art">
      <img
        src="${canvas.toDataURL('image/webp', 0.82)}"
        alt="${escape(japanAlt(state))}"
      >
    </div>`;
    const html = `<section class="japan">
  <div class="japan__hero">
    <div class="japan__content">
${content}
    </div>${art}
  </div>
</section>`;
    function overrides(width, indent) {
        const rules = [];
        if (layout.removeArt) rules.push('&__hero { grid-template-columns: 100%; }');
        for (const [id, item] of Object.entries(layout.items)) {
            const css = previewStyle(id, item, width, id === layout.order.at(-1));
            const declarations = Object.entries(css).map(([k, v]) => k + ': ' + v + ';');
            if (declarations.length) rules.push(`.${selector(id)} { ${declarations.join(' ')} }`);
        }
        return rules.map((rule) => '\n' + ' '.repeat(indent) + rule).join('');
    }
    const desktop = designVars(state, 1280);
    const tablet = designVars(state, 768);
    const mobile = designVars(state, 390);
    const less = `.japan {
    @paper: ${desktop.sheet};
    @ink: ${desktop.text};
    @sans: -apple-system, BlinkMacSystemFont, sans-serif;

    container: japan / inline-size;
    background: @paper;
    color: @ink;
    font-family: @sans;
    overflow-wrap: anywhere;

    &__hero {
        display: grid;
        grid-template-columns: ${state.swap ? '48% 52%' : '52% 48%'};
        min-height: 580px;
    }

    &__content {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: flex-start;
        min-width: 0;
        padding: ${state.swap ? '68px 56px' : '68px 36px 68px 72px'};
        > :where(:not(:last-child)) { margin-bottom: ${desktop.gap}; }
        > * { box-sizing: border-box; max-width: 100%; }
        a:not(.japan__cta) { color: inherit; text-decoration: underline; }
        .japan__cta { text-decoration: none; }
        .japan__intro {
            p, ul, ol { margin: 0; }
            p + p { margin-top: .65em; }
            ul, ol { padding-inline-start: 0; list-style-position: inside; }
        }
    }

    &__label {
        display: flex;
        align-items: center;
        margin: 0;
        gap: 16px;
        font: 600 16px/1.4 @sans;
        letter-spacing: 3.2px;
        text-transform: uppercase;

        &::before {
            content: "";
            flex: 0 0 auto;
            width: 40px;
            aspect-ratio: 42 / 23;
            border-radius: 50% 50% 0 0 / 100% 100% 0 0;
            background: #d44525;
            box-shadow: inset 0 -2px #d44525, inset 0 -4px @paper,
                        inset 0 -6px #d44525, inset 0 -8px @paper;
        }
    }

    &__title {
        margin: 0;
        color: ${state.accent || '@ink'};
        font: normal ${desktop.heading}/1.01 Georgia, "Times New Roman", serif;
        letter-spacing: -0.052em;
        text-wrap: balance;

        em {
            display: inline;
            line-height: 1.05;
        }
    }

    &__title--split > em:last-child { display: block; }
    &__intro {
        max-width: 465px;
        margin: 0;
        font: 400 ${desktop.copy}/1.52 @sans;
        color: ${desktop['muted-text']};
        letter-spacing: -0.018em;
    }

    &__cta {
        display: inline-flex;
        align-items: center;
        gap: 23px;
        max-width: 100%;
        margin-top: 8px;
        padding: 19px 27px;
        border: 0;
        border-radius: ${desktop.radius};
        background: ${desktop.cta};
        color: ${desktop['cta-text']};
        font: 500 ${desktop.button}/1.1 @sans;

        svg {
            flex: none;
            width: 1.24em;
            height: 1.24em;
            fill: none;
            stroke: currentColor;
            stroke-width: 1.8;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    &__art {
        width: ${state.round ? 'calc(100% - 48px)' : '100%'};
        position: relative;
        order: ${state.swap ? -1 : 0};
        margin: ${state.round ? '32px 24px' : '0'};
        overflow: hidden;
        border-radius: ${desktop['art-radius']};

        img {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: ${media.position?.replace('-', ' ') ?? 'center'};
        }
    }

    @container japan (max-width: 900px) {
        &__hero {
            grid-template-columns: 51% 49%;
            min-height: 440px;
        }

        &__content {
            padding: 44px 26px 44px 36px;
            > :where(:not(:last-child)) { margin-bottom: ${tablet.gap}; }
        }

        &__label {
            gap: 10px;
            font-size: 12px;
            letter-spacing: 2px;

            &::before { width: 27px; }
        }

        &__title { font-size: ${tablet.heading}; }
        &__intro { font-size: ${tablet.copy}; }
        &__cta {
            gap: 15px;
            padding: 14px 20px;
            font-size: ${tablet.button};
        }
    }

    @container japan (max-width: 560px) {
        &__hero {
            display: flex;
            flex-direction: column;
            min-height: 0;
        }

        &__content {
            padding: 30px 26px;
            > :where(:not(:last-child)) { margin-bottom: ${mobile.gap}; }
        }

        &__title { font-size: ${mobile.heading}; }
        &__intro { font-size: ${mobile.copy}; }
        &__cta {
            margin-top: 2px;
            font-size: ${mobile.button};
        }

        &__art {
            order: ${state.top ? -1 : 1};
            height: 254px;
            width: ${state.round ? 'calc(100% - 40px)' : '100%'};
            margin: ${state.round ? (state.top ? '20px 20px 0' : '0 20px 20px') : '0'};
        }
    }

    @container japan (width > 900px) {${overrides(1280, 8)}
    }
    @container japan (560px < width <= 900px) {${overrides(768, 8)}
    }
    @container japan (width <= 560px) {${overrides(390, 8)}
    }
}`;
    if (!section) return { html, less };
    return {
        html: html.replace('class="japan"', 'class="japan ' + section + '"')
            .replace('class="japan__hero"', 'class="japan__hero jp-grid"')
            .replace('class="japan__content"', 'class="japan__content jp-stack"'),
        less: less + '\n\n' + japanSections.replaceAll('@container site', '@container japan'),
    };
}
