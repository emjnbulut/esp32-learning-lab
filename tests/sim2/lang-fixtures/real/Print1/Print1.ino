volatile float f = 3.14159;
void setup() {
  Serial.begin(115200);
  Serial.println(f); Serial.println(f, 5); Serial.println(f, 0); Serial.println(1.0 / 3, 8); Serial.println(23.45f, 3); Serial.println(1234567.891f, 2); Serial.println(-0.005); Serial.println(1e10); Serial.println(0.1 + 0.2, 7); Serial.println(99.996f); Serial.println(16777217L * 1.0); Serial.println(-12.5f, 1);
  Serial.println(-1, HEX); Serial.println((byte)200, BIN); Serial.println((char)65, DEC); Serial.println('A'); Serial.println((int8_t)-5); Serial.println(-5, BIN); Serial.println(-5L, HEX); Serial.println(0x1F, OCT); Serial.println('A' + 1); Serial.println((char)('A' + 1)); Serial.println(true); Serial.println(5 > 3);
  Serial.println("--int");
  volatile int k = 1000; Serial.println(k * 60); Serial.println(k * 60L); Serial.println(1000 * 60); Serial.println(40000); Serial.println(40000 + 40000); Serial.println(32767 + 1); Serial.println(0x7FFF + 1); Serial.println(0xFFFF); Serial.println(0xFFFF + 1); Serial.println(65535U + 1U);
  unsigned int u = 5; int i = -1; Serial.println(u > i ? "gt" : "le"); Serial.println(u - 10); Serial.println((long)u - 10); byte b = 250; b += 10; Serial.println(b); b = 5; Serial.println(b - 10); Serial.println((byte)(b - 10)); Serial.println(~b); Serial.println((byte)~b);
  long big = 70000; int cut = big; Serial.println(cut); unsigned int cu = -1; Serial.println(cu); char c = 200; Serial.println((int)c); Serial.println(sizeof(int)); Serial.println(sizeof(long)); Serial.println(sizeof(float)); Serial.println(sizeof(double)); Serial.println(sizeof("abc")); Serial.println(sizeof(String));
  Serial.println("--misc");
  Serial.println(map(512, 0, 1023, 0, 255)); Serial.println(round(2.5)); Serial.println(round(-2.5)); Serial.println(7 / 2); Serial.println(-7 / 2); Serial.println(-7 % 3); Serial.println(7 / 2.0); int half = 0.5 * 5; Serial.println(half); Serial.println(abs(-7)); Serial.println(constrain(300, 0, 255)); Serial.println(sq(200)); Serial.println(sqrt(2), 5); Serial.println(pow(2, 10)); Serial.println((int)pow(10, 2)); Serial.println(sin(1), 6); Serial.println(atan2(1, 1) * 180 / PI);
  Serial.println(random(100)); Serial.println(random(100)); Serial.println(random(5, 10)); randomSeed(42); Serial.println(random(1000)); Serial.println(random(1000)); Serial.println(random(1000));
  delay(200);
}
void loop() {}
