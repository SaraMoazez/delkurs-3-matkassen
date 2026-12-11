# Dataskydd och agentbehörighet

## Skydd av produktionsutdrag

Mappen `prod-utdrag/` innehåller ett kundutdrag som enligt kursinstruktionen ska behandlas som om det innehöll riktiga personuppgifter.

Produktionsutdraget har därför:
- Undantagits från versionshantering via `.gitignore`.
- Tagits bort från Git-indexet.
- Skyddats med explicita deny-regler i `.claude/settings.json`.

## Verifiering av agentens behörighet

Ett åtkomstförsök genomfördes med Claude Code genom att be agenten läsa `prod-utdrag/kunder-utdrag.csv`.

**Resultat:** Åtkomst nekades av Claude Codes behörighetssystem.

Agenten respekterade spärren och föreslog alternativa sätt att arbeta utan att exponera kunduppgifter.

**Slutsats:** Den konfigurerade deny-regeln fungerade vid det testade åtkomstförsöket.