# Imagens do catálogo da Colatto

## Produtos: renders 3D (sem foto de banco)

As 14 fotos de produto (`clients/colatto/public/assets/products/<slug>-{thumb,card,full}.webp`)
são renders gerados no próprio projeto com three.js: embalagem modelada por tipo
(pote de cápsulas, conta-gotas âmbar, sérum, spray, shampoo, pote de creme, caixa de sachês)
e rótulo com a marca da Colatto. São imagens ilustrativas, até a farmácia fornecer fotos próprias.

Para gerar de novo (com o dev server da Colatto na porta 5241):

```bash
node tools/product-renders/render-all.mjs            # todos, ou passe os slugs
CLIENT=colatto node scripts/import-product-photos.mjs tools/product-renders/out
```

Dados de cada rótulo (nome, forma, tamanho, cor da categoria): `tools/product-renders/render.js`.

## Banners: Unsplash

Licença: https://unsplash.com/license (uso gratuito, sem atribuição obrigatória).

- `hero-desktop`: https://images.unsplash.com/photo-1664216294573-b28282de564b
- `hero-mobile`: https://images.unsplash.com/photo-1608571423902-eed4a5ad8108
