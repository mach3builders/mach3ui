// Isolated, local component showcase. No intake state or external requests.
const examples = {
    welcome: 'Producten',
    choice: 'Website kiezen',
    radio: 'Enkele keuze',
    check: 'Meerdere keuzes',
    catalog: 'Blok kiezen',
    fields: 'Invoervelden',
    review: 'Samenvatting',
    confirmed: 'Bevestiging',
    cancel: 'Annuleren',
    cancelled: 'Geannuleerd',
};
const menu = document.querySelector('#demo select');
for (const [key, label] of Object.entries(examples)) menu.add(new Option(label, key));
menu.onchange = () => show(menu.value);
document.querySelector('#demo').append(
    button(
        'Wissel thema',
        () => {
            document.documentElement.dataset.theme =
                getComputedStyle(document.body).colorScheme === 'dark' ? 'light' : 'dark';
        },
        'link',
    ),
);
const main = document.querySelector('main');
const body = main.querySelector('#body');
const home = main.querySelector('#home');
const start = main.querySelector('#go-home');
const footer = main.querySelector('footer');
const status = main.querySelector('#status');
const message = main.querySelector('#error');
const historyItems = [
    { label: 'Website', caption: 'Vraag 1', display: 'Nieuwe website' },
    { label: 'Startpunt', caption: 'Vraag 2', display: 'Eigen ontwerp' },
];
const labels = {
    navigation: 'Vragen',
    previous: 'Terug',
    next: 'Volgende',
    current: 'Huidige vraag',
    history: 'Antwoorden',
    returnToCurrent: 'Terug naar huidige vraag',
};
const views = ['choice', 'radio', 'check'];
function show(name, index, historyLength) {
    menu.value = name;
    const welcome = name === 'welcome';
    main.ariaBusy = 'false';
    main.querySelector('header').hidden = body.hidden = welcome;
    home.hidden = !welcome;
    footer.hidden = welcome;
    main.classList.toggle('launcher', welcome);
    footer.replaceChildren();
    body.replaceChildren();
    status.replaceChildren();
    message.hidden = true;
    start.hidden = false;
    start.onclick = () => show('welcome');
    home.querySelector('button').onclick = () => show('choice');
    if (welcome) return;
    if (name === 'cancel') {
        confirmationPrompt(
            body,
            'Intake annuleren?',
            'Je kunt deze intake daarna niet hervatten.',
            button('Terug', () => show('choice')),
            button('Ja, annuleren', () => show('cancelled'), 'danger'),
        );
        return;
    }
    if (name === 'cancelled') {
        start.hidden = true;
        body.append(
            component('heading', 'Intake geannuleerd'),
            component('text', 'Je website is ongewijzigd.'),
            button('Naar startscherm', () => show('welcome'), 'primary'),
        );
        return;
    }
    const actions = component('actions');
    if (name === 'review' || name === 'confirmed') {
        const summary = component('definition-list');
        for (const item of historyItems) summary.append(definition(item.label, item.display));
        const rows = component('review');
        rows.append(component('caption', 'Jouw antwoorden'));
        for (const [i, item] of historyItems.entries()) {
            rows.append(
                reviewRow(
                    item.label,
                    item.display,
                    item.caption,
                    name === 'review' ? button('Wijzig', () => show(views[i]), 'link') : null,
                ),
            );
        }
        if (name === 'review') {
            body.append(
                component('heading', 'Klopt je opdracht?'),
                rows,
                component(
                    'text',
                    'Na bevestiging kun je deze versie niet meer wijzigen. Er wordt nog niets gepubliceerd.',
                ),
            );
            actions.append(button('Bevestigen', () => show('confirmed'), 'primary'));
        } else {
            body.append(
                confirmedHeading('Opdracht bevestigd'),
                component('text', 'Je opdracht is vastgelegd. Er is nog niets gebouwd of gepubliceerd.'),
                summary,
                disclosure('Volledige opdracht', rows),
            );
            actions.append(button('Naar startscherm', () => show('welcome'), 'primary'));
        }
        body.append(actions);
        return;
    }
    if (name === 'catalog') {
        const group = choiceCards({
            label: 'Blokken',
            options: Array.from({ length: 10 }, (_, i) => [String(i), 'Blok ' + (i + 1)]),
            searchLabel: 'Zoeken',
            emptyLabel: 'Geen resultaten',
            onSelect: () => show('choice'),
        });
        body.append(component('heading', 'Welk blok wil je aanpassen?'), group.fragment);
    } else if (name === 'fields') {
        const form = component('form');
        const input = field({ label: 'Naam', placeholder: 'Projectnaam' });
        const error = component('error', 'Vul een naam in.');
        error.id = 'required-name';
        setInvalid(input, error);
        input.oninput = () => {
            error.hidden = !!input.value;
            setInvalid(input, error.hidden ? null : error);
        };
        const numbers = numberGroup(
            ['Links', 'Boven', 'Breedte', 'Hoogte'].map((name, i) => ({
                name,
                min: 0,
                value: [0, 0, 1440, 900][i],
            })),
        );
        form.append(
            input,
            error,
            field({ label: 'Toelichting', multiline: true, placeholder: 'Beschrijf je idee' }),
            numbers.group,
        );
        body.append(component('heading', 'Projectgegevens'), form);
        actions.append(
            button('Test laadstatus', () => new Promise((resolve) => setTimeout(resolve, 900)), 'primary'),
        );
    } else {
        const count = historyLength ?? views.indexOf(name);
        const pos = index ?? count;
        const nav = stepPager({
            items: historyItems.slice(0, count),
            index: pos,
            label: 'Vraag ' + (pos + 1),
            labels,
            listId: 'previous',
            container: body,
            onSelect: (i) => show(views[i], i, count),
            onReturn: () => show(views[count]),
        });
        status.append(nav);
        const first = name === 'choice',
            many = name === 'check';
        body.append(
            component(
                'heading',
                first ? 'Waar wil je aan werken?' : many ? 'Wat wil je overnemen?' : 'Waar begin je mee?',
            ),
            component('text', many ? 'Kies een of meer onderdelen.' : 'Kies één optie.'),
        );
        const group = choiceCards({
            label: 'Keuzes',
            many,
            options: first
                ? [
                      ['new', 'Nieuwe website'],
                      ['existing', 'Bestaande website'],
                  ]
                : many
                  ? [
                        ['layout', 'Indeling'],
                        ['text', 'Tekst'],
                        ['images', 'Afbeeldingen'],
                        ['none', 'Geen van deze'],
                    ]
                  : [
                        ['design', 'Eigen ontwerp'],
                        ['url', 'Voorbeeldsite'],
                    ],
            descriptions: {
                new: 'Start met een ontwerp of je eigen idee.',
                existing: 'Werk verder aan een site in Mach3Blocks.',
                design: 'Gebruik een ontwerpbestand.',
                url: 'Gebruik een openbare pagina.',
            },
            glyphs: { new: 'globe', existing: 'layers' },
            value: many ? ['layout'] : ['design'],
            searchLabel: many ? 'Zoeken' : null,
            emptyLabel: 'Geen resultaten',
            exclusiveValues: ['none'],
            onSelect: first ? () => show('radio') : null,
        });
        body.append(group.fragment);
        if (!first) actions.append(button('Verder', () => show(many ? 'review' : 'check'), 'primary'));
    }
    if (actions.childElementCount) body.append(actions);
    footer.append(button('Annuleren', () => show('cancel'), 'link cancel', 'circle-x'));
    if (name === 'check') footer.append(button('Bron toevoegen', () => show('radio'), 'link', 'plus'));
}
show('welcome');
