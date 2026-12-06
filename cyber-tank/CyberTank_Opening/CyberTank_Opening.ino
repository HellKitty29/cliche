#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7789.h>
#include <Preferences.h>
#include <math.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include <freertos/queue.h>
#include "Config.h"
#include "Interaction.h"
#include "Assets.h"

// Uses the Adafruit libraries already installed in your Arduino sketchbook.
Adafruit_ST7789 display(&SPI, Config::CS, Config::DC, Config::RST);
GFXcanvas16* canvas = nullptr;
Preferences storage;
TouchGestures touch;
struct TouchEvent { Gesture gesture; uint32_t epoch; };
QueueHandle_t touchEvents = nullptr;
portMUX_TYPE touchLock = portMUX_INITIALIZER_UNLOCKED;
uint32_t touchEpoch = 0;
Gesture lastGesture = Gesture::None;

enum class Stage : uint8_t { Intro, Choosing, Confirming, Living };
enum FishId : uint8_t { Red, Black, Clown, Shanghai, Hidden, FishCount };
struct FishInfo { const PixelAsset* art; const char* name; const char* tag; };
const FishInfo fish[] = {
  {&RedFish, "RED GOLDFISH", "RIVER COMPANION"},
  {&BlackFish, "BLACK GOLDFISH", "RIVER COMPANION"},
  {&ClownFish, "CLOWNFISH", "OCEAN GUEST"},
  {&Saury, "YANGTZE KNIFE FISH", "SHANGHAI / YANGTZE"},
  {&Lobster, "LOBSTER", "HIDDEN ENCOUNTER"}
};
Stage stage = Stage::Intro;
uint8_t current = Config::SHANGHAI ? Shanghai : Red;
uint8_t previous = current;
bool transitioning = false, ready = false, storageReady = false;
uint32_t stageAt = 0, transitionAt = 0, lastFrame = 0;
uint32_t waterAt = 0;
int16_t screenW = 0, screenH = 0;

bool allowed(uint8_t id) {
  // Hidden species never belongs to the ordinary browsing or startup pool.
  return id < FishCount && id != Hidden && (id != Shanghai || Config::SHANGHAI);
}

uint16_t dim(uint16_t color, float amount) {
  if (amount < 0) amount = 0;
  if (amount > 1) amount = 1;
  return (uint16_t(((color >> 11) & 31) * amount) << 11) |
         (uint16_t(((color >> 5) & 63) * amount) << 5) |
         uint16_t((color & 31) * amount);
}

void caption(const char* value, int16_t y, uint16_t color) {
  canvas->setTextSize(1);
  canvas->setTextColor(color);
  canvas->setCursor((screenW - int(strlen(value)) * 6) / 2, y);
  canvas->print(value);
}

void drawAsset(const PixelAsset& asset, int16_t cx, int16_t cy, float scale, float alpha, bool mirrored) {
  const int width = int(asset.width * scale);
  const int height = int(asset.height * scale);
  if (width < 1 || height < 1) return;
  const int left = cx - width / 2, top = cy - height / 2;
  // Destination sampling keeps fractional scaling solid and pixel-sharp.
  for (int y = 0; y < height; ++y) {
    const int sy = y * asset.height / height;
    for (int x = 0; x < width; ++x) {
      int sx = x * asset.width / width;
      if (mirrored) sx = asset.width - 1 - sx;
      uint16_t color = pgm_read_word(asset.pixels + sy * asset.width + sx);
      if (color) canvas->drawPixel(left + x, top + y, dim(color, alpha));
    }
  }
}

void drawFish(uint8_t id, int16_t x, int16_t y, float alpha) {
  const PixelAsset& art = *fish[id].art;
  int scale = id == Shanghai ? 2 : 3;
  while (scale > 1 && (art.width * scale > screenW - 32 || art.height * scale > screenH - 100)) --scale;
  drawAsset(art, x, y, scale, alpha, false);
}

void resetTouch(uint32_t now) {
  portENTER_CRITICAL(&touchLock);
  ++touchEpoch;
  touch.begin(digitalRead(Config::TOUCH) == (Config::TOUCH_ACTIVE_HIGH ? HIGH : LOW), now);
  portEXIT_CRITICAL(&touchLock);
}

void sampleTouch(void* unused) {
  (void)unused;
  for (;;) {
    TouchEvent event;
    // Keep touch timing independent of slow full-screen SPI transfers.
    portENTER_CRITICAL(&touchLock);
    event.epoch = touchEpoch;
    event.gesture = touch.update(
      digitalRead(Config::TOUCH) == (Config::TOUCH_ACTIVE_HIGH ? HIGH : LOW), millis(),
      Config::DEBOUNCE_MS, Config::DOUBLE_TAP_MS, Config::HOLD_MS);
    portEXIT_CRITICAL(&touchLock);
    if (event.gesture != Gesture::None) xQueueSend(touchEvents, &event, 0);
    vTaskDelay(pdMS_TO_TICKS(5));
  }
}

void setStage(Stage next, uint32_t now) {
  stage = next;
  stageAt = now;
  if (next == Stage::Confirming) waterAt = now;
  Serial.printf("Stage: %u\n", unsigned(next)); // 0 intro, 1 choosing, 2 entering, 3 living
  resetTouch(now); // discard intro/confirmation touches and any held contact
}

void startTransition(uint8_t next, uint32_t now) {
  previous = current;
  current = next;
  transitionAt = now;
  transitioning = true;
}

void handleGesture(Gesture gesture, uint32_t now) {
  if (stage != Stage::Choosing) return;
  if (gesture == Gesture::Single) {
    if (transitioning) return;
    uint8_t next = current;
    do { next = (next + 1) % FishCount; } while (!allowed(next));
    startTransition(next, now);
  } else if (gesture == Gesture::Double) {
    transitioning = false;
    setStage(Stage::Confirming, now);
    if (storageReady) storage.putUChar("fish", current);
    Serial.printf("Selected fish: %u (%s)\n", current, fish[current].name);
  } else if (gesture == Gesture::Hold) {
    startTransition(Hidden, now);
  }
}

void renderIntro(uint32_t now) {
  const uint32_t elapsed = now - stageAt;
  const float p = float(elapsed) / Config::INTRO_MS;
  float fade = p < 0.25f ? p / 0.25f : (p > 0.7f ? (1.0f - p) / 0.3f : 1.0f);
  // Gentle flickering apparition on a fully black background.
  float shimmer = 0.82f + 0.18f * sinf(elapsed * 0.018f);
  int scale = screenW >= 300 ? 3 : 2;
  drawAsset(Wave, screenW / 2, screenH / 2 + int(3 * sinf(elapsed * 0.004f)), scale, fade * shimmer, false);
}

void renderChoosing(uint32_t now) {
  caption("52Hz / CHOOSE YOUR COMPANION", 18, 0x8C71);
  caption(Config::SHANGHAI ? "SHANGHAI / YANGTZE BASIN" : "OPEN WATERS", 36, 0x3CB7);
  if (Config::TOUCH_DIAGNOSTICS) {
    const char* names[] = {"NONE", "SINGLE", "DOUBLE", "HOLD"};
    char status[40];
    snprintf(status, sizeof(status), "GPIO6=%d LAST=%s", digitalRead(Config::TOUCH), names[unsigned(lastGesture)]);
    caption(status, 53, 0xAD55);
  }
  int16_t cy = screenH / 2 - 5 + int(3 * sinf(now * 0.002f));
  if (transitioning) {
    float t = float(uint32_t(now - transitionAt)) / Config::TRANSITION_MS;
    if (t >= 1.0f) {
      transitioning = false;
      // Preserve a double tap that started while the fish was sliding in.
      drawFish(current, screenW / 2, cy, 1);
    } else {
      float eased = t * t * (3 - 2 * t);
      drawFish(previous, screenW / 2 - int(eased * screenW), cy, 1 - t);
      drawFish(current, screenW / 2 + int((1 - eased) * screenW), cy, t);
    }
  } else {
    float appear = fminf(1.0f, float(uint32_t(now - stageAt)) / 600);
    drawFish(current, screenW / 2, cy, appear);
  }
  caption(fish[current].name, screenH - 70, 0xEF7D);
  caption(fish[current].tag, screenH - 55, current == Hidden ? 0xFBCA : 0x3CB7);
  int count = 0, position = 0;
  for (uint8_t i = 0; i < FishCount; ++i) if (allowed(i)) { if (i == current) position = count; ++count; }
  for (int i = 0; current != Hidden && i < count; ++i) {
    canvas->fillCircle(screenW / 2 - (count - 1) * 6 + i * 12, screenH - 35, 2, i == position ? 0x7FFF : 0x3186);
  }
  caption("TAP: NEXT   DOUBLE TAP: SELECT", screenH - 18, 0x8410);
}

uint16_t blendColor(uint16_t a, uint16_t b, float t) {
  int r = int(((a >> 11) & 31) * (1 - t) + ((b >> 11) & 31) * t);
  int g = int(((a >> 5) & 63) * (1 - t) + ((b >> 5) & 63) * t);
  int blue = int((a & 31) * (1 - t) + (b & 31) * t);
  return (r << 11) | (g << 5) | blue;
}

void drawWaterGrass(float seconds, float entry) {
  const int floorY = screenH - 9;
  // Clumps stay along the edges, leaving open water in the middle.
  for (int side = 0; side < 2; ++side) {
    const int direction = side == 0 ? 1 : -1;
    const int anchor = side == 0 ? 17 : screenW - 18;
    for (int stem = 0; stem < 4; ++stem) {
      int rootX = anchor + direction * stem * 7;
      int height = (stem == 0 ? 76 : stem == 1 ? 52 : stem == 2 ? 38 : 26) * screenH / 240;
      float phase = seconds * 0.65f + stem * 0.9f + side * 1.7f;
      for (int up = 0; up < height; up += 2) {
        float t = float(up) / height;
        float bend = direction * (stem % 2 == 0 ? -5.0f : 11.0f) * t * t;
        float sway = Config::GRASS_SWAY * sinf(phase + t * 1.5f) * t * t;
        int x = rootX + int(bend + sway);
        uint16_t color = blendColor(Config::GRASS_COLOR, Config::GRASS_HIGHLIGHT_COLOR, t * 0.7f);
        canvas->fillRect(x, floorY - up, 2, 2, dim(color, entry));
        // A few narrow branching leaves rather than a dense wall of plants.
        if (up == (height / 4 / 2) * 2 || up == (height / 2 / 2) * 2) {
          int leafDirection = up < height / 3 ? -direction : direction;
          for (int leaf = 0; leaf < 8; leaf += 2) {
            canvas->fillRect(x + leafDirection * leaf, floorY - up - leaf, 2, 2,
              dim(Config::GRASS_COLOR, entry * 0.85f));
          }
        }
      }
    }
    // Sparse sand and pebbles under each clump; no solid tank border.
    for (int i = 0; i < 11; ++i) {
      int x = (side == 0 ? 5 : screenW - 75) + (i * 23) % 70;
      int y = screenH - 4 - (i * 7) % 9;
      canvas->fillRect(x, y, i % 4 == 0 ? 4 : 2, i % 3 == 0 ? 2 : 1,
        dim(i % 2 ? 0x6B6B : 0x8C2D, entry * 0.7f));
    }
  }
}

void drawWaterBubbles(float seconds, float entry) {
  const int top = 42, bottom = screenH - 18;
  const int range = bottom - top;
  if (range <= 0) return;
  for (int i = 0; i < Config::BUBBLE_COUNT; ++i) {
    float speed = Config::BUBBLE_SPEED * (0.8f + (i % 3) * 0.15f);
    float distance = fmodf(seconds * speed + float(i * range) / Config::BUBBLE_COUNT, range);
    int y = bottom - int(distance);
    int sideX = (i % 2 == 0) ? 27 + (i % 3) * 7 : screenW - 28 - (i % 3) * 7;
    int x = sideX + int(2.5f * sinf(seconds * 0.8f + i * 1.9f));
    int radius = i % 3 == 0 ? 2 : 1;
    // Fade at the surface and source to hide the wrap to a new bubble.
    float visibility = fminf(1.0f, fminf(float(y - top) / 16, float(bottom - y) / 12));
    uint16_t color = dim(Config::BUBBLE_COLOR, entry * visibility * 0.8f);
    if (radius == 1) {
      canvas->drawRect(x - 1, y - 1, 3, 3, color);
    } else {
      canvas->drawFastHLine(x - 1, y - 2, 3, color);
      canvas->drawFastHLine(x - 1, y + 2, 3, color);
      canvas->drawFastVLine(x - 2, y - 1, 3, color);
      canvas->drawFastVLine(x + 2, y - 1, 3, color);
    }
  }
}

void renderConfirmed(uint32_t now) {
  // Use one clock across Confirming -> Living so swimming never jumps.
  const uint32_t elapsed = now - waterAt;
  const float seconds = elapsed * 0.001f;
  float p = fminf(1.0f, float(elapsed) / Config::WATER_ENTRY_MS);
  float entry = p * p * (3 - 2 * p);

  for (int y = 0; y < screenH; ++y) {
    float depth = float(y) / (screenH - 1);
    canvas->drawFastHLine(0, y, screenW,
      dim(blendColor(Config::WATER_SURFACE_COLOR, Config::WATER_DEPTH_COLOR, depth), entry));
  }
  // Sparse surface currents and drifting particles give the water depth.
  for (int line = 0; line < 3; ++line) {
    for (int x = 0; x < screenW; x += 3) {
      int y = 22 + line * 9 + int(2 * sinf(x * 0.04f + seconds * 0.6f + line));
      canvas->drawPixel(x, y, dim(0x4B74, entry * (0.32f - line * 0.06f)));
    }
  }
  for (int i = 0; i < 9; ++i) {
    int x = int(fmodf(i * 47.0f + seconds * (1.5f + i * 0.13f), screenW));
    int y = 50 + (i * 31) % (screenH - 75) + int(2 * sinf(seconds * 0.5f + i));
    canvas->drawPixel(x, y, dim(0x6BD6, entry * 0.38f));
  }
  drawWaterGrass(seconds, entry);
  drawWaterBubbles(seconds, entry);

  const PixelAsset& art = *fish[current].art;
  float initialScale = current == Shanghai ? 2 : 3;
  while (initialScale > 1 && (art.width * initialScale > screenW - 32 || art.height * initialScale > screenH - 100)) --initialScale;
  // Recede into the water, leaving room to swim even for the long knife fish.
  float scale = initialScale * (1.0f - 0.3f * entry);
  float travel = fmaxf(0, (screenW - art.width * scale) * 0.5f - 18);
  float phase = seconds * 0.22f;
  int cx = screenW / 2 - int(travel * sinf(phase) * entry);
  int startY = screenH / 2 - 5 + int(3 * sinf(waterAt * 0.002f));
  int cy = startY + int(entry * (10 + 12 * sinf(seconds * 0.45f)));
  // Fish artwork faces left. Lobster keeps its original upright silhouette.
  drawAsset(art, cx, cy, scale, 1, current != Hidden && cosf(phase) < 0);

  if (elapsed < 1400) {
    float t = float(elapsed) / 1400;
    for (int i = 0; i < 3; ++i) {
      float r = t * 85 - i * 18;
      if (r > 0) canvas->drawCircle(screenW / 2, startY, int(r), dim(0x5E9F, (1 - t) * 0.6f));
    }
  }
}

void setup() {
  Serial.begin(115200);
  if (Config::SCK < 0 || Config::MOSI < 0 || Config::DC < 0 || Config::TOUCH < 0) {
    Serial.println("Set display and TTP223 GPIOs in Config.h using your working sketch, then upload again.");
    return;
  }
  pinMode(Config::TOUCH, INPUT);
  SPI.begin(Config::SCK, -1, Config::MOSI, Config::CS);
  display.init(Config::PANEL_WIDTH, Config::PANEL_HEIGHT);
  display.setRotation(Config::ROTATION);
  display.fillScreen(ST77XX_BLACK);
  if (Config::BACKLIGHT >= 0) {
    pinMode(Config::BACKLIGHT, OUTPUT);
    digitalWrite(Config::BACKLIGHT, Config::BACKLIGHT_ACTIVE_HIGH ? HIGH : LOW);
  }
  screenW = display.width(); screenH = display.height();
  canvas = new GFXcanvas16(screenW, screenH);
  if (!canvas || !canvas->getBuffer()) {
    Serial.println("Frame buffer allocation failed. Check RAM / PSRAM settings.");
    return;
  }
  canvas->setTextWrap(false);
  storageReady = storage.begin("52hz", false);
  if (storageReady) {
    uint8_t saved = storage.getUChar("fish", current);
    if (allowed(saved)) current = saved;
  }
  touchEvents = xQueueCreate(8, sizeof(TouchEvent));
  if (!touchEvents) {
    Serial.println("Touch event queue allocation failed.");
    return;
  }
  setStage(Stage::Intro, millis());
  if (xTaskCreate(sampleTouch, "touch", 3072, nullptr, 2, nullptr) != pdPASS) {
    Serial.println("Touch sampling task creation failed.");
    return;
  }
  ready = true;
}

void loop() {
  if (!ready) { delay(10); return; }
  TouchEvent event;
  while (xQueueReceive(touchEvents, &event, 0) == pdTRUE) {
    portENTER_CRITICAL(&touchLock);
    bool fresh = event.epoch == touchEpoch;
    portEXIT_CRITICAL(&touchLock);
    if (fresh) {
      lastGesture = event.gesture;
      Serial.printf("Touch gesture: %u (1=single, 2=double, 3=hold)\n", unsigned(event.gesture));
      handleGesture(event.gesture, millis());
    }
  }
  const uint32_t now = millis();
  if (stage == Stage::Intro && uint32_t(now - stageAt) >= Config::INTRO_MS) setStage(Stage::Choosing, now);
  if (stage == Stage::Confirming && uint32_t(now - stageAt) >= Config::WATER_ENTRY_MS) setStage(Stage::Living, now);
  if (uint32_t(now - lastFrame) < Config::FRAME_MS) return;
  lastFrame = now;
  canvas->fillScreen(0);
  if (stage == Stage::Intro) renderIntro(now);
  else if (stage == Stage::Choosing) renderChoosing(now);
  else renderConfirmed(now);
  if (Config::MIRROR_X) {
    uint16_t* pixels = canvas->getBuffer();
    for (int y = 0; y < screenH; ++y) for (int x = 0; x < screenW / 2; ++x) {
      int a = y * screenW + x, b = y * screenW + screenW - 1 - x;
      uint16_t temp = pixels[a]; pixels[a] = pixels[b]; pixels[b] = temp;
    }
  }
  display.drawRGBBitmap(0, 0, canvas->getBuffer(), screenW, screenH);
}
