# Damascus International Airport (Damascus, Syria)

> The sunlit Arrivals Hall of Damascus International Airport (DAM · مطار دمشق الدولي): soaring glass curtain wall overlooking a parked airliner on the tarmac and distant Mount Qasioun, a warm bilingual *"Welcome to Damascus · أهلاً بكم في دمشق"* arch, ceremonial Syrian flags (green–white–black with three red stars) on brass poles flanking the arrival corridor, animated baggage-claim carousel with rolling suitcases, glowing arrivals flight board, potted date palms, brass-accented Damascene geometric terrazzo flooring, and sliding exit doors at the reverse end.

## Using it

```js
const DA = LOCATIONS.damascus_airport;
// Daytime arrivals hall (default):
DA.back(P, t, { splitZ });
// characters nearer than splitZ
DA.front(P, t, { splitZ });

// Warm sunset arrivals:
DA.back(P, t, { splitZ, sunset: 1 });
DA.front(P, t, { splitZ, sunset: 1 });
```

| Option | What it does |
|---|---|
| `splitZ` / `toZ` | as in every set: `back` draws what's farther than `splitZ`, `front` what's nearer (down to `toZ`) |
| `sunset` | `0..1`, shifts the tarmac sky and terminal lighting from crisp morning daylight (`0`, default) to golden Damascus sunset (`1`) |

## Layout (world units; a person is about 170 tall)

| Feature | Where |
|---|---|
| Terrazzo arrivals hall floor | X ±680, Z −520..1400, ground Y 0 |
| Side walls & glass bays | X ±680, height 420 (vault crown Y 540) |
| Tarmac glass facade (+Z) | plane at Z 1400 |
| Arrivals exit doors (−Z) | plane at Z −520 |
| Baggage claim carousel (Belt 2) | left side X −540..−240, Z 260..760 |
| Flight board & Welcome Desk | right wall X +680, Z 300..900 |
| Welcome arch & hanging signs | Z 520, Z 920 |

## Spots

| Spot | (X, Y, Z) |
|---|---|
| Arrivals centre (`damascusAirport.MARK`) | (0, 0, 420) |
| By Baggage Claim | (−140, 0, 480) |
| Welcome Meeting Spot | (110, 0, 460) |
| By the Flight Board | (340, 0, 560) |
| Tarmac Viewing Window | (0, 0, 1080) |
| Terminal Exit | (0, 0, −220) |

## Variants

Registered in `LOCATIONS.damascus_airport.variants`: `Sunny Arrival` (`sunset: 0`, default) and `Golden Sunset` (`sunset: 1`).

## Cameras

`Wide · Arrivals Hall & Tarmac`, `Close · Baggage Claim & Welcome`, `Wide · Tarmac Window`, and `Reverse · Arrivals Exit` (`dir: -1`).
