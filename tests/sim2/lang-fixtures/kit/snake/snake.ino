#include "LedControl.h"

struct Point {
  int row;
  int col;
};
enum Direction { UP, RIGHT, DOWN, LEFT };

LedControl matrix = LedControl(12, 11, 10, 1);
Point body[64] = { {4, 3}, {4, 2} };
int length = 2;
Point food = {4, 6};
Direction heading = RIGHT;
unsigned long lastStep = 0;
bool over = false;

bool same(Point a, Point b) {
  return a.row == b.row && a.col == b.col;
}

void placeFood() {
  bool taken;
  do {
    food.row = random(8);
    food.col = random(8);
    taken = false;
    for (int i = 0; i < length; i++) {
      if (same(body[i], food)) taken = true;
    }
  } while (taken);
}

void readStick() {
  int x = analogRead(A0);
  int y = analogRead(A1);
  if (x > 800 && heading != LEFT) heading = RIGHT;
  else if (x < 200 && heading != RIGHT) heading = LEFT;
  else if (y > 800 && heading != UP) heading = DOWN;
  else if (y < 200 && heading != DOWN) heading = UP;
}

void step() {
  Point head = body[0];
  switch (heading) {
    case UP:    head.row--; break;
    case DOWN:  head.row++; break;
    case LEFT:  head.col--; break;
    case RIGHT: head.col++; break;
  }
  if (head.row < 0 || head.row > 7 || head.col < 0 || head.col > 7) {
    over = true;
    Serial.print(F("over, length "));
    Serial.println(length);
    return;
  }
  bool eats = same(head, food);
  if (eats) length++;
  for (int i = length - 1; i > 0; i--) body[i] = body[i - 1];
  body[0] = head;
  if (eats) {
    placeFood();
    Serial.print("food at ");
    Serial.print(food.row);
    Serial.print(',');
    Serial.println(food.col);
  }
}

void draw() {
  matrix.clearDisplay(0);
  for (int i = 0; i < length; i++) matrix.setLed(0, body[i].row, body[i].col, true);
  matrix.setLed(0, food.row, food.col, true);
}

void setup() {
  Serial.begin(9600);
  matrix.shutdown(0, false);
  matrix.setIntensity(0, 8);
  matrix.clearDisplay(0);
}

void loop() {
  if (over) return;
  readStick();
  if (millis() - lastStep >= 200) {
    lastStep = millis();
    step();
    draw();
  }
}
