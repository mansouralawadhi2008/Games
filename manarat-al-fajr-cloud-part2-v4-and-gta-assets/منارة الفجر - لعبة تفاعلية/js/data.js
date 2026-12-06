(function (global) {
  'use strict';

  global.GAME_DATA = {
    HEROES: [
      {
        id: 'trader',
        nameAr: 'التاجر الصاعد',
        nameEn: 'Rising Merchant',
        img: 'assets/char_trader.jpg',
        cloakColor: '#b45309',
        accentColor: '#fde68a',
        startAge: 14,
        startMoney: 120,
        traitsAr: 'فطنة تجارية عالية (+2)، إقناع (+1)، بدء برأس مال أكبر.',
        traitsEn: 'High Commerce (+2), Persuasion (+1), higher starting capital.',
        baseSkills: { commerce: 3, persuasion: 2, combat: 1, blacksmith: 0, carpentry: 0, riding: 1, quran: 1, teaching: 0 }
      },
      {
        id: 'guard',
        nameAr: 'الفارس الحارس',
        nameEn: 'City Guardian',
        img: 'assets/char_guard.jpg',
        cloakColor: '#1e3a8a',
        accentColor: '#93c5fd',
        startAge: 15,
        startMoney: 65,
        traitsAr: 'قتال وصد قوي (+3)، فروسية (+2)، صحة أعلى في المواجهات.',
        traitsEn: 'Strong Combat (+3), Horsemanship (+2), higher combat resilience.',
        baseSkills: { commerce: 0, persuasion: 1, combat: 3, blacksmith: 1, carpentry: 0, riding: 2, quran: 1, teaching: 0 }
      },
      {
        id: 'scholar',
        nameAr: 'طالب العلم',
        nameEn: 'Young Scholar',
        img: 'assets/char_scholar.jpg',
        cloakColor: '#0f766e',
        accentColor: '#99f6e4',
        startAge: 12,
        startMoney: 55,
        traitsAr: 'حفظ القرآن (+3)، تعليم وإقناع (+2)، يكشف المكائد أسرع.',
        traitsEn: 'Quran Mastery (+3), Teaching & Persuasion (+2), spots plots earlier.',
        baseSkills: { commerce: 1, persuasion: 2, combat: 0, blacksmith: 0, carpentry: 0, riding: 0, quran: 3, teaching: 2 }
      },
      {
        id: 'craftsman',
        nameAr: 'الحرفي والحداد',
        nameEn: 'Master Craftsman',
        img: 'assets/char_craftsman.jpg',
        cloakColor: '#7c2d12',
        accentColor: '#fdba74',
        startAge: 15,
        startMoney: 80,
        traitsAr: 'حدادة (+3)، نجارة (+2)، يصنع أدوات ترفع قيمة التجارة والقتال.',
        traitsEn: 'Blacksmith (+3), Carpentry (+2), crafts gear boosting trade & combat.',
        baseSkills: { commerce: 1, persuasion: 0, combat: 2, blacksmith: 3, carpentry: 2, riding: 0, quran: 1, teaching: 1 }
      },
      {
        id: 'scout',
        nameAr: 'الرحّالة الكشّاف',
        nameEn: 'Caravan Scout',
        img: 'assets/char_scout.jpg',
        cloakColor: '#78350f',
        accentColor: '#fcd34d',
        startAge: 13,
        startMoney: 70,
        traitsAr: 'فروسية (+3)، بقاء وتجوال أسرع، يقلل مخاطر السفر بين المدن.',
        traitsEn: 'Horsemanship (+3), faster movement, lowers caravan travel hazards.',
        baseSkills: { commerce: 1, persuasion: 1, combat: 2, blacksmith: 0, carpentry: 1, riding: 3, quran: 1, teaching: 0 }
      }
    ],

    MODES: [
      { id: 'story', nameAr: 'طور القصة المتشعبة', nameEn: 'Branching Story RPG', descAr: 'حياة كاملة، قرارات تؤثر على المستقبل، مكائد و20 نهاية.', descEn: 'Full life journey, branching consequences, plots & 20 endings.' },
      { id: 'survival', nameAr: 'البقاء في الصحراء', nameEn: 'Desert Survival', descAr: 'عواصف، نقص مؤن، ومواجهات متكررة مع قطاع الطرق.', descEn: 'Harsh weather, scarce supplies, and frequent bandit raids.' },
      { id: 'daily', nameAr: 'التحدي اليومي', nameEn: 'Daily Trial', descAr: 'جولة مركزة بتحدي قرآن وتجارة ومعركة حاسمة.', descEn: 'Focused run with Quran trial, trade surge, and boss clash.' },
      { id: 'endless', nameAr: 'اللعب الحر بلا نهاية', nameEn: 'Endless Free Play', descAr: 'توسع بلا حدود في المدن والقوافل وتعليم الأجيال.', descEn: 'Unbounded trading, caravan empire, and mentoring.' }
    ],

    CITIES: [
      {
        id: 'oasis',
        nameAr: 'واحة النور (العاصمة)',
        nameEn: 'Oasis of Light',
        typeAr: 'أحياء سكنية وأسواق مركزية',
        typeEn: 'Central Districts & Markets',
        bgTint: '#0d152a',
        travelDays: 0,
        priceMod: { dates: 1.0, silk: 1.1, iron: 1.0, spices: 1.0, wood: 1.0 }
      },
      {
        id: 'port',
        nameAr: 'ميناء المرجان',
        nameEn: 'Coral Harbor',
        typeAr: 'ميناء بحري وتجارة التوابل والحرير',
        typeEn: 'Seaport & Spice/Silk Trade',
        bgTint: '#0b1c2c',
        travelDays: 30,
        priceMod: { dates: 1.3, silk: 0.75, iron: 1.15, spices: 0.7, wood: 1.1 }
      },
      {
        id: 'forge_city',
        nameAr: 'مدينة الصنّاع',
        nameEn: 'Artisans Citadel',
        typeAr: 'أحياء الحدادة والنجارة والمعادن',
        typeEn: 'Forges, Carpentry & Iron',
        bgTint: '#1a1216',
        travelDays: 30,
        priceMod: { dates: 1.15, silk: 1.25, iron: 0.65, spices: 1.2, wood: 0.75 }
      },
      {
        id: 'caravan_pass',
        nameAr: 'معبر القوافل البعيد',
        nameEn: 'Distant Caravan Pass',
        typeAr: 'مفترق طرق التجار بين الدول',
        typeEn: 'Cross-Border Caravan Hub',
        bgTint: '#1b1710',
        travelDays: 60,
        priceMod: { dates: 0.75, silk: 1.35, iron: 1.3, spices: 1.35, wood: 1.2 }
      }
    ],

    GOODS: [
      { id: 'dates', nameAr: 'تمور الواحة', nameEn: 'Oasis Dates', base: 20, icon: '🌴' },
      { id: 'wood', nameAr: 'أخشاب الأرز', nameEn: 'Cedar Wood', base: 35, icon: '🪵' },
      { id: 'iron', nameAr: 'حديد مصهور', nameEn: 'Smelted Iron', base: 55, icon: '⚒️' },
      { id: 'silk', nameAr: 'أقمشة وحرير', nameEn: 'Fine Silk', base: 80, icon: '🧵' },
      { id: 'spices', nameAr: 'توابل وعطور', nameEn: 'Spices & Musk', base: 105, icon: '🏺' }
    ],

    SKILLS: [
      { id: 'combat', nameAr: 'القتال والصد', nameEn: 'Combat & Block', cost: 45, descAr: 'يزيد ضرر الضربة وكفاءة الصد.', descEn: 'Boosts strike damage & block.' },
      { id: 'commerce', nameAr: 'الفطنة التجارية', nameEn: 'Commerce', cost: 40, descAr: 'يخفض أسعار الشراء ويرفع أرباح القوافل.', descEn: 'Better market deals & caravan profit.' },
      { id: 'blacksmith', nameAr: 'الحدادة', nameEn: 'Blacksmithing', cost: 50, descAr: 'صناعة أسلحة ودروع متينة.', descEn: 'Craft stronger blades & shields.' },
      { id: 'carpentry', nameAr: 'النجارة', nameEn: 'Carpentry', cost: 45, descAr: 'بناء عربات القوافل وتوسيع المتاجر.', descEn: 'Build caravan carts & shops.' },
      { id: 'riding', nameAr: 'الفروسية', nameEn: 'Horsemanship', cost: 50, descAr: 'سرعة أكبر وتفادي قطاع الطرق.', descEn: 'Faster speed & safer travel.' },
      { id: 'persuasion', nameAr: 'الإقناع والتفاوض', nameEn: 'Persuasion', cost: 40, descAr: 'كسب الحلفاء وحل النزاعات.', descEn: 'Win allies & resolve disputes.' },
      { id: 'quran', nameAr: 'حفظ القرآن', nameEn: 'Quran Mastery', cost: 0, descAr: 'يتطور بالحفظ والتسميع ويمنح بركة وحكمة.', descEn: 'Grows via recitation; grants wisdom.' },
      { id: 'teaching', nameAr: 'تعليم الآخرين', nameEn: 'Teaching', cost: 60, descAr: 'تدريب التلاميذ والموظفين لمضاعفة الدخل.', descEn: 'Mentor apprentices & staff.' }
    ],

    NPCS: [
      { id: 'mansour', nameAr: 'الشيخ المنصور', nameEn: 'Sheikh Mansour', roleAr: 'معلم القرآن والحكمة', roleEn: 'Quran & Wisdom Mentor', city: 'oasis', x: 260, y: 230, color: '#10b981', pastAr: 'كان قاضياً في ميناء المرجان واعتزل بعد مكيدة قديمة.', pastEn: 'Former judge who left the harbor after an old intrigue.' },
      { id: 'qasim', nameAr: 'التاجر قاسم', nameEn: 'Merchant Qasim', roleAr: 'كبير تجار السوق', roleEn: 'Market Guild Head', city: 'oasis', x: 860, y: 240, color: '#f59e0b', pastAr: 'بدأ فقيراً ثم تحالف مع قراصنة البر سراً في شبابه.', pastEn: 'Started poor and once secretly dealt with desert raiders.' },
      { id: 'tariq', nameAr: 'النقيب طارق', nameEn: 'Captain Tariq', roleAr: 'قائد الحرس', roleEn: 'Guard Captain', city: 'oasis', x: 580, y: 580, color: '#3b82f6', pastAr: 'يبحث عن خائن سرق خزينة المدينة قبل عشر سنوات.', pastEn: 'Hunting the traitor who stole the treasury 10 years ago.' },
      { id: 'fahd', nameAr: 'المعلم فهد', nameEn: 'Master Fahd', roleAr: 'شيخ الحدادين', roleEn: 'Master Blacksmith', city: 'forge_city', x: 380, y: 310, color: '#ef4444', pastAr: 'فقد ورشته في حريق مدبّر وينتظر من يعيد إحياءها.', pastEn: 'Lost his forge to arson and seeks an honest apprentice.' },
      { id: 'majid', nameAr: 'الربّان ماجد', nameEn: 'Captain Majid', roleAr: 'أمير الميناء', roleEn: 'Harbor Master', city: 'port', x: 740, y: 420, color: '#06b6d4', pastAr: 'يخفي خريطة طريق بحري آمن بعيداً عن جباة الضرائب الجائرين.', pastEn: 'Guards a safe sea-lane chart away from corrupt tollmen.' },
      { id: 'rashid', nameAr: 'الرحالة راشد', nameEn: 'Scout Rashid', roleAr: 'دليل المعبر', roleEn: 'Pass Guide', city: 'caravan_pass', x: 460, y: 290, color: '#a855f7', pastAr: 'كان فرداً في عصابة قطاع طرق قبل أن يتوب وينقذ قافلة.', pastEn: 'Former bandit who repented after saving a lost caravan.' }
    ],

    EVENTS: [
      {
        id: 'ev_stranded_merchant',
        minDay: 30,
        titleAr: 'لقاء في منتصف الطريق: تاجر منكوب',
        titleEn: 'Roadside Encounter: Stranded Trader',
        textAr: 'أثناء سيرك، تجد تاجراً شاباً سقطت عربته في الوادي ويطلب منك 40 ديناراً أو مساعدتك لإصلاحها. قد يعود هذا القرار بعد سنوات!',
        textEn: 'You find a young trader with a broken cart asking for 40 dinars or help. This choice may echo years later!',
        choices: [
          {
            labelAr: 'تساعده وتدفع 40 ديناراً لإصلاح عربته',
            labelEn: 'Help him and pay 40 dinars',
            costMoney: 40,
            flag: 'helped_qasim_ally',
            rep: 12,
            npc: { id: 'qasim', delta: 25 },
            resultAr: 'شكرك بحرارة ووعد أن يرد لك الجميل في أي أزمة قادمة.',
            resultEn: 'He thanked you warmly and swore to repay you in a future crisis.'
          },
          {
            labelAr: 'تستولي على بضاعته المتناثرة وترفض المساعدة',
            labelEn: 'Seize his scattered goods and refuse',
            gainMoney: 45,
            flag: 'betrayed_trader',
            rep: -18,
            npc: { id: 'qasim', delta: -35 },
            resultAr: 'أخذت المال، لكنك زرعت عداوة خطيرة قد تتحول لمكيدة ضدك لاحقاً!',
            resultEn: 'You took the coin, but planted a dangerous grudge that may haunt you.'
          },
          {
            labelAr: 'تساعده بجهدك ومهارتك دون دفع مال',
            labelEn: 'Help physically without paying coin',
            flag: 'helped_with_labor',
            rep: 8,
            npc: { id: 'qasim', delta: 15 },
            resultAr: 'عملتما معاً حتى أصلحتما العربة، واكتسبت صديقاً محترماً.',
            resultEn: 'You fixed the cart together and earned a loyal friend.'
          }
        ]
      },
      {
        id: 'ev_corrupt_tax',
        minDay: 120,
        titleAr: 'مؤامرة جباية السوق',
        titleEn: 'Market Toll Conspiracy',
        textAr: 'يعرض عليك أحد المتنفذين إعفاء قوافلك من الضرائب مقابل صمتك عن تلاعبه بموازين اليتامى.',
        textEn: 'An official offers to exempt your caravans from tolls if you stay silent about rigged scales.',
        choices: [
          {
            labelAr: 'ترفض وتبلّغ النقيب طارق فوراً',
            labelEn: 'Refuse and report to Captain Tariq',
            flag: 'exposed_corruption',
            rep: 20,
            npc: { id: 'tariq', delta: 30 },
            resultAr: 'كُشفت الخيانة وأصبحت حليفاً موثوقاً لدى حرس المدينة.',
            resultEn: 'The scheme was exposed and the city guard now trusts you.'
          },
          {
            labelAr: 'تقبل الصفقة السرية لتضخيم أرباحك',
            labelEn: 'Accept the secret deal for profit',
            gainMoney: 110,
            flag: 'corrupt_pact',
            rep: -25,
            npc: { id: 'tariq', delta: -30 },
            resultAr: 'ربحت مالاً سريعاً، لكن الفساد بدأ يحيط بسمعتك.',
            resultEn: 'You gained quick gold, but corruption now shadows your name.'
          }
        ]
      }
    ],

    QURAN_TRIALS: [
      { surah: 'الفاتحة', promptAr: 'أكمل: «اهْدِنَا الصِّرَاطَ ...»', promptEn: 'Complete: "Ihdina as-sirata..."', opts: ['الْمُسْتَقِيمَ', 'الْعَظِيمَ', 'الْكَرِيمَ'], a: 0 },
      { surah: 'العصر', promptAr: 'أكمل: «إِنَّ الْإِنسَانَ لَفِي ...»', promptEn: 'Complete: "Inna al-insana lafi..."', opts: ['نِعْمَةٍ', 'خُسْرٍ', 'سَفَرٍ'], a: 1 },
      { surah: 'الإخلاص', promptAr: 'أكمل: «وَلَمْ يَكُن لَّهُ كُفُوًا ...»', promptEn: 'Complete: "Wa lam yakun lahu kufuwan..."', opts: ['أَحَدٌ', 'صَمَدٌ', 'مَلِكٌ'], a: 0 },
      { surah: 'الشرح', promptAr: 'أكمل: «فَإِنَّ مَعَ الْعُسْرِ ...»', promptEn: 'Complete: "Fa inna ma\'a al-\'usri..."', opts: ['صَبْراً', 'يُسْراً', 'أَجْراً'], a: 1 },
      { surah: 'الضحى', promptAr: 'أكمل: «وَلَلْآخِرَةُ خَيْرٌ لَّكَ مِنَ ...»', promptEn: 'Complete: "Wa lal-akhiratu khayrun laka mina..."', opts: ['الدُّنْيَا', 'الْأُولَى', 'السَّمَاءِ'], a: 1 },
      { surah: 'التين', promptAr: 'أكمل: «لَقَدْ خَلَقْنَا الْإِنسَانَ فِي أَحْسَنِ ...»', promptEn: 'Complete: "Laqad khalaqna al-insana fi ahsani..."', opts: ['تَقْوِيمٍ', 'صُورَةٍ', 'مَقَامٍ'], a: 0 }
    ],

    ENDINGS: [
      { id: 1, nameAr: 'شيخ التجار الأمين', nameEn: 'Honest Merchant Guildmaster', condAr: 'ثروة > 1000 وسمعة > 40' },
      { id: 2, nameAr: 'حامي الثغور والقوافل', nameEn: 'Protector of Caravans', condAr: 'مهارة القتال >= 5 وهزيمة 15 عدواً' },
      { id: 3, nameAr: 'عالم الواحة وحافظ القرآن', nameEn: 'Scholar & Quran Keeper', condAr: 'حفظ القرآن >= 6 وتعلّم التعليم' },
      { id: 4, nameAr: 'سيد الحرفيين والحدادين', nameEn: 'Grand Master Artisan', condAr: 'الحدادة + النجارة >= 6' },
      { id: 5, nameAr: 'الناجي من المكيدة الكبرى', nameEn: 'Survivor of the Grand Plot', condAr: 'أنقذك حليف ساعدته في شبابك' },
      { id: 6, nameAr: 'سقوط في فخ الخيانة', nameEn: 'Fallen to Betrayal', condAr: 'وقعت في مكيدة عدو دون حليف' },
      { id: 7, nameAr: 'أمير الموانئ والبحار', nameEn: 'Lord of the Ports', condAr: 'تطوير التجارة وزيارة ميناء المرجان' },
      { id: 8, nameAr: 'الرحّالة الأسطوري', nameEn: 'Legendary Nomad Scout', condAr: 'الفروسية >= 5 وزيارة كل المدن' },
      { id: 9, nameAr: 'المعلّم المورّث للعلم', nameEn: 'Mentor of Generations', condAr: 'التعليم >= 4 وموظفون >= 3' },
      { id: 10, nameAr: 'المُحتكر المنبوذ', nameEn: 'Outcast Monopolist', condAr: 'ثروة عالية مع سمعة < -20' },
      { id: 11, nameAr: 'المتصالح مع الخصوم', nameEn: 'Peacemaker of Rivals', condAr: 'تحويل عدو سابق إلى حليف' },
      { id: 12, nameAr: 'البطل الشهيد في المعركة', nameEn: 'Fallen Defender', condAr: 'نفاد الصحة أثناء الدفاع عن القافلة' },
      { id: 13, nameAr: 'راعي الأيتام والوقف', nameEn: 'Patron of Endowments', condAr: 'فتح 3 متاجر مع سمعة > 50' },
      { id: 14, nameAr: 'صانع السلم في زمن الفتن', nameEn: 'Architect of Peace', condAr: 'الإقناع >= 5 وكشف الفساد' },
      { id: 15, nameAr: 'كاشف أسرار الماضي', nameEn: 'Seeker of Hidden Pasts', condAr: 'اكتشاف ماضي 4 شخصيات' },
      { id: 16, nameAr: 'أسطورة البقاء الصحراوي', nameEn: 'Desert Survival Legend', condAr: 'تجاوز عمر 60 في طور البقاء' },
      { id: 17, nameAr: 'صاحب القافلة العظمى', nameEn: 'Grand Caravan Baron', condAr: 'ترقية القافلة للمستوى 4+' },
      { id: 18, nameAr: 'التائب العائد للحق', nameEn: 'The Redeemed Soul', condAr: 'بداية بسمعة سلبية ثم الوصول لسمعة +30' },
      { id: 19, nameAr: 'خاتمة العمر الهادئة', nameEn: 'Peaceful Sunset of Life', condAr: 'بلوغ عمر 75 بتوازن واستقرار' },
      { id: 20, nameAr: 'الأثر الخالد (النهاية الذهبية)', nameEn: 'Immortal Legacy (Golden Ending)', condAr: 'ثروة + سمعة + حفظ + حلفاء في أعلى مستوى' }
    ]
  };
})(window);
