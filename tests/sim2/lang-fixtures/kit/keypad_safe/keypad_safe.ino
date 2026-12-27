#include <Keypad.h>
#include <Servo.h>
#include <string.h>

const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};
byte rowPins[ROWS] = {9, 8, 7, 6};
byte colPins[COLS] = {5, 4, 3, 2};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

Servo bolt;
char secret[] = "2580";
char typed[5];
byte count = 0;
byte wrong = 0;

void clearInput() {
  while (count != 0) typed[--count] = 0;
}

void setup() {
  Serial.begin(9600);
  bolt.attach(10);
  bolt.write(0);
  Serial.println(F("Enter the code"));
}

void loop() {
  char key = keypad.getKey();
  if (!key) return;
  switch (key) {
    case '*':
      clearInput();
      Serial.println("cleared");
      break;
    case '#':
      if (!strcmp(typed, secret)) {
        Serial.println("open");
        bolt.write(90);
        wrong = 0;
      } else {
        wrong++;
        Serial.print("wrong code ");
        Serial.println(wrong);
      }
      clearInput();
      break;
    default:
      if (count < sizeof(typed) - 1) typed[count++] = key;
      Serial.print('*');
  }
}
