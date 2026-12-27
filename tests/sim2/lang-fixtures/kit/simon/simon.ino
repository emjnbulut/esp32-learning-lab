// Memory game: repeat the growing sequence
#define LEVELS 5
const uint8_t ledPins[4] = {9, 10, 11, 12};
const uint8_t buttonPins[4] = {2, 3, 4, 5};
const int gameTones[] = {262, 330, 392, 523};
uint8_t gameSequence[LEVELS] = {0};
uint8_t gameIndex = 0;

void lightLedAndPlayTone(byte ledIndex) {
  digitalWrite(ledPins[ledIndex], HIGH);
  tone(8, gameTones[ledIndex]);
  delay(100);
  digitalWrite(ledPins[ledIndex], LOW);
  noTone(8);
}

void playSequence() {
  for (int i = 0; i < gameIndex; i++) {
    byte currentLed = gameSequence[i];
    lightLedAndPlayTone(currentLed);
    delay(50);
  }
}

byte readButtons() {
  unsigned long start = millis();
  while (millis() - start < 400) {
    for (byte i = 0; i < 4; i++) {
      if (digitalRead(buttonPins[i]) == LOW) return i;
    }
    delay(1);
  }
  return 255;
}

void gameOver() {
  Serial.print("Game over! your score: ");
  Serial.println(gameIndex - 1);
  gameIndex = 0;
  delay(200);
}

bool checkUserSequence() {
  for (int i = 0; i < gameIndex; i++) {
    byte expectedButton = gameSequence[i];
    byte actualButton = readButtons();
    if (expectedButton != actualButton) return false;
  }
  return true;
}

void setup() {
  Serial.begin(9600);
  for (byte i = 0; i < 4; i++) {
    pinMode(ledPins[i], OUTPUT);
    pinMode(buttonPins[i], INPUT_PULLUP);
  }
  randomSeed(1234);
}

void loop() {
  gameSequence[gameIndex] = random(0, 4);
  gameIndex++;
  if (gameIndex >= LEVELS) gameIndex = LEVELS - 1;
  Serial.print("next: ");
  for (byte i = 0; i < gameIndex; i++) {
    Serial.print(gameSequence[i]);
    Serial.print(' ');
  }
  Serial.println();
  playSequence();
  if (!checkUserSequence()) gameOver();
}
