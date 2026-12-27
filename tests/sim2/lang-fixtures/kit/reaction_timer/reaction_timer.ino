// Reaction game with an interrupt
const byte LED = 13;
const byte BUTTON = 2;
volatile bool pressed = false;
volatile unsigned long pressTime = 0;
enum class State { Wait, Go, Result };
State state = State::Wait;
unsigned long goTime;
unsigned long best = 9999;

void onPress() {
  if (!pressed) {
    pressTime = millis();
    pressed = true;
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(BUTTON), onPress, FALLING);
}

void loop() {
  switch (state) {
    case State::Wait:
      digitalWrite(LED, LOW);
      delay(300);
      digitalWrite(LED, HIGH);
      goTime = millis();
      noInterrupts();
      pressed = false;
      interrupts();
      state = State::Go;
      break;
    case State::Go:
      if (pressed) state = State::Result;
      else if (millis() - goTime > 1000) {
        Serial.println("too slow");
        state = State::Wait;
      }
      break;
    case State::Result: {
      unsigned long reaction = pressTime - goTime;
      if (reaction < best) best = reaction;
      Serial.print(reaction / 10);
      Serial.print("0 ms, best ");
      Serial.println(best / 10);
      state = State::Wait;
      break;
    }
  }
}
