-- Places inside the Main Building. Pins are approximate (read from the map picture) and stay needs_verification = TRUE.
-- Only fills positions that are still empty, so pins an administrator placed by hand are never overwritten.
UPDATE museum_locations SET map_x = 43.5, map_y = 69.7 WHERE slug = 'main-entrance' AND map_x IS NULL AND map_y IS NULL;
UPDATE museum_locations SET map_x = 38.7, map_y = 56.1 WHERE slug = 'grand-hall' AND map_x IS NULL AND map_y IS NULL;
UPDATE museum_locations SET map_x = 45.8, map_y = 64.3 WHERE slug = 'grand-staircase' AND map_x IS NULL AND map_y IS NULL;
UPDATE museum_locations SET map_x = 35.5, map_y = 65.6 WHERE slug = 'tutankhamun-galleries' AND map_x IS NULL AND map_y IS NULL;
