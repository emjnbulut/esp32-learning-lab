/* Distance warning with the HC-SR04 and a buzzer */
#define TRIG_PIN 9
#define ECHO_PIN 10
#define BUZZER 8
#define MAX_CM 200

long duration;
float distance;

float measure() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  duration = pulseIn(ECHO_PIN, HIGH, 30000UL);
  return duration * 0.0343 / 2;
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  distance = measure();
  if (duration == 0 || distance > MAX_CM) {
    noTone(BUZZER);
    Serial.println("free");
  } else {
    Serial.print(round(distance / 10));
    Serial.println(" dm");
    if (distance < 10) tone(BUZZER, 1000);
    else if (distance < 30) tone(BUZZER, 1000, 60);
    else noTone(BUZZER);
  }
  delay(250);
}
