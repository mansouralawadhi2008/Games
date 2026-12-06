(function (global) {
  'use strict';

  // Deterministic schedule targets per NPC role & timeOfDay (0: Dawn, 1: Day, 2: Sunset, 3: Night)
  const ROLE_SCHEDULES = {
    scholar: [
      { x: 15.5, y: 8.5, actAr: 'يؤم حلقة الفجر', actEn: 'Dawn recitation' },
      { x: 16.0, y: 12.5, actAr: 'يعلم الطلاب', actEn: 'Teaching students' },
      { x: 15.0, y: 15.5, actAr: 'يتأمل في الساحة', actEn: 'Reflecting in plaza' },
      { x: 15.5, y: 8.5, actAr: 'يعتكف في المسجد', actEn: 'Night prayer' }
    ],
    merchant: [
      { x: 22.5, y: 12.5, actAr: 'يفتح متجره', actEn: 'Opening stall' },
      { x: 24.5, y: 13.5, actAr: 'يبيع ويشتري', actEn: 'Trading goods' },
      { x: 17.5, y: 15.5, actAr: 'يحاسب القوافل', actEn: 'Settling accounts' },
      { x: 12.0, y: 23.8, actAr: 'يستريح في الخان', actEn: 'Resting at inn' }
    ],
    guard: [
      { x: 2.5, y: 15.5, actAr: 'يحرس البوابة الغربية', actEn: 'Guarding west gate' },
      { x: 15.5, y: 15.5, actAr: 'يتفقد الساحة', actEn: 'Patrolling plaza' },
      { x: 29.0, y: 15.5, actAr: 'يحرس البوابة الشرقية', actEn: 'Guarding east gate' },
      { x: 15.5, y: 28.5, actAr: 'حراسة ليلية', actEn: 'Night watch' }
    ],
    craftsman: [
      { x: 11.0, y: 11.5, actAr: 'يشعل الكير', actEn: 'Lighting the forge' },
      { x: 8.0, y: 11.5, actAr: 'يطرق الحديد', actEn: 'Forging iron' },
      { x: 14.5, y: 15.5, actAr: 'يتفقد السوق', actEn: 'Checking market' },
      { x: 8.0, y: 11.5, actAr: 'يرتب الورشة', actEn: 'Closing workshop' }
    ],
    harbor: [
      { x: 15.0, y: 22.0, actAr: 'يرقب السفن', actEn: 'Watching ships' },
      { x: 8.0, y: 11.5, actAr: 'يتفقد سوق التوابل', actEn: 'Inspecting spice market' },
      { x: 21.0, y: 20.0, actAr: 'يراجع الجمارك', actEn: 'Checking harbor logs' },
      { x: 6.0, y: 19.0, actAr: 'يستريح قرب الميناء', actEn: 'Resting near docks' }
    ],
    guide: [
      { x: 8.5, y: 10.5, actAr: 'يجهز القافلة', actEn: 'Preparing caravan' },
      { x: 14.5, y: 14.5, actAr: 'يرشد المسافرين', actEn: 'Guiding travelers' },
      { x: 21.0, y: 9.5, actAr: 'ينسق مع الحرس', actEn: 'Coordinating guards' },
      { x: 8.5, y: 24.0, actAr: 'في مخيم التجار', actEn: 'At merchant camp' }
    ],
    citizen: [
      { x: 15.0, y: 10.0, actAr: 'في طريق الصباح', actEn: 'Morning walk' },
      { x: 22.0, y: 15.0, actAr: 'يتسوق في السوق', actEn: 'Shopping at bazaar' },
      { x: 16.0, y: 17.0, actAr: 'يتنزه مساءً', actEn: 'Evening stroll' },
      { x: 6.5, y: 7.5, actAr: 'يعود إلى منزله', actEn: 'Returning home' }
    ]
  };

  function getScheduleTarget(role, timeOfDay, homeX, homeY, seed) {
    const list = ROLE_SCHEDULES[role] || ROLE_SCHEDULES.citizen;
    const slot = list[timeOfDay % 4] || list[0];
    if (role === 'citizen' && (timeOfDay % 4 === 3)) {
      return { x: homeX, y: homeY, actAr: slot.actAr, actEn: slot.actEn };
    }
    const jitterX = ((seed % 5) - 2) * 0.45;
    const jitterY = (((seed >> 2) % 5) - 2) * 0.45;
    return {
      x: slot.x + jitterX,
      y: slot.y + jitterY,
      actAr: slot.actAr,
      actEn: slot.actEn
    };
  }

  global.ScheduleSystem = { getScheduleTarget };
})(window);
