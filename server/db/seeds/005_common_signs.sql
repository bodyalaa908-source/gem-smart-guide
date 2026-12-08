-- Common signs beyond the 24 uniliterals. ALL are review_status = 'pending' until an Egyptologist verifies them in Admin > Hieroglyph dictionary.
-- Source for sign values: A. H. Gardiner, Egyptian Grammar, 3rd ed. (Oxford 1957).
INSERT INTO symbol_dictionary (gardiner_code, unicode_char, sign_type, transliteration, meaning_en, meaning_ar, description_en, description_ar, reference) VALUES
  ('S34','𓋹','logogram','ꜥnḫ','life','حياة','Ankh sign (life)','علامة العنخ (الحياة)','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('R11','𓊽','logogram','ḏd','stability','ثبات','Djed pillar','عمود الجد','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('S40','𓌀','logogram','wꜣs','power, dominion','قوة، سلطان','Was sceptre','صولجان واس','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('D4','𓁹','biliteral','jr','eye; to do','عين؛ يفعل','Human eye','عين بشرية','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('D10','𓂀','logogram','wḏꜣt','wedjat eye','عين الوجات','Eye with markings (Eye of Horus)','العين المزخرفة (عين حورس)','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('N5','𓇳','logogram','rꜥ','sun, day, Ra','الشمس، يوم، رع','Sun disk','قرص الشمس','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('N1','𓇯','logogram','pt','sky','سماء','Sky','السماء','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('N17','𓇿','logogram','tꜣ','land, earth','أرض','Land','الأرض','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('O1','𓉐','logogram','pr','house','بيت','House plan','مخطط بيت','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('O34','𓊃','uniliteral','z','(sound s/z)','صوت s/z','Door bolt','مزلاج الباب','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('R8','𓊹','logogram','nṯr','god','إله','Cloth wound on a pole','قماش ملفوف على عمود','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('V30','𓎟','logogram','nb','lord, all','سيد، كل','Basket','سلة','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('W24','𓏌','biliteral','nw','(sound nw)','صوت nw','Bowl','وعاء','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('D2','𓁷','logogram','ḥr','face; upon','وجه؛ على','Face','وجه','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('Q1','𓊨','logogram','st','seat, place','مقعد، مكان','Seat','مقعد','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('R4','𓊵','logogram','ḥtp','offering, peace','قربان، سلام','Offering loaf on mat','رغيف قربان على حصيرة','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('E34','𓃹','biliteral','wn','(sound wn); to open','صوت wn؛ يفتح','Hare','أرنب بري','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('A1','𓀀','determinative','','man, I','رجل، أنا','Seated man','رجل جالس','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('A40','𓀭','determinative','','god, king','إله، ملك','Seated god','إله جالس','Gardiner, Egyptian Grammar, 3rd ed.'),
  ('Z2','𓏥','determinative','','plural (three strokes)','جمع (ثلاثة خطوط)','Three strokes (plural)','ثلاثة خطوط (جمع)','Gardiner, Egyptian Grammar, 3rd ed.')
ON CONFLICT (gardiner_code) DO NOTHING;
