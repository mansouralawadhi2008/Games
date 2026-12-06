(function (global) {
  'use strict';

  function getGoodPrice(state, cityId, goodId) {
    const good = (global.GAME_DATA.GOODS || []).find((g) => g.id === goodId);
    const city = (global.GAME_DATA.CITIES || []).find((c) => c.id === cityId) || global.GAME_DATA.CITIES[0];
    if (!good || !city) return 20;

    const cityMod = (city.priceMod && city.priceMod[goodId]) || 1.0;
    const stock = (state.marketStock && state.marketStock[cityId] && state.marketStock[cityId][goodId] != null)
      ? state.marketStock[cityId][goodId]
      : 10;

    // Supply & demand modifier: scarce stock raises price, abundant stock lowers price
    const stockFactor = Math.max(0.7, Math.min(1.45, 1 + (10 - stock) * 0.03));
    const weatherFactor = state.weather === 'dust' ? 1.1 : 1.0;
    const commerceDiscount = Math.max(0.82, 1 - (state.skills.commerce || 0) * 0.02);

    return Math.max(5, Math.round(good.base * cityMod * stockFactor * weatherFactor * commerceDiscount));
  }

  function buyGood(state, cityId, goodId) {
    const price = getGoodPrice(state, cityId, goodId);
    const stockMap = state.marketStock[cityId] || (state.marketStock[cityId] = {});
    const avail = stockMap[goodId] != null ? stockMap[goodId] : 10;
    const maxCargo = 12 + (state.caravanLevel - 1) * 10;
    const totalOwned = Object.values(state.inventory || {}).reduce((a, b) => a + b, 0);

    if (avail <= 0) return { ok: false, reason: 'out_of_stock' };
    if (totalOwned >= maxCargo) return { ok: false, reason: 'cargo_full', maxCargo };
    if (state.money < price) return { ok: false, reason: 'no_money', price };

    state.money -= price;
    state.inventory[goodId] = (state.inventory[goodId] || 0) + 1;
    stockMap[goodId] = avail - 1;
    return { ok: true, price };
  }

  function sellGood(state, cityId, goodId) {
    const owned = state.inventory[goodId] || 0;
    if (owned <= 0) return { ok: false, reason: 'none_owned' };
    const basePrice = getGoodPrice(state, cityId, goodId);
    const sellPrice = Math.max(5, Math.round(basePrice * (1 + (state.skills.commerce || 0) * 0.03)));
    state.inventory[goodId] = owned - 1;
    state.money += sellPrice;
    const stockMap = state.marketStock[cityId] || (state.marketStock[cityId] = {});
    stockMap[goodId] = (stockMap[goodId] != null ? stockMap[goodId] : 10) + 1;
    return { ok: true, price: sellPrice };
  }

  function computeEnding(state) {
    const E = global.GAME_DATA.ENDINGS;
    if (state.hp <= 0) return E[11]; // 12: Fallen Defender
    if (state.money >= 1200 && state.reputation >= 50 && state.quranCount >= 6 && state.discoveredPasts.length >= 2) return E[19]; // 20: Golden Ending
    if (state.flags.survived_plot_by_ally && state.money >= 500) return E[4]; // 5: Survivor of Grand Plot
    if (state.flags.fell_to_plot && state.reputation < 0) return E[5]; // 6: Fallen to Betrayal
    if (state.shops >= 3 && state.reputation >= 50) return E[12]; // 13: Patron of Endowments
    if (state.skills.persuasion >= 5 && state.flags.exposed_corruption) return E[13]; // 14: Architect of Peace
    if (state.skills.teaching >= 4 && state.employees >= 3) return E[8]; // 9: Mentor of Generations
    if (state.convertedRival) return E[10]; // 11: Peacemaker of Rivals
    if (state.minReputationSeen < 0 && state.reputation >= 30) return E[17]; // 18: The Redeemed Soul
    if (state.money >= 1000 && state.reputation >= 40) return E[0]; // 1: Honest Merchant Guildmaster
    if (state.skills.combat >= 5 && state.enemiesDefeated >= 15) return E[1]; // 2: Protector of Caravans
    if (state.quranCount >= 6 && state.skills.teaching >= 1) return E[2]; // 3: Scholar & Quran Keeper
    if ((state.skills.blacksmith + state.skills.carpentry) >= 6) return E[3]; // 4: Grand Master Artisan
    if (state.visitedCities.includes('port') && state.skills.commerce >= 4) return E[6]; // 7: Lord of the Ports
    if (state.visitedCities.length >= 4 && state.skills.riding >= 5) return E[7]; // 8: Legendary Nomad Scout
    if (state.money >= 800 && state.reputation < -20) return E[9]; // 10: Outcast Monopolist
    if (state.discoveredPasts.length >= 4) return E[14]; // 15: Seeker of Hidden Pasts
    if (state.mode === 'survival' && state.age >= 60) return E[15]; // 16: Desert Survival Legend
    if (state.caravanLevel >= 4) return E[16]; // 17: Grand Caravan Baron
    return E[18]; // 19: Peaceful Sunset of Life
  }

  global.EconomySystem = {
    getGoodPrice,
    buyGood,
    sellGood,
    computeEnding
  };
})(window);
