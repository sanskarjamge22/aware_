import React, { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface CitySearchBarProps {
  onSelect?: (cityId: string) => void;
  placeholder?: string;
  className?: string;
}

export const CitySearchBar: React.FC<CitySearchBarProps> = ({
  onSelect,
  placeholder = 'Search Indian city or Maharashtra town (e.g., Pune, Mumbai, Lonavala)...',
  className = '',
}) => {
  const { cities, selectedCityId, setSelectedCityId } = useApp();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter(
      (c) => c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q),
    );
  }, [cities, query]);

  const handleChoose = (cityId: string, cityName: string) => {
    setSelectedCityId(cityId);
    setQuery(cityName);
    setOpen(false);
    onSelect?.(cityId);
  };

  return (
    <div className={`relative ${className}`}>
      <label htmlFor="city-search-input" className="sr-only">
        Search Indian city
      </label>
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-cyan-400 absolute left-3.5 pointer-events-none" aria-hidden="true" />
        <input
          id="city-search-input"
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          role="combobox"
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? 'city-search-listbox' : undefined}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 outline-none"
        />
      </div>

      {open && matches.length > 0 && (
        <ul
          id="city-search-listbox"
          role="listbox"
          className="absolute z-40 mt-1.5 w-full max-h-64 overflow-y-auto rounded-xl bg-slate-950/95 border border-cyan-500/30 shadow-2xl divide-y divide-slate-800/60"
        >
          {matches.map((city) => (
            <li key={city.id} role="option" aria-selected={city.id === selectedCityId}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleChoose(city.id, city.name);
                }}
                className="w-full px-4 py-2.5 text-left flex items-center justify-between hover:bg-cyan-500/15 transition-colors"
              >
                <span className="flex items-center gap-2 text-sm font-medium text-slate-100">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  {city.name}
                </span>
                <span className="text-xs text-slate-400">
                  {city.state}
                  {!city.hasDirectStation ? ' • Model + Nearest Station' : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
