volatile int zi = 0; volatile long zl = 0; volatile unsigned int zu = 0; volatile unsigned long zul = 0;
volatile int a = 25; volatile int na = -25; volatile long la = 100000; volatile float f = 3.14159;
void setup() {
  Serial.begin(115200);
  Serial.println(a / zi); Serial.println(a % zi); Serial.println(na / zi); Serial.println(na % zi);
  Serial.println(la / zl); Serial.println(la % zl); Serial.println((unsigned int)a / zu); Serial.println((unsigned long)la / zul); Serial.println((unsigned long)la % zul);
  Serial.println(f / zi); Serial.println(-f / zi); Serial.println(0.0 / zi);
  Serial.println("--shift");
  volatile int s = 16; Serial.println(1 << s); Serial.println(1L << s); s = 40; Serial.println(1L << s); s = 15; Serial.println(1 << s); Serial.println(1U << s); Serial.println(na >> 20 + zi); s=20; Serial.println(na >> s);
  Serial.println("--string");
  Serial.println("[" + String(5.0, 0) + "]"); Serial.println("[" + String(3.14159, 3) + "]"); Serial.println("[" + String(f) + "]"); Serial.println(String(123456.789f, 3)); Serial.println(String(0.000123456f, 8)); Serial.println(String(98765432.0f, 2)); Serial.println(String(16777216.0f, 4));
  Serial.println(String(255, HEX)); Serial.println(String(-1, HEX)); Serial.println(String(-1L, HEX)); Serial.println(String((byte)200, BIN)); Serial.println(String(-5));
  String t = "x"; t += 2.5; t += 'c'; t += 65; t += true; Serial.println(t);
  Serial.println(String(-0.004, 2)); Serial.println(String(1.005, 2)); Serial.println(String(99.996f, 2)); Serial.println(String(0.1f+0.2f, 7)); Serial.println(String(1234567.0f, 3));
  delay(100);
}
void loop() {}
