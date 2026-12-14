INSERT INTO wallpaper_attribute_values (kind, label) VALUES
  ('pattern', 'Однотонные'), ('pattern', 'Фоновые'), ('pattern', 'Геометрия'),
  ('pattern', 'Полоска'), ('pattern', 'Цветы'), ('pattern', 'Растения'),
  ('pattern', 'Листья'), ('pattern', 'Дамаск'), ('pattern', 'Абстракция'),
  ('pattern', 'Орнамент'), ('pattern', 'Кирпич'), ('pattern', 'Камень'),
  ('pattern', 'Дерево'), ('pattern', 'Текстура ткани'), ('pattern', 'Детский'),
  ('material', 'Флизелин'), ('material', 'Винил'), ('material', 'Бумага'),
  ('material', 'Шпон'), ('material', 'Акрил'), ('material', 'Текстиль'),
  ('water_resistance', 'Влагостойкие'), ('water_resistance', 'Ограниченно влагостойкие'),
  ('water_resistance', 'Не влагостойкие'),
  ('wallpaper_type', 'Обои'), ('wallpaper_type', 'Панно')
ON CONFLICT (kind, label) DO NOTHING;

UPDATE wallpaper_groups SET wallpaper_type_id = (
  SELECT id FROM wallpaper_attribute_values
  WHERE kind = 'wallpaper_type' AND label = CASE wallpaper_groups.kind WHEN 'wallpaper' THEN 'Обои' ELSE 'Панно' END
);
