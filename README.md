# Luan Detoni — Reveal Hero

Página interativa de tela cheia com efeito de lupa que revela uma segunda imagem ao passar o cursor.

## Deploy na Vercel

### Opção A — Drag & Drop (sem Git)
1. Acesse https://vercel.com/new
2. Faça login
3. Arraste esta pasta inteira para a área de upload
4. Pronto — em ~30s seu site está no ar

### Opção B — Vercel CLI
```bash
npm i -g vercel
cd "<pasta deste projeto>"
vercel
```
Siga os prompts (aceite os defaults). Para publicar em produção:
```bash
vercel --prod
```

### Opção C — Git (GitHub)
1. Crie um repo no GitHub e suba esta pasta
2. Em https://vercel.com/new, importe o repo
3. Mantenha os defaults (sem build step). Deploy.

## Estrutura
- `Reveal Hero.html` — página principal
- `app.jsx` — lógica React (renderiza inline via Babel)
- `tweaks-panel.jsx` — painel de tweaks
- `assets/` — fotos
- `vercel.json` — configura a rota raiz `/` para abrir `Reveal Hero.html`

## Tweaks
Não exigem build. Estão expostos no canto inferior direito quando você ativa o modo de edição.
