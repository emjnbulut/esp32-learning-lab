// 74HC595: count in binary and roll one light
int latchPin = 11;
int clockPin = 9;
int dataPin = 12;
byte leds = 0;

void updateShiftRegister(byte value) {
  digitalWrite(latchPin, LOW);
  shiftOut(dataPin, clockPin, LSBFIRST, value);
  digitalWrite(latchPin, HIGH);
}

void setup() {
  pinMode(latchPin, OUTPUT);
  pinMode(dataPin, OUTPUT);
  pinMode(clockPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  leds = 0;
  updateShiftRegister(leds);
  delay(50);
  for (int i = 0; i < 8; i++) {
    bitSet(leds, i);
    updateShiftRegister(leds);
    Serial.println(leds, BIN);
    delay(50);
  }
  for (byte mask = 0x80; mask > 0; mask >>= 1) {
    leds &= ~mask;
    updateShiftRegister(leds);
    Serial.print(leds);
    Serial.print(leds ? ", " : "\n");
    delay(20);
  }
}
