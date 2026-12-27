// Light sensor with a running average, the LED gets brighter in the dark
const int sensorPin = A2;
const int ledPin = 5;
const int SAMPLES = 8;
int readings[SAMPLES];
int readIndex = 0;
long total = 0;

int average(int fresh) {
  total = total - readings[readIndex];
  readings[readIndex] = fresh;
  total = total + readings[readIndex];
  readIndex = (readIndex + 1) % SAMPLES;
  return total / SAMPLES;
}

void setup() {
  Serial.begin(9600);
  pinMode(ledPin, OUTPUT);
  for (int &r : readings) r = 0;
}

void loop() {
  static unsigned long lastPrint = 0;
  static byte lines = 0;
  int light = average(analogRead(sensorPin));
  int brightness = map(light, 0, 1023, 255, 0);
  brightness = constrain(brightness, 0, 255);
  analogWrite(ledPin, brightness);
  float volts = light * (5.0 / 1024.0);
  if (millis() - lastPrint >= 100 && lines < 5) {
    lastPrint += 100;
    lines++;
    Serial.print("light=");
    Serial.print(light / 10);
    Serial.print("x volts=");
    Serial.print(volts, 1);
    Serial.print(" led=");
    Serial.println(brightness > 200 ? "bright" : brightness > 60 ? "medium" : "dark");
  }
  delay(5);
}
