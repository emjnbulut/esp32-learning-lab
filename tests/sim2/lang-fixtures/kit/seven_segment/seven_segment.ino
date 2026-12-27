// One-digit counter, segments a-g on pins 2-8
const byte segments[7] = {2, 3, 4, 5, 6, 7, 8};
const byte digits[10][7] = {
  {1, 1, 1, 1, 1, 1, 0},  // 0
  {0, 1, 1, 0, 0, 0, 0},  // 1
  {1, 1, 0, 1, 1, 0, 1},  // 2
  {1, 1, 1, 1, 0, 0, 1},  // 3
  {0, 1, 1, 0, 0, 1, 1},  // 4
  {1, 0, 1, 1, 0, 1, 1},  // 5
  {1, 0, 1, 1, 1, 1, 1},  // 6
  {1, 1, 1, 0, 0, 0, 0},  // 7
  {1, 1, 1, 1, 1, 1, 1},  // 8
  {1, 1, 1, 1, 0, 1, 1}   // 9
};

int litSegments(const byte pattern[], int n) {
  int sum = 0;
  for (int i = 0; i < n; i++) sum += pattern[i];
  return sum;
}

void writeDigit(int number) {
  for (int s = 0; s < 7; s++) {
    digitalWrite(segments[s], digits[number][s]);
  }
}

void setup() {
  Serial.begin(9600);
  for (byte pin : segments) pinMode(pin, OUTPUT);
}

void loop() {
  static int number = 9;
  writeDigit(number);
  Serial.print(number);
  Serial.print(":");
  Serial.println(litSegments(digits[number], 7));
  number = number > 0 ? number - 1 : 9;
  delay(100);
}
