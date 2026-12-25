-- ============================================================================
-- Traveo Supabase Seed Script (Idempotent)
-- Run in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Locations
INSERT INTO locations (id, city, country) VALUES
  ('loc_bali', 'Bali', 'Indonesia'),
  ('loc_ubud', 'Ubud', 'Indonesia'),
  ('loc_lombok', 'Lombok', 'Indonesia'),
  ('loc_tokyo', 'Tokyo', 'Japan'),
  ('loc_paris', 'Paris', 'France'),
  ('loc_krakow', 'Kraków', 'Poland')
ON CONFLICT (id) DO NOTHING;

-- 2. Amenities
INSERT INTO amenities (id, name, icon_name) VALUES
  ('am_wifi', 'Free Wi-Fi', 'wifi'),
  ('am_tv', '65" HDTV', 'tv'),
  ('am_washer', 'Washing Machine', 'washing_machine'),
  ('am_jacuzzi', 'Private Jacuzzi', 'bath'),
  ('am_pool', 'Private Pool', 'pool'),
  ('am_spa', 'Spa & Wellness', 'spa'),
  ('am_ocean', 'Ocean View', 'ocean'),
  ('am_breakfast', 'Breakfast Included', 'dining')
ON CONFLICT (id) DO NOTHING;

-- 3. Properties (Stays, Flights, Rentals, Tours)
INSERT INTO properties (
  id, name, type, category, description, address, phone,
  price_per_night, rating, bedrooms, bathrooms, max_guests, is_trending, location_id
) VALUES
  (
    'prop_mulia', 'The Mulia', 'Resort', 'stays',
    'Set along the pristine shores of Nusa Dua, The Mulia offers sweeping oceanfront suites, infinity pools, and world-class dining. Wake up to uninterrupted views of the Indian Ocean and unwind at the award-winning spa.',
    'Jl. Raya Nusa Dua Selatan, Bali', '+623613017777',
    420, 4.7, 2, 2, 4, true, 'loc_bali'
  ),
  (
    'prop_kayumanis', 'Kayumanis Jimbaran Estate', 'Villa', 'stays',
    'This secluded eco-resort is tucked away in the very heart of Ubud’s lush tropical rainforests, far from the roar of motorbikes on the main streets. Each villa has its own private pool, open-air living area and garden, so you can unwind in total privacy while staying minutes away from cafés, rice terraces and art markets.',
    'Jl. Yoga Perkanthi, Jimbaran, Bali', '+62361705777',
    340, 4.9, 3, 2, 4, true, 'loc_bali'
  ),
  (
    'prop_alila', 'Alila Seminyak', 'Resort', 'stays',
    'Contemporary beachfront luxury in vibrant Seminyak with lush vertical gardens, multiple ocean-facing pools, and sunset cocktails just steps from the waves.',
    'Jl. Taman Ganesha No. 9, Seminyak', '+623613021888',
    520, 5.0, 2, 2, 4, true, 'loc_bali'
  ),
  (
    'prop_capella_ubud', 'Capella Ubud Rainforest Camp', 'Villa', 'stays',
    'Architect-designed tented sanctuaries suspended above the Keliki valley rainforest canopy, complete with saltwater plunge pools and private butler service.',
    'Jl. RY Dalem, Keliki, Ubud', '+623612091888',
    610, 4.9, 1, 1, 2, false, 'loc_ubud'
  ),
  (
    'prop_garuda_flight', 'Bali Direct Business Class', 'Flight', 'flights',
    'Non-stop lie-flat business class fare to Ngurah Rai International Airport with lounge access, priority boarding, and 40kg baggage allowance.',
    'DPS Ngurah Rai Terminal, Bali', '+622123519999',
    780, 4.8, 1, 1, 2, true, 'loc_bali'
  ),
  (
    'prop_tokyo_flight', 'Tokyo Haneda Express Flight', 'Flight', 'flights',
    'Direct overnight flight to Tokyo Haneda with ergonomic cabin seating, curated Japanese dining, and high-speed onboard Wi-Fi.',
    'HND Haneda Airport, Tokyo', '+81357578111',
    640, 4.6, 1, 1, 4, false, 'loc_tokyo'
  ),
  (
    'prop_vespa_rental', 'Bali Coastal Vespa & SUV', 'Rental', 'rentals',
    'Explore Canggu, Uluwatu, and Ubud at your own pace with a freshly serviced Vespa Primavera or compact hybrid SUV delivered straight to your villa.',
    'Canggu Beach Hub, Bali', '+628123456789',
    45, 4.8, 1, 1, 4, true, 'loc_bali'
  ),
  (
    'prop_lombok_catamaran', 'Gili Private Catamaran Charter', 'Rental', 'rentals',
    'Full-day private sailing charter around Gili Trawangan, Meno, and Air with snorkeling gear, paddleboards, and onboard lunch.',
    'Teluk Nara Harbor, Lombok', '+623706198888',
    290, 4.9, 2, 1, 6, false, 'loc_lombok'
  ),
  (
    'prop_nusa_penida_tour', 'Nusa Penida Sunrise & Reef Tour', 'Tour', 'tours',
    'Guided sunrise speedboat excursion to Kelingking Cliff, Angel’s Billabong, and Manta Point with an experienced marine guide and underwater photos.',
    'Sanur Harbour Pier, Bali', '+62361288900',
    115, 4.9, 1, 1, 8, true, 'loc_bali'
  ),
  (
    'prop_paris_seine_tour', 'Louvre & Seine Twilight Walk', 'Tour', 'tours',
    'Skip-the-line evening art walk through the Louvre followed by a private Seine river tasting cruise past illuminated Parisian landmarks.',
    'Rue de Rivoli, Paris', '+33140205050',
    165, 4.8, 1, 1, 6, true, 'loc_paris'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Property Galleries
INSERT INTO property_galleries (id, property_id, image_url, is_primary) VALUES
  ('gal_mulia_1', 'prop_mulia', 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=1200&q=80', true),
  ('gal_mulia_2', 'prop_mulia', 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200&q=80', false),
  ('gal_mulia_3', 'prop_mulia', 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&q=80', false),
  ('gal_kayu_1', 'prop_kayumanis', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80', true),
  ('gal_kayu_2', 'prop_kayumanis', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=80', false),
  ('gal_kayu_3', 'prop_kayumanis', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&q=80', false),
  ('gal_kayu_4', 'prop_kayumanis', 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1200&q=80', false),
  ('gal_alila_1', 'prop_alila', 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1200&q=80', true),
  ('gal_alila_2', 'prop_alila', 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1200&q=80', false),
  ('gal_capella_1', 'prop_capella_ubud', 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=1200&q=80', true),
  ('gal_capella_2', 'prop_capella_ubud', 'https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=1200&q=80', false),
  ('gal_flight_1', 'prop_garuda_flight', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1200&q=80', true),
  ('gal_flight_2', 'prop_garuda_flight', 'https://images.unsplash.com/photo-1540339832862-474599807836?w=1200&q=80', false),
  ('gal_tokyo_1', 'prop_tokyo_flight', 'https://images.unsplash.com/photo-1503899036084-c55cdd92a41f?w=1200&q=80', true),
  ('gal_vespa_1', 'prop_vespa_rental', 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=1200&q=80', true),
  ('gal_vespa_2', 'prop_vespa_rental', 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=1200&q=80', false),
  ('gal_catamaran_1', 'prop_lombok_catamaran', 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80', true),
  ('gal_penida_1', 'prop_nusa_penida_tour', 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=1200&q=80', true),
  ('gal_penida_2', 'prop_nusa_penida_tour', 'https://images.unsplash.com/photo-1573790387438-4da905039392?w=1200&q=80', false),
  ('gal_paris_1', 'prop_paris_seine_tour', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80', true)
ON CONFLICT (id) DO NOTHING;

-- 5. Property Amenities
INSERT INTO property_amenities (property_id, amenity_id) VALUES
  ('prop_mulia', 'am_wifi'),
  ('prop_mulia', 'am_pool'),
  ('prop_mulia', 'am_spa'),
  ('prop_mulia', 'am_ocean'),
  ('prop_kayumanis', 'am_wifi'),
  ('prop_kayumanis', 'am_tv'),
  ('prop_kayumanis', 'am_washer'),
  ('prop_kayumanis', 'am_jacuzzi'),
  ('prop_alila', 'am_wifi'),
  ('prop_alila', 'am_pool'),
  ('prop_alila', 'am_ocean'),
  ('prop_alila', 'am_breakfast'),
  ('prop_capella_ubud', 'am_wifi'),
  ('prop_capella_ubud', 'am_pool'),
  ('prop_capella_ubud', 'am_breakfast'),
  ('prop_garuda_flight', 'am_wifi'),
  ('prop_garuda_flight', 'am_breakfast'),
  ('prop_tokyo_flight', 'am_wifi'),
  ('prop_vespa_rental', 'am_wifi'),
  ('prop_lombok_catamaran', 'am_ocean'),
  ('prop_nusa_penida_tour', 'am_ocean'),
  ('prop_paris_seine_tour', 'am_breakfast')
ON CONFLICT DO NOTHING;

-- 6. Sample Trips, Events & Expenses for the latest user (if any user exists)
DO $$
DECLARE
  v_user_id varchar;
BEGIN
  SELECT id INTO v_user_id FROM users ORDER BY created_at DESC LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    INSERT INTO trips (id, name, start_date, end_date, cover_image_url, total_budget, status) VALUES
      ('trip_poland_seed', 'Poland Road Trip', '2026-09-12', '2026-09-19', 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?w=1200&q=80', 2000, 'active'),
      ('trip_bali_seed', 'Bali Escape', '2026-10-02', '2026-10-14', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80', 3200, 'upcoming')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO trip_members (trip_id, user_id, role) VALUES
      ('trip_poland_seed', v_user_id, 'owner'),
      ('trip_bali_seed', v_user_id, 'owner')
    ON CONFLICT DO NOTHING;

    INSERT INTO trip_destinations (id, trip_id, location_id, "order", nights) VALUES
      ('dest_poland_1', 'trip_poland_seed', 'loc_krakow', 1, 7),
      ('dest_bali_1', 'trip_bali_seed', 'loc_ubud', 1, 12)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO trip_events (id, trip_id, type, title, start_time, end_time, paid_by, cost, details) VALUES
      (
        'ev_poland_train', 'trip_poland_seed', 'transport', 'Poznań → Kraków',
        '2026-09-12T15:10:00Z', '2026-09-12T18:40:00Z', v_user_id, 48,
        '{"mode":"train","subtitle":"On the way now · IC 3812","arrivalTime":"18:40","progress":0.6,"leftLabel":"Platform","leftValue":"4 · Car 7","rightLabel":"Next stop","rightValue":"Katowice","duration":"3h 30m","tags":["$48","IC 3812"]}'::jsonb
      ),
      (
        'ev_poland_hotel', 'trip_poland_seed', 'stay', 'Hotel Stary',
        '2026-09-12T14:00:00Z', '2026-09-14T11:00:00Z', v_user_id, 396,
        '{"subtitle":"Check-in from 14:00 · Szczepańska 5","duration":"2 nights","tags":["Confirmed","$396"]}'::jsonb
      )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO expenses (id, trip_id, title, amount, currency, category, paid_by, date) VALUES
      ('exp_poland_stay', 'trip_poland_seed', 'Hotel Stary (2 nights)', 396, 'USD', 'stay', v_user_id, '2026-09-12'),
      ('exp_poland_train', 'trip_poland_seed', 'IC 3812 Train Ticket', 48, 'USD', 'transport', v_user_id, '2026-09-12'),
      ('exp_poland_dinner', 'trip_poland_seed', 'Dinner at Szara Gęś', 84, 'USD', 'food', v_user_id, '2026-09-12')
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;
