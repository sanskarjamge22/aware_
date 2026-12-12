-- AirAware 3D - Initial Seed Data for 21 Required Indian Cities & Reference Stations
-- Migration 003: Idempotent city & station registry

INSERT INTO public.cities (id, name, state, latitude, longitude, is_maharashtra, population_tier, has_direct_station, nearest_station_note) VALUES
  ('mumbai', 'Mumbai', 'Maharashtra', 19.0760, 72.8777, TRUE, 'metro', TRUE, NULL),
  ('pune', 'Pune', 'Maharashtra', 18.5204, 73.8567, TRUE, 'metro', TRUE, NULL),
  ('nashik', 'Nashik', 'Maharashtra', 19.9975, 73.7898, TRUE, 'tier2', TRUE, NULL),
  ('nagpur', 'Nagpur', 'Maharashtra', 21.1458, 79.0882, TRUE, 'metro', TRUE, NULL),
  ('kolhapur', 'Kolhapur', 'Maharashtra', 16.7050, 74.2433, TRUE, 'tier2', TRUE, NULL),
  ('chhatrapati-sambhajinagar', 'Chhatrapati Sambhajinagar', 'Maharashtra', 19.8762, 75.3433, TRUE, 'tier2', TRUE, NULL),
  ('thane', 'Thane', 'Maharashtra', 19.2183, 72.9781, TRUE, 'metro', TRUE, NULL),
  ('navi-mumbai', 'Navi Mumbai', 'Maharashtra', 19.0330, 73.0297, TRUE, 'metro', TRUE, NULL),
  ('solapur', 'Solapur', 'Maharashtra', 17.6599, 75.9064, TRUE, 'tier2', TRUE, NULL),
  ('amravati', 'Amravati', 'Maharashtra', 20.9320, 77.7523, TRUE, 'tier2', TRUE, NULL),
  ('lonavala', 'Lonavala', 'Maharashtra', 18.7557, 73.4091, TRUE, 'town', FALSE, 'No dedicated CPCB CAAQMS station inside Lonavala town; atmospheric model grid + nearest MPCB/CPCB stations in Pimpri-Chinchwad / Navi Mumbai shown with distance.'),
  ('shirur', 'Shirur', 'Maharashtra', 18.8270, 74.3755, TRUE, 'town', FALSE, 'No dedicated CPCB CAAQMS station inside Shirur; atmospheric model grid + nearest Pune / Ahilyanagar stations shown with distance.'),
  ('shikrapur', 'Shikrapur', 'Maharashtra', 18.6934, 74.1325, TRUE, 'town', FALSE, 'No dedicated CPCB CAAQMS station inside Shikrapur; atmospheric model grid + nearest Pune stations (Lohegaon / Hadapsar) shown with distance.'),
  ('bengaluru', 'Bengaluru', 'Karnataka', 12.9716, 77.5946, FALSE, 'metro', TRUE, NULL),
  ('delhi', 'Delhi', 'Delhi', 28.6139, 77.2090, FALSE, 'metro', TRUE, NULL),
  ('hyderabad', 'Hyderabad', 'Telangana', 17.3850, 78.4867, FALSE, 'metro', TRUE, NULL),
  ('chennai', 'Chennai', 'Tamil Nadu', 13.0827, 80.2707, FALSE, 'metro', TRUE, NULL),
  ('kolkata', 'Kolkata', 'West Bengal', 22.5726, 88.3639, FALSE, 'metro', TRUE, NULL),
  ('ahmedabad', 'Ahmedabad', 'Gujarat', 23.0225, 72.5714, FALSE, 'metro', TRUE, NULL),
  ('lucknow', 'Lucknow', 'Uttar Pradesh', 26.8467, 80.9462, FALSE, 'metro', TRUE, NULL),
  ('jaipur', 'Jaipur', 'Rajasthan', 26.9124, 75.7873, FALSE, 'metro', TRUE, NULL)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  state = EXCLUDED.state,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  has_direct_station = EXCLUDED.has_direct_station,
  nearest_station_note = EXCLUDED.nearest_station_note;
