-- Reference data. Idempotent. Only generally established facts are seeded.
-- Anything about prices, hours, policies or exact artifact locations is NOT invented:
-- it is stored as needs_verification = TRUE for an administrator to complete.

INSERT INTO roles (name, description) VALUES
  ('super_admin', 'Full system access'),
  ('staff',       'Content moderation and translation review'),
  ('visitor',     'Standard visitor account')
ON CONFLICT (name) DO NOTHING;

INSERT INTO categories (type, slug, name_en, name_ar, sort_order) VALUES
  ('exhibit','royal-artifacts','Royal Artifacts','مقتنيات ملكية',1),
  ('exhibit','statues','Statues & Monuments','التماثيل والآثار الكبرى',2),
  ('exhibit','boats','Funerary Boats','المراكب الجنائزية',3),
  ('faq','general','General Information','معلومات عامة',1),
  ('faq','tickets','Tickets','التذاكر',2),
  ('faq','opening-hours','Opening Hours','مواعيد العمل',3),
  ('faq','transportation','Transportation','المواصلات',4),
  ('faq','museum-rules','Museum Rules','قواعد المتحف',5),
  ('faq','facilities','Facilities','المرافق',6),
  ('faq','exhibitions','Exhibitions','المعارض',7),
  ('faq','accessibility','Accessibility','إمكانية الوصول',8),
  ('facility','restaurants','Restaurants & Cafes','المطاعم والمقاهي',1),
  ('facility','restrooms','Restrooms','دورات المياه',2),
  ('facility','parking','Parking','مواقف السيارات',3),
  ('facility','accessibility','Accessibility','إمكانية الوصول',4),
  ('facility','shops','Gift Shops','متاجر الهدايا',5)
ON CONFLICT (type, slug) DO NOTHING;

INSERT INTO visitor_information (info_key, title_en, title_ar, content_en, content_ar, needs_verification, sort_order) VALUES
  ('tickets','Tickets and Reservations','التذاكر والحجز',
   'Ticket prices and booking options must be confirmed from the official Grand Egyptian Museum channels.',
   'يجب تأكيد أسعار التذاكر وخيارات الحجز من القنوات الرسمية للمتحف المصري الكبير.',TRUE,1),
  ('opening_hours','Opening Hours','مواعيد العمل',
   'Opening hours must be confirmed from the official Grand Egyptian Museum channels.',
   'يجب تأكيد مواعيد العمل من القنوات الرسمية للمتحف المصري الكبير.',TRUE,2),
  ('photography','Photography Regulations','قواعد التصوير',
   'Photography rules must be confirmed from the official Grand Egyptian Museum channels.',
   'يجب تأكيد قواعد التصوير من القنوات الرسمية للمتحف المصري الكبير.',TRUE,3),
  ('transportation','Transportation','المواصلات',
   'Transportation options must be confirmed before your visit.',
   'يجب التأكد من وسائل المواصلات قبل الزيارة.',TRUE,4),
  ('parking','Parking','مواقف السيارات',
   'Parking information must be confirmed before your visit.',
   'يجب التأكد من معلومات المواقف قبل الزيارة.',TRUE,5),
  ('accessibility','Accessibility','إمكانية الوصول',
   'Accessibility services must be confirmed before your visit.',
   'يجب التأكد من خدمات إمكانية الوصول قبل الزيارة.',TRUE,6)
ON CONFLICT (info_key) DO NOTHING;

INSERT INTO facilities (slug, category_id, name_en, name_ar, description_en, description_ar, needs_verification)
SELECT v.slug, c.id, v.name_en, v.name_ar, v.d_en, v.d_ar, TRUE
FROM (VALUES
  ('restaurants-cafes','restaurants','Restaurants & Cafes','المطاعم والمقاهي','Details to be confirmed by an administrator.','التفاصيل بانتظار التأكيد من المسؤول.'),
  ('restrooms','restrooms','Restrooms','دورات المياه','Details to be confirmed by an administrator.','التفاصيل بانتظار التأكيد من المسؤول.'),
  ('parking','parking','Parking','مواقف السيارات','Details to be confirmed by an administrator.','التفاصيل بانتظار التأكيد من المسؤول.'),
  ('accessibility-services','accessibility','Accessibility Services','خدمات إمكانية الوصول','Details to be confirmed by an administrator.','التفاصيل بانتظار التأكيد من المسؤول.'),
  ('gift-shops','shops','Gift Shops','متاجر الهدايا','Details to be confirmed by an administrator.','التفاصيل بانتظار التأكيد من المسؤول.')
) AS v(slug, cat, name_en, name_ar, d_en, d_ar)
JOIN categories c ON c.type = 'facility' AND c.slug = v.cat
ON CONFLICT (slug) DO NOTHING;

-- Exhibits: general historical facts only. Gallery locations are intentionally left empty
-- (location_verified = FALSE) until verified. Images are uploaded by admins.
INSERT INTO exhibits (slug, category_id, name_en, name_ar, description_en, description_ar,
                      period_en, period_ar, significance_en, significance_ar,
                      status, is_featured, needs_verification)
SELECT v.slug, c.id, v.name_en, v.name_ar, v.d_en, v.d_ar, v.p_en, v.p_ar, v.s_en, v.s_ar, 'published', v.feat, TRUE
FROM (VALUES
  ('colossal-statue-ramesses-ii','statues',
   'Colossal Statue of Ramesses II','التمثال الضخم للملك رمسيس الثاني',
   'A colossal statue of the pharaoh Ramesses II, one of the best-known monuments associated with the Grand Egyptian Museum.',
   'تمثال ضخم للملك رمسيس الثاني، ومن أشهر الآثار المرتبطة بالمتحف المصري الكبير.',
   'New Kingdom, 19th Dynasty','الدولة الحديثة، الأسرة التاسعة عشرة',
   'Ramesses II ruled for over six decades and is remembered for his monumental building program.',
   'حكم رمسيس الثاني أكثر من ستة عقود، ويُذكر ببرنامجه الضخم في البناء والتشييد.', TRUE),
  ('golden-mask-tutankhamun','royal-artifacts',
   'Golden Mask of Tutankhamun','القناع الذهبي للملك توت عنخ آمون',
   'The funerary mask of the young pharaoh Tutankhamun, discovered in his tomb in the Valley of the Kings in 1922.',
   'القناع الجنائزي للفرعون الشاب توت عنخ آمون، اكتُشف في مقبرته بوادي الملوك عام 1922.',
   'New Kingdom, 18th Dynasty','الدولة الحديثة، الأسرة الثامنة عشرة',
   'One of the most recognisable artifacts of ancient Egypt, found in one of the best-preserved royal tombs.',
   'من أشهر القطع الأثرية في مصر القديمة، وقد وُجد في إحدى أفضل المقابر الملكية حفظاً.', TRUE),
  ('khufu-solar-boat','boats',
   'Khufu Solar Boat','مركب خوفو الشمسي',
   'A ship of cedar wood buried beside the Great Pyramid of Giza for the pharaoh Khufu.',
   'مركب من خشب الأرز دُفن بجوار الهرم الأكبر بالجيزة للملك خوفو.',
   'Old Kingdom, 4th Dynasty','الدولة القديمة، الأسرة الرابعة',
   'One of the oldest and best-preserved vessels of its size from the ancient world.',
   'من أقدم وأفضل السفن حفظاً بهذا الحجم من العالم القديم.', FALSE)
) AS v(slug, cat, name_en, name_ar, d_en, d_ar, p_en, p_ar, s_en, s_ar, feat)
JOIN categories c ON c.type = 'exhibit' AND c.slug = v.cat
ON CONFLICT (slug) DO NOTHING;

-- QR codes: opaque tokens, one per seeded exhibit
INSERT INTO qr_codes (exhibit_id, code)
SELECT id, replace(gen_random_uuid()::text, '-', '') FROM exhibits
ON CONFLICT (exhibit_id) DO NOTHING;

INSERT INTO faqs (category_id, question_en, question_ar, answer_en, answer_ar, sort_order, needs_verification)
SELECT c.id, v.q_en, v.q_ar, v.a_en, v.a_ar, v.ord, v.nv
FROM (VALUES
  ('general','What is the Grand Egyptian Museum?','ما هو المتحف المصري الكبير؟',
   'The Grand Egyptian Museum (GEM) is a large archaeological museum in Giza, Egypt, near the Giza pyramids, dedicated to ancient Egyptian civilisation.',
   'المتحف المصري الكبير متحف أثري ضخم في الجيزة بمصر، بالقرب من أهرامات الجيزة، مخصص لحضارة مصر القديمة.',1,FALSE),
  ('tickets','How much are tickets?','كم سعر التذاكر؟',
   'Ticket prices change. Please check the official Grand Egyptian Museum channels for current prices.',
   'أسعار التذاكر قابلة للتغيير. يرجى مراجعة القنوات الرسمية للمتحف للاطلاع على الأسعار الحالية.',1,TRUE),
  ('opening-hours','What are the opening hours?','ما هي مواعيد العمل؟',
   'Opening hours may change. Please check the official Grand Egyptian Museum channels before visiting.',
   'قد تتغير مواعيد العمل. يرجى مراجعة القنوات الرسمية للمتحف قبل الزيارة.',1,TRUE),
  ('museum-rules','Can I take photographs?','هل يمكنني التقاط الصور؟',
   'Photography rules vary by area. Please check the official museum regulations.',
   'تختلف قواعد التصوير حسب المنطقة. يرجى مراجعة لوائح المتحف الرسمية.',1,TRUE),
  ('exhibitions','Can this app translate hieroglyphs?','هل يستطيع التطبيق ترجمة الهيروغليفية؟',
   'The Hieroglyphics Translator is a prototype. It suggests possible readings with confidence levels, flags uncertain results, and sends them for expert review. Its output is not a verified translation.',
   'مترجم الهيروغليفية نموذج تجريبي. يقترح قراءات محتملة مع مستوى الثقة، ويحدد النتائج غير المؤكدة ويرسلها لمراجعة المختصين. ناتجه ليس ترجمة موثّقة.',1,FALSE)
) AS v(cat, q_en, q_ar, a_en, a_ar, ord, nv)
JOIN categories c ON c.type = 'faq' AND c.slug = v.cat
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.question_en = v.q_en);
