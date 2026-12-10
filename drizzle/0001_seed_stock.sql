-- Opening stock: one of each saree in the catalogue, two of them already sold.
-- The nightly restock (restockDemo) returns the shop to this state.
INSERT INTO "stock" ("slug", "quantity") VALUES
  ('kanjivaram-vermilion-temple', 1),
  ('kanjivaram-peacock-green-checks', 1),
  ('banarasi-midnight-butis', 1),
  ('banarasi-rose-paisley', 1),
  ('chanderi-mint-gold-butis', 1),
  ('chanderi-ivory-stripes', 1),
  ('jamdani-white-floral', 1),
  ('jamdani-charcoal-red', 1),
  ('pochampally-indigo-ikat', 1),
  ('pochampally-mustard-ikat-cotton', 1),
  ('paithani-purple-peacock', 0),
  ('maheshwari-rust-border', 1),
  ('kota-doria-lemon-checks', 0),
  ('sambalpuri-maroon-bandha', 1),
  ('kasavu-gold-classic', 1),
  ('kasavu-gold-green-stripe', 1),
  ('mangalagiri-teal-nizam', 1),
  ('mangalagiri-brick-checks', 1),
  ('gadwal-saffron-silk-border', 1),
  ('gadwal-ink-butis', 1)
ON CONFLICT ("slug") DO NOTHING;
