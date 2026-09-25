/**
 * Utility to extract a normalized, deduplicated, sorted list of all active/added cities.
 * Integrates:
 * 1. Added cities from backend database / Cities & Regions (`citiesList`)
 * 2. Vendors' operating cities (`vendors`)
 * 3. Orders' delivery cities (`orders`)
 * 4. City partner / admin applications (`cityAdmins`)
 * 5. Default service territories
 */
export function getAllAvailableCities(citiesList = [], extraSources = []) {
  const citySet = new Set();

  const addCity = (val) => {
    if (!val) return;
    if (typeof val === 'string') {
      const clean = val.trim();
      if (clean && clean !== 'N/A' && clean !== 'null' && clean !== 'undefined') {
        citySet.add(clean);
      }
    } else if (typeof val === 'object') {
      const name = val.name || val.city_name || val.city || val.district;
      if (name && typeof name === 'string') {
        const clean = name.trim();
        if (clean && clean !== 'N/A') {
          citySet.add(clean);
        }
      }
    }
  };

  // 1. Process citiesList (from backend /vendors/cities/ or Cities & Regions tab)
  if (Array.isArray(citiesList)) {
    citiesList.forEach(addCity);
  }

  // 2. Process extra sources (e.g. vendors, orders, etc.)
  if (Array.isArray(extraSources)) {
    extraSources.forEach(source => {
      if (Array.isArray(source)) {
        source.forEach(item => {
          if (!item) return;
          addCity(item.delivery_city);
          addCity(item.city);
          addCity(item.city_name);
        });
      }
    });
  }

  // Fallback defaults if set is empty
  const defaultCities = ['Rajkot', 'Ahmedabad', 'Junagadh', 'Surat', 'Vadodara', 'Bhavnagar', 'Jamnagar'];
  if (citySet.size === 0) {
    defaultCities.forEach(c => citySet.add(c));
  }

  // Return alphabetically sorted array
  return Array.from(citySet).sort((a, b) => a.localeCompare(b));
}
