(() => {
  "use strict";

  const version = 1;
  const stationIds = ["grill", "pot", "spare"];
  const maxHeat = 1.8;
  const fireGrowth = .045;
  const coolingRate = .006;
  const suppressionPerPress = .34;
  const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
  const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
  const rounded = value => Math.round(value * 1000000) / 1000000;
  const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

  function patienceLimit(ticket) {
    return Number.isFinite(ticket?.patience) && ticket.patience > 0
      ? ticket.patience : ticket?.recipe === "drink" ? 47 : 60;
  }

  function patienceStage(ticket) {
    const ratio = finite(ticket?.time, patienceLimit(ticket)) / patienceLimit(ticket);
    return ratio <= .25 ? "furious" : ratio <= .5 ? "impatient" : "calm";
  }

  function tickPatience(ticket, delta) {
    const previousStage = patienceStage(ticket);
    const elapsed = Math.max(0, finite(delta));
    const eligible = ticket && (ticket.status === "offered" || ticket.status === "active");
    if (!eligible || elapsed === 0) {
      return {changed:false, expired:false, stage:previousStage, previousStage, time:ticket?.time};
    }
    const previous = Math.max(0, finite(ticket.time, patienceLimit(ticket)));
    ticket.time = rounded(Math.max(0, previous - elapsed));
    return {
      changed:ticket.time !== previous,
      expired:previous > 0 && ticket.time === 0,
      stage:patienceStage(ticket), previousStage, time:ticket.time
    };
  }

  function ensureKitchen(state) {
    if (!isRecord(state.kitchenRisk)) state.kitchenRisk = {};
    const risk = state.kitchenRisk;
    for (const station of stationIds) {
      if (!isRecord(risk[station])) risk[station] = {};
      const item = risk[station];
      item.heat = rounded(clamp(finite(item.heat), 0, maxHeat));
      item.fire = item.fire === true || item.heat >= 1;
      if (item.fire) item.heat = Math.max(1, item.heat);
      item.suppression = item.fire
        ? rounded(clamp(finite(item.suppression), 0, 1)) : 0;
    }
    risk.version = version;
    return risk;
  }

  function stationAt(state, station) {
    const risk = ensureKitchen(state);
    return stationIds.includes(station) ? risk[station] : null;
  }

  function mistake(state, station, severity = 1) {
    const item = stationAt(state, station);
    if (!item) return {station, changed:false, ignited:false};
    const before = item.heat;
    const wasFire = item.fire;
    item.heat = rounded(Math.min(maxHeat, item.heat + Math.max(0, finite(severity)) * .38));
    if (item.heat >= 1) item.fire = true;
    return {
      station, changed:item.heat !== before || item.fire !== wasFire,
      heat:item.heat, fire:item.fire, ignited:!wasFire && item.fire
    };
  }

  function tickKitchen(state, delta) {
    const risk = ensureKitchen(state);
    const elapsed = Math.max(0, finite(delta));
    let changed = false;
    for (const station of stationIds) {
      const item = risk[station], before = item.heat;
      item.heat = rounded(item.fire
        ? Math.min(maxHeat, before + fireGrowth * elapsed)
        : Math.max(0, before - coolingRate * elapsed));
      if (item.heat !== before) changed = true;
    }
    return {changed, fires:stationIds.filter(station => risk[station].fire)};
  }

  function extinguish(state, station, amount = 1) {
    const item = stationAt(state, station);
    if (!item) return {station, done:false, changed:false};
    if (!item.fire) return {station, done:false, changed:false, ...item};
    const before = item.suppression;
    item.suppression = rounded(Math.min(1, before + suppressionPerPress * Math.max(0, finite(amount))));
    const done = item.suppression >= 1;
    if (done) {
      item.fire = false;
      item.heat = .2;
      item.suppression = 0;
    }
    return {station, done, changed:done || item.suppression !== before, ...item};
  }

  window.ServicePressure = Object.freeze({
    version, patienceLimit, patienceStage, tickPatience,
    ensureKitchen, mistake, tickKitchen, extinguish
  });
})();
