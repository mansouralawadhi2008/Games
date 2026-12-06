(function (global) {
  'use strict';

  const WorldManager = {
    regions: null,
    init() {
      this.regions = global.RegionBuilder.createAllRegions();
      return this.regions;
    },
    getRegion(id) {
      if (!this.regions) this.init();
      return this.regions[id] || this.regions.oasis;
    },
    getCityIdForRegion(regionId) {
      const r = this.getRegion(regionId);
      return r.cityId || 'oasis';
    }
  };

  global.WorldManager = WorldManager;
})(window);
