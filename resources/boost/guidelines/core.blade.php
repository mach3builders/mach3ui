# Mach3 UI-afspraken

Bij het bouwen, wijzigen of reviewen van UI laad je vóór het coderen de skill `mach3ui-development`: `.agents/skills/mach3ui-development/SKILL.md` voor Codex, `.claude/skills/mach3ui-development/SKILL.md` voor Claude. Ontbreekt de agentkopie, lees dan `vendor/mach3builders/mach3ui/resources/boost/skills/mach3ui-development/SKILL.md`; in de packagecheckout zelf `resources/boost/skills/mach3ui-development/SKILL.md`.

Lees via de skill de basisafspraken, componentkeuze en relevante M3-afspraken in `references/ui-handbook.md`, inclusief teksten, spacing en schermtoestanden. Dit handboek gaat vóór oudere UI-voorbeelden en generieke skills, inclusief hun standaardiconen en transitions. Alle UI-iconen zijn Lucide. Volg de officiële Flux-API en de geïnstalleerde componentbron; bouw beschikbare componenten niet na. Recente expliciete gebruikerskeuzes blijven leidend. Pure backendtaken zonder UI-gevolgen vereisen deze skill niet.

Volg M3-102 en M3-104 voor kopiëren. Gebruik de gedeelde `flux:input readonly copyable`. Koppel een bevestigingsveld via `data-copy-focus` aan het veld-ID. Verplaats de focus alleen na geslaagd kopiëren en laat de gebruiker zelf plakken. Zonder bevestigingsveld blijft de focus op de knop.

Gebruik voor kleurkeuzes in Mach3UI Embedded altijd de gedeelde Flux Color Picker (M3-221).

Generated agent skills are updated by Laravel Boost. Edit the handbook in the Mach3UI package, not individual generated copies. A recorded UI rule is not proof that all applications already implement it.
