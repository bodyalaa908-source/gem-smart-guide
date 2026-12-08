-- The 24 uniliteral ("alphabet") signs, Gardiner sign list codes.
-- Reference: A. H. Gardiner, Egyptian Grammar, 3rd ed., Oxford 1957.
-- All rows start as review_status = 'pending': an Egyptologist must verify before 'verified'.
INSERT INTO symbol_dictionary (gardiner_code, sign_type, transliteration, description_en, description_ar, reference) VALUES
  ('G1','uniliteral','ꜣ','Egyptian vulture','النسر المصري','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('M17','uniliteral','j','Flowering reed','ورقة البوص','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('D36','uniliteral','ꜥ','Forearm','الساعد','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('G43','uniliteral','w','Quail chick','فرخ السمان','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('D58','uniliteral','b','Foot','القدم','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('Q3','uniliteral','p','Stool','المقعد','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('I9','uniliteral','f','Horned viper','الأفعى ذات القرنين','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('G17','uniliteral','m','Owl','البومة','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('N35','uniliteral','n','Ripple of water','تموج الماء','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('D21','uniliteral','r','Mouth','الفم','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('O4','uniliteral','h','Reed shelter','مأوى من البوص','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('V28','uniliteral','ḥ','Twisted wick','فتيل ملتوي','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('Aa1','uniliteral','ḫ','Placenta (?)','مشيمة (؟)','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('F32','uniliteral','ẖ','Animal belly with teats','بطن حيوان','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('S29','uniliteral','s','Folded cloth','قماش مطوي','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('N37','uniliteral','š','Pool','بركة','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('N29','uniliteral','q','Hill slope','منحدر تل','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('V31','uniliteral','k','Basket with handle','سلة بمقبض','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('W11','uniliteral','g','Jar stand','حامل جرة','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('X1','uniliteral','t','Bread loaf','رغيف خبز','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('V13','uniliteral','ṯ','Tethering rope','حبل ربط','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('D46','uniliteral','d','Hand','اليد','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('I10','uniliteral','ḏ','Cobra','الكوبرا','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('Z1','determinative','','Single stroke (also marks a singular noun)','خط مفرد','Gardiner, Egyptian Grammar, 3rd ed.')
ON CONFLICT (gardiner_code) DO NOTHING;
