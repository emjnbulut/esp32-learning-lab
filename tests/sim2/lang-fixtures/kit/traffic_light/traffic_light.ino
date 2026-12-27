// Traffic light with a button for pedestrians
const int redPin = 11, yellowPin = 12, greenPin = 13;
const int buttonPin = 2;
const unsigned long GREEN_TIME = 2000, YELLOW_TIME = 500, RED_TIME = 1500;

int lights[3] = {redPin, yellowPin, greenPin};
bool waiting = false;

void show(int lit) {
  for (int i = 0; i < 3; i++) {
    digitalWrite(lights[i], i == lit ? HIGH : LOW);
  }
}

// Like delay(), but it still notices the button
void waitAndWatch(unsigned long ms) {
  unsigned long start = millis();
  while (millis() - start < ms) {
    if (digitalRead(buttonPin) == LOW && !waiting) {
      waiting = true;
      Serial.println("Please wait");
    }
    delay(10);
  }
}

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 3; i++) pinMode(lights[i], OUTPUT);
  pinMode(buttonPin, INPUT_PULLUP);
}

void loop() {
  show(2);
  Serial.println("green");
  waitAndWatch(GREEN_TIME);
  if (waiting) {
    show(1);
    Serial.println("yellow");
    delay(YELLOW_TIME);
    show(0);
    Serial.println("red, walk now");
    delay(RED_TIME);
    waiting = false;
  }
}
