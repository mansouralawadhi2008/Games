(function (global) {
  'use strict';

  // Preserved Classic Story Mode (3 Interactive Chapters):
  // Ch1: Caravan Trails & Hourglass Balances
  // Ch2: Diwan al-Hisba (Market Inspection)
  // Ch3: House of Wisdom Restorer

  const STORY_CHAPTERS = [
    {
      id: 1,
      titleAr: 'الفصل الأول: دروب القافلة وساعة الرمل',
      titleEn: 'Chapter 1: Caravan Trails & The Hourglass',
      promptAr: 'وصلت قافلة الفجر إلى بوابة واحة النور مثقلة بالبضائع والمنازعات. كيف تدير الموقف؟',
      promptEn: 'The Dawn Caravan arrives at Oasis of Light carrying goods and disputes. How do you act?',
      choices: [
        { labelAr: 'توزع الماء والزاد على المسافرين بعدل (+سمعة +ثقة)', labelEn: 'Distribute water & food fairly (+Rep)', rep: 10, money: -15, flag: 'ch1_fair' },
        { labelAr: 'تفرض رسوم عبور إضافية لتقوية خزينة الواحة (+دينار -سمعة)', labelEn: 'Charge extra toll for treasury (+Dinars -Rep)', rep: -8, money: 45, flag: 'ch1_toll' }
      ]
    },
    {
      id: 2,
      titleAr: 'الفصل الثاني: ديوان الحسبة والموازين',
      titleEn: 'Chapter 2: Diwan al-Hisba & Market Scales',
      promptAr: 'في سوق الواحة، اشتبه النقيب طارق في ميزان أحد التجار وختم عقد حرير غير مطابق. ما حكمك؟',
      promptEn: 'In the bazaar, Captain Tariq suspects rigged scales and a forged silk seal. Your verdict?',
      choices: [
        { labelAr: 'تدقق الموازين وتبطل العقد المزوّر (+15 سمعة +علاقة طارق)', labelEn: 'Audit scales & void forged contract (+15 Rep)', rep: 15, money: 25, npcId: 'tariq', npcDelta: 20, flag: 'ch2_justice' },
        { labelAr: 'تكتفي بغرامة مالية وتستر على التاجر (+60 دينار -10 سمعة)', labelEn: 'Fine quietly and cover it up (+60 Dinars -10 Rep)', rep: -10, money: 60, npcId: 'qasim', npcDelta: 10, flag: 'ch2_quiet' }
      ]
    },
    {
      id: 3,
      titleAr: 'الفصل الثالث: مرمّم بيت الحكمة',
      titleEn: 'Chapter 3: Restorer of the House of Wisdom',
      promptAr: 'يطلب منك الشيخ المنصور إكمال الشطر الناقص من وصية الواحة القديمة: «من أقام العدل في سوقه...»',
      promptEn: 'Sheikh Mansour asks you to complete the ancient Oasis scroll: "Whoever upholds justice in the market..."',
      choices: [
        { labelAr: '«...أضاء منارة الفجر لأهله وضيوفه» (+حفظ +20 سمعة)', labelEn: '"...lights the Dawn Beacon for all." (+Quran +20 Rep)', rep: 20, money: 50, quran: 1, npcId: 'mansour', npcDelta: 25, flag: 'ch3_wisdom' },
        { labelAr: '«...جمع الذهب وأحكم الأبواب» (+80 دينار -5 سمعة)', labelEn: '"...gathers gold and locks the gates." (+80 Dinars)', rep: -5, money: 80, flag: 'ch3_gold' }
      ]
    }
  ];

  global.StoryModule = {
    STORY_CHAPTERS,
    getChapter(num) {
      return STORY_CHAPTERS.find((c) => c.id === num) || null;
    }
  };
})(window);
