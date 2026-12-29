# Flight and controls (2026-12-28)
- **Easy first:** Steady flying is on by default: the stick asks for a bank and a climb, and letting go flies level. Off in the pause menu gives loops and rolls.
- **Stick down climbs**, as in a real plane; the pause menu flips it.
- **Physics are simple on purpose:** speed, thrust, drag, stall and a path that follows the nose (`src/sim/flight.js`), not a wing model.
- **A crash costs time, not progress:** you restart on the runway and keep your rings.
- **Objects live in 3D_engine**, physics and course here. Heading 0 looks along +z and grows to the right, so right is -x.
