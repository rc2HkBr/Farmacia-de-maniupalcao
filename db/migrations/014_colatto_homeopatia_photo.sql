-- Atualiza apenas as referências às imagens originais deste produto.
UPDATE product_images AS image
SET url_thumb = REPLACE(image.url_thumb, '/assets/products/homeopatia-ansiedade-thumb.webp', '/assets/products/homeopatia-ansiedade-foto-thumb.webp'),
    url_card = REPLACE(image.url_card, '/assets/products/homeopatia-ansiedade-card.webp', '/assets/products/homeopatia-ansiedade-foto-card.webp'),
    url_full = REPLACE(image.url_full, '/assets/products/homeopatia-ansiedade-full.webp', '/assets/products/homeopatia-ansiedade-foto-full.webp')
FROM products AS product
WHERE image.product_id = product.id
  AND product.slug = 'homeopatia-ansiedade'
  AND (image.url_thumb = '/assets/products/homeopatia-ansiedade-thumb.webp'
    OR image.url_card = '/assets/products/homeopatia-ansiedade-card.webp'
    OR image.url_full = '/assets/products/homeopatia-ansiedade-full.webp');
