#pragma once
#include <stdint.h>

enum class Gesture : uint8_t { None, Single, Double, Hold };

// No Arduino dependency: monotonic, rollover-safe time arithmetic.
class TouchGestures {
 public:
  constexpr void begin(bool touched, uint32_t now) {
    raw_ = stable_ = touched;
    changed_ = pressed_ = now;
    armed_ = !touched; // a finger held at boot must first be released
    pending_ = held_ = second_ = false;
  }
  constexpr Gesture update(bool touched, uint32_t now, uint32_t debounce,
                 uint32_t doubleMs, uint32_t holdMs) {
    if (touched != raw_) { raw_ = touched; changed_ = now; }
    Gesture result = Gesture::None;
    if (stable_ != raw_ && uint32_t(now - changed_) >= debounce) {
      stable_ = raw_;
      if (stable_) {
        pressed_ = now;
        held_ = false;
        second_ = armed_ && pending_ && uint32_t(now - released_) <= doubleMs;
        if (pending_ && !second_) { pending_ = false; result = Gesture::Single; }
      } else if (!armed_) {
        armed_ = true;
      } else if (!held_) {
        if (second_) { pending_ = false; result = Gesture::Double; }
        else { pending_ = true; released_ = now; }
        second_ = false;
      }
    }
    if (armed_ && stable_ && !held_ && uint32_t(now - pressed_) >= holdMs) {
      pending_ = second_ = false;
      held_ = true;
      return Gesture::Hold;
    }
    // Raw press also suspends expiry while the second contact is debouncing.
    if (pending_ && !stable_ && !raw_ && uint32_t(now - released_) > doubleMs) {
      pending_ = false;
      return Gesture::Single;
    }
    return result;
  }
 private:
  bool raw_ = false, stable_ = false, armed_ = false;
  bool pending_ = false, held_ = false, second_ = false;
  uint32_t changed_ = 0, pressed_ = 0, released_ = 0;
};
