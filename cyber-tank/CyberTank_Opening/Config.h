#pragma once
#include <stdint.h>

// Copied from the existing sketch_dec6a display / touch sketch.
namespace Config {
constexpr int8_t SCK = 12;
constexpr int8_t MOSI = 11;
constexpr int8_t CS = 9;
constexpr int8_t DC = 10;
constexpr int8_t RST = 13;
constexpr int8_t BACKLIGHT = -1; // leave -1 if directly powered
constexpr int8_t TOUCH = 6;
constexpr bool TOUCH_ACTIVE_HIGH = true;
constexpr bool TOUCH_DIAGNOSTICS = true; // temporary on-screen input diagnosis
constexpr bool BACKLIGHT_ACTIVE_HIGH = true;
constexpr uint16_t PANEL_WIDTH = 240;
constexpr uint16_t PANEL_HEIGHT = 320;
constexpr uint8_t ROTATION = 1; // landscape 320 x 240; adjust to your prism
constexpr bool MIRROR_X = false; // reflection compensation, including text
constexpr bool SHANGHAI = true; // prototype location; no automatic geolocation
constexpr uint32_t DOUBLE_TAP_MS = 650;
constexpr uint32_t DEBOUNCE_MS = 25;
constexpr uint32_t HOLD_MS = 3000;
constexpr uint32_t INTRO_MS = 3200;
constexpr uint32_t TRANSITION_MS = 450;
constexpr uint32_t WATER_ENTRY_MS = 4800;
constexpr uint16_t WATER_SURFACE_COLOR = 0x126F; // muted blue-green
constexpr uint16_t WATER_DEPTH_COLOR = 0x0826;   // deep blue
constexpr uint16_t GRASS_COLOR = 0x22C8;
constexpr uint16_t GRASS_HIGHLIGHT_COLOR = 0x4C4C;
constexpr uint16_t BUBBLE_COLOR = 0x9F5D;
constexpr uint8_t BUBBLE_COUNT = 8;
constexpr float BUBBLE_SPEED = 7.0f; // pixels per second
constexpr float GRASS_SWAY = 2.5f;   // tip movement in pixels
constexpr uint32_t FRAME_MS = 33;
}
