-- Locations: names only, NO coordinates and NO claims about layout. needs_verification = TRUE.
-- An administrator places each pin (map_x / map_y) once the real layout is confirmed.
INSERT INTO museum_locations (slug, name_en, name_ar, description_en, description_ar, location_type, needs_verification) VALUES
  ('main-entrance','Main Entrance','المدخل الرئيسي','Position and details to be confirmed by an administrator.','الموقع والتفاصيل بانتظار التأكيد من المسؤول.','entrance',TRUE),
  ('grand-hall','Grand Hall','البهو العظيم','Position and details to be confirmed by an administrator.','الموقع والتفاصيل بانتظار التأكيد من المسؤول.','gallery',TRUE),
  ('grand-staircase','Grand Staircase','الدرج العظيم','Position and details to be confirmed by an administrator.','الموقع والتفاصيل بانتظار التأكيد من المسؤول.','gallery',TRUE),
  ('tutankhamun-galleries','Tutankhamun Galleries','قاعات توت عنخ آمون','Position and details to be confirmed by an administrator.','الموقع والتفاصيل بانتظار التأكيد من المسؤول.','gallery',TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO visitor_information (info_key, title_en, title_ar, content_en, content_ar, needs_verification, sort_order) VALUES
  ('about_history','History of the Museum','تاريخ المتحف',
   'This section is waiting for verified history content. An administrator can edit it from the dashboard.',
   'هذا القسم بانتظار محتوى تاريخي موثّق. يمكن للمسؤول تعديله من لوحة التحكم.',TRUE,20),
  ('about_architecture','Architecture and Highlights','العمارة والمعالم',
   'This section is waiting for verified architecture content. An administrator can edit it from the dashboard.',
   'هذا القسم بانتظار محتوى معماري موثّق. يمكن للمسؤول تعديله من لوحة التحكم.',TRUE,21),
  ('contact_info','Contact Information','معلومات التواصل',
   'Official contact details are waiting for confirmation by an administrator.',
   'بيانات التواصل الرسمية بانتظار التأكيد من المسؤول.',TRUE,22)
ON CONFLICT (info_key) DO NOTHING;
