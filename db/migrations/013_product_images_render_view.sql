-- Permite a segunda foto de produto como render 3D de estúdio.
ALTER TABLE product_images DROP CONSTRAINT IF EXISTS product_images_view_type_check;

ALTER TABLE product_images ADD CONSTRAINT product_images_view_type_check
  CHECK (view_type IN ('frente', 'costas', 'detalhe', 'render 3D'));
