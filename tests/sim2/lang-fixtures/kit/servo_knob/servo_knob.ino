#include <Servo.h>

Servo gate;
Servo flags[2];
int angle = 0;

void sweep(Servo &motor, int from, int to, int pause) {
  for (int a = from; a != to; a += (to > from) ? 1 : -1) {
    motor.write(a);
    delay(pause);
  }
}

void setup() {
  Serial.begin(9600);
  gate.attach(6);
  flags[0].attach(9, 544, 2400);
  flags[1].attach(10);
  sweep(gate, 0, 30, 5);
  Serial.println(gate.read());
}

void loop() {
  int knob = analogRead(A1);
  int wanted = map(knob, 0, 1023, 0, 180);
  if (abs(wanted - angle) > 2) {
    angle = constrain(wanted, 10, 170);
    gate.write(angle);
    for (Servo &flag : flags) flag.write(180 - angle);
    Serial.println(angle);
  }
  delay(15);
}
