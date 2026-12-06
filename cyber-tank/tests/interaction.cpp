#include "../CyberTank_Opening/Interaction.h"

constexpr Gesture tick(TouchGestures& g, bool touched, uint32_t now) {
  return g.update(touched, now, 25, 350, 3000);
}
constexpr bool singleTap() {
  TouchGestures g; g.begin(false, 0);
  tick(g,true,10); tick(g,true,35); tick(g,false,100); tick(g,false,125);
  return tick(g,false,475)==Gesture::None && tick(g,false,476)==Gesture::Single && tick(g,false,900)==Gesture::None;
}
constexpr bool doubleTap() {
  TouchGestures g; g.begin(false, 0);
  tick(g,true,10); tick(g,true,35); tick(g,false,100); tick(g,false,125);
  tick(g,true,230); tick(g,true,255); tick(g,false,300);
  return tick(g,false,325)==Gesture::Double && tick(g,false,1000)==Gesture::None;
}
constexpr bool hold() {
  TouchGestures g; g.begin(false,0);
  tick(g,true,10); tick(g,true,35);
  if(tick(g,true,3035)!=Gesture::Hold || tick(g,true,4000)!=Gesture::None) return false;
  tick(g,false,4010); tick(g,false,4035);
  return tick(g,false,5000)==Gesture::None;
}
constexpr bool bootContact() {
  TouchGestures g; g.begin(true,0);
  if(tick(g,true,4000)!=Gesture::None) return false;
  tick(g,false,4010); tick(g,false,4035);
  return tick(g,false,5000)==Gesture::None;
}
constexpr bool bounce() {
  TouchGestures g; g.begin(false,0);
  tick(g,true,10); tick(g,false,20);
  return tick(g,false,1000)==Gesture::None;
}
constexpr bool rollover() {
  TouchGestures g; g.begin(false,0xFFFFFF00u);
  tick(g,true,0xFFFFFF10u); tick(g,true,0xFFFFFF29u);
  tick(g,false,0xFFFFFF40u); tick(g,false,0xFFFFFF59u);
  return tick(g,false,0x000000C0u)==Gesture::Single;
}
constexpr bool secondHeld() {
  TouchGestures g; g.begin(false,0);
  tick(g,true,10); tick(g,true,35); tick(g,false,100); tick(g,false,125);
  tick(g,true,230); tick(g,true,255);
  if(tick(g,true,600)!=Gesture::None) return false;
  return tick(g,true,3255)==Gesture::Hold;
}
static_assert(singleTap(), "single tap fires once after double-tap window");
static_assert(doubleTap(), "double tap selects without single");
static_assert(hold(), "hold fires once and suppresses release click");
static_assert(bootContact(), "held contact during startup is ignored");
static_assert(bounce(), "brief input bounce is ignored");
static_assert(rollover(), "millis rollover works");
static_assert(secondHeld(), "second held touch does not leak a single");

// Two 70ms taps can disappear entirely in an 80ms rendering-bound poll.
// The new independent 5ms sampler must still produce exactly one Double.
constexpr int countDoubleWithPolling(uint32_t interval) {
  TouchGestures g; g.begin(false, 0);
  int doubles = 0;
  for (uint32_t now = 0; now <= 800; now += interval) {
    bool active = (now >= 85 && now < 155) || (now >= 245 && now < 315);
    if (tick(g, active, now) == Gesture::Double) ++doubles;
  }
  return doubles;
}
static_assert(countDoubleWithPolling(80) == 0, "reproduce missed taps during slow redraws");
static_assert(countDoubleWithPolling(5) == 1, "independent sampling captures the double tap");

constexpr bool slowerDoubleTap() {
  TouchGestures g; g.begin(false, 0);
  int doubles = 0, singles = 0;
  for (uint32_t now = 0; now <= 1400; now += 5) {
    bool active = (now >= 50 && now < 150) || (now >= 600 && now < 700);
    Gesture event = g.update(active, now, 25, 650, 3000);
    if (event == Gesture::Double) ++doubles;
    if (event == Gesture::Single) ++singles;
  }
  return doubles == 1 && singles == 0;
}
static_assert(slowerDoubleTap(), "two deliberate taps confirm without changing fish");
