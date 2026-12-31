// The demo has no Engine block. Export only the selected design, without editor controls.
function japanSource(state, designVars, canvas) {
    const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const inline = (part, value = state[part]) =>
        previewInlineHtml(value, state.settings?.[part + '_marks'] ?? []);
    const heading = state.settings?.title_marks
        ? [inline('title', [state.title, state.end].filter(Boolean).join(' '))]
        : [escape(state.title)];
    if (state.end && !state.settings?.title_marks) heading.push(`<em>${escape(state.end)}</em>`);
    const image = canvas.toDataURL('image/webp', 0.82);
    const html = `<section class="japan">
  <div class="japan__hero">
    <div class="japan__content">
      <p class="japan__label">${inline('label')}</p>
      <h2 class="japan__title">
        ${heading.join('\n        ')}
      </h2>
      <p class="japan__intro">${inline('copy')}</p>
      <button type="button" class="japan__cta">
        ${inline('cta')}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </button>
    </div>
    <div class="japan__art">
      <img
        src="${image}"
        alt="${state.settings?.image ? escape(state.settings.alt || '').replaceAll('"', '&quot;') : 'De Fuji en een rode torii aan het meer'}"
      >
    </div>
  </div>
</section>`;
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
        gap: ${desktop.gap};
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
            display: ${state.settings?.title_marks ? 'inline' : 'block'};
            line-height: 1.05;
        }
    }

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
        }
    }

    @container japan (max-width: 900px) {
        &__hero {
            grid-template-columns: 51% 49%;
            min-height: 440px;
        }

        &__content {
            padding: 44px 26px 44px 36px;
            gap: ${tablet.gap};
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
            gap: ${mobile.gap};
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
            margin: ${state.round ? (state.top ? '20px 20px 0' : '0 20px 20px') : '0'};
        }
    }
}`;
    return { html, less };
}
