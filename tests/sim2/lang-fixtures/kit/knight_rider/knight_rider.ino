// Running light with 8 LEDs, the potentiometer sets the speed
byte ledPins[] = {2, 3, 4, 5, 6, 7, 8, 9};
const byte ledCount = sizeof(ledPins);
int position = 0;
int direction = 1;
unsigned int rounds = 0;

void setup() {
  Serial.begin(9600);
  for (byte n = 0; n < ledCount; n++) {
    pinMode(ledPins[n], OUTPUT);
  }
}

void loop() {
  digitalWrite(ledPins[position], HIGH);
  int wait = map(analogRead(A0), 0, 1023, 20, 200);
  delay(wait);
  digitalWrite(ledPins[position], LOW);

  position += direction;
  if (position == 0 || position == ledCount - 1) {
    direction = -direction;
    rounds++;
    Serial.print(F("round "));
    Serial.print(rounds);
    Serial.print(F(" wait "));
    Serial.println(wait);
  }
}
