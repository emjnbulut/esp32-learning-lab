// Control the LED from the Serial Monitor:  on   off   blink 3   speed=120
const int ledPin = 13;
int speed = 200;
String input = "";

void blinkLed(int times) {
  while (times-- > 0) {
    digitalWrite(ledPin, HIGH);
    delay(speed / 10);
    digitalWrite(ledPin, LOW);
    delay(speed / 10);
  }
}

void handle(String cmd) {
  cmd.trim();
  cmd.toLowerCase();
  int eq = cmd.indexOf('=');
  if (cmd == "on") digitalWrite(ledPin, HIGH);
  else if (cmd == "off") digitalWrite(ledPin, LOW);
  else if (cmd.startsWith("blink ")) blinkLed(cmd.substring(6).toInt());
  else if (eq > 0) {
    String name = cmd.substring(0, eq);
    int value = cmd.substring(eq + 1).toInt();
    if (name == "speed") speed = constrain(value, 50, 1000);
    Serial.println(name + " -> " + String(speed));
    return;
  } else {
    Serial.println("Unknown: \"" + cmd + "\" (" + cmd.length() + " letters)");
    return;
  }
  Serial.println("ok " + cmd);
}

void setup() {
  Serial.begin(9600);
  pinMode(ledPin, OUTPUT);
  input.reserve(40);
  // the same function works without a keyboard
  handle(" ON ");
  handle("blink 3");
  handle("Speed=5000");
  handle("jump");
}

void loop() {
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '\n') {
      handle(input);
      input = "";
    } else if (c != '\r') {
      input += c;
    }
  }
}
