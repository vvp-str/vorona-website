ALTER TABLE wallpaper_products ADD COLUMN position integer NOT NULL DEFAULT 0 CHECK (position >= 0);
WITH ranked AS (
  SELECT product_id, row_number() OVER (PARTITION BY group_id ORDER BY product_id) - 1 AS position
  FROM wallpaper_products
)
UPDATE wallpaper_products SET position = ranked.position FROM ranked WHERE wallpaper_products.product_id = ranked.product_id;
